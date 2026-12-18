import request from "supertest";
import { describe, expect, it, vi } from "vitest";

import app from "../src/app";
import { OtpEnum } from "../src/lib/enums";
import { otpModel, userModel } from "../src/models";
import { uploadFile } from "../src/services/cloudinary.service";

vi.mock("../src/services/cloudinary.service", () => ({
  uploadFile: vi.fn().mockResolvedValue({
    public_id: "test-image",
    bytes: 68,
    format: "png",
    resource_type: "image",
    secure_url: "https://example.com/image.png",
  }),
  deleteFile: vi.fn(),
  uploadBase64Image: vi.fn(),
}));

const png = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jL2sAAAAASUVORK5CYII=",
  "base64"
);
const password = "ValidPassword123!";

describe("abuse protection", () => {
  it("enforces independent route budgets and counts an event checkout once", async () => {
    const post = (path: string) =>
      request(app).post(path).set("X-Forwarded-For", "192.0.2.1").send({});

    for (let index = 0; index < 10; index++) {
      expect((await post("/v1/auth/login")).status).toBe(400);
    }
    const limited = await post("/v1/auth/login");
    expect(limited.status).toBe(429);
    expect(Number(limited.headers["retry-after"])).toBeGreaterThan(0);

    const otp = await post("/v1/auth/verify-account");
    expect(otp.status).toBe(400);
    expect(otp.headers["ratelimit-remaining"]).toBe("9");

    const checkout = await post("/v1/events/public/test-event/checkout");
    expect(checkout.status).toBe(400);
    expect(checkout.headers["ratelimit-limit"]).toBe("10");
    expect(checkout.headers["ratelimit-remaining"]).toBe("9");
    for (let index = 0; index < 9; index++) {
      expect((await post("/v1/events/public/another-event/checkout")).status).toBe(400);
    }
    expect((await post("/v1/events/public/test-event/checkout")).status).toBe(429);
    const health = await request(app).get("/v1/health").set("X-Forwarded-For", "192.0.2.1");
    expect(health.headers["ratelimit-remaining"]).toBe("999");
  });

  it("locks concurrent login failures across IPs and allows login after expiry", async () => {
    const user = await userModel.create({
      name: "Login test",
      email: "login@example.com",
      phone: "+14155552671",
      password,
      isEmailVerified: true,
    });
    const login = (ip: number, submittedPassword: string) =>
      request(app).post("/v1/auth/login")
        .set("X-Forwarded-For", `192.0.2.${ip}`)
        .send({ email: user.email, password: submittedPassword });

    const results = await Promise.all(
      Array.from({ length: 8 }, (_, i) => login(10 + i, "WrongPassword123!"))
    );
    expect(results.map(({ status }) => status).sort()).toEqual(
      [400, 400, 400, 400, 400, 429, 429, 429]
    );
    expect((await login(20, password)).status).toBe(429);
    await userModel.updateOne(
      { _id: user._id },
      { $set: { "loginAttempts.expiresAt": new Date(0) } }
    );
    const success = await login(20, password);
    expect(success.status).toBe(200);
    expect(success.body.loginAttempts).toBeUndefined();
    expect((await userModel.findById(user._id).select("+loginAttempts"))?.loginAttempts).toBeUndefined();
  });

  it("shares the account OTP budget across verification and password reset", async () => {
    const user = await userModel.create({
      name: "OTP test", email: "otp@example.com", phone: "+14155552672", password,
    });
    await otpModel.create([OtpEnum.VERIFY_ACCOUNT, OtpEnum.RESET_PASSWORD].map((type) => ({
      type, user: user._id, code: "123456", expiredAt: new Date(Date.now() + 60_000),
    })));

    for (let index = 0; index < 5; index++) {
      const path = index % 2 ? "reset-password" : "verify-account";
      const response = await request(app).post(`/v1/auth/${path}`)
        .set("X-Forwarded-For", `192.0.2.${30 + index}`)
        .send({ email: user.email, code: "000000", password });
      expect(response.status).toBe(400);
      expect(response.body.message).toBe("Invalid OTP");
    }
    const verify = () => request(app).post("/v1/auth/verify-account")
      .set("X-Forwarded-For", "192.0.2.40").send({ email: user.email, code: "123456" });
    expect((await verify()).status).toBe(429);
    await userModel.updateOne(
      { _id: user._id },
      { $set: { "otpAttempts.expiresAt": new Date(0) } }
    );
    expect((await verify()).status).toBe(200);
  });

  it("rejects oversized, mislabeled and excess files before forwarding uploads", async () => {
    const asset = (path = "upload") => request(app).post(`/v1/assets/${path}`)
      .set("X-Forwarded-For", "192.0.2.50");
    const options = { filename: "image.png", contentType: "image/png" };

    expect((await asset().attach("file", Buffer.alloc(10 * 1024 * 1024 + 1), options)).status).toBe(413);
    expect((await asset().attach("file", Buffer.from("plain text"), options)).status).toBe(415);
    expect((await asset().attach("file", png, { ...options, contentType: "image/jpeg" })).status).toBe(415);

    const tooMany = asset("upload-multiple");
    for (let index = 0; index < 5; index++) tooMany.attach("files", png, options);
    expect((await tooMany).status).toBe(400);
    expect(uploadFile).not.toHaveBeenCalled();

    const atLimit = Buffer.alloc(10 * 1024 * 1024);
    png.copy(atLimit);
    expect((await asset().attach("file", atLimit, options)).status).toBe(201);

    expect((await asset().attach("file", Buffer.from("%PDF-1.7\npassport scan"), {
      filename: "passport.pdf",
      contentType: "application/pdf",
    })).status).toBe(201);
    expect((await asset().attach("file", Buffer.from("plain text"), {
      filename: "passport.txt",
      contentType: "text/plain",
    })).status).toBe(415);

    const allowed = asset("upload-multiple");
    for (let index = 0; index < 4; index++) allowed.attach("files", png, options);
    expect((await allowed).status).toBe(201);
    expect(uploadFile).toHaveBeenCalledTimes(6);
  });
});
