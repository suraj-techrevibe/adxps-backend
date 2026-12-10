import mongoose from "mongoose";
import request from "supertest";
import { expect, it, vi } from "vitest";

import app from "../src/app";
import { pingRedis } from "../src/queues";

vi.mock("../src/queues", async (importOriginal) => ({
  ...await importOriginal<typeof import("../src/queues")>(),
  pingRedis: vi.fn(),
}));

it("reports readiness when MongoDB and Redis respond", async () => {
  vi.mocked(pingRedis).mockResolvedValueOnce(true);
  const response = await request(app).get("/v1/health");
  expect(response.status).toBe(200);
  expect(response.body.checks).toEqual({ mongo: "up", redis: "up" });
  expect(response.headers["cache-control"]).toBe("no-store");
});

it("returns 503 when Redis cannot respond", async () => {
  vi.mocked(pingRedis).mockRejectedValueOnce(new Error("Redis timeout"));
  const response = await request(app).get("/v1/health");
  expect(response.status).toBe(503);
  expect(response.body.checks).toEqual({ mongo: "up", redis: "down" });
  expect(response.text).not.toContain("Redis timeout");
});

it("returns 503 when a connected MongoDB client cannot ping the server", async () => {
  vi.mocked(pingRedis).mockResolvedValueOnce(true);
  const command = vi.spyOn(mongoose.connection.db!, "command");
  command.mockRejectedValueOnce(new Error("MongoDB timeout"));
  try {
    const response = await request(app).get("/v1/health");
    expect(command).toHaveBeenCalledWith({ ping: 1 }, { timeoutMS: 2_000 });
    expect(response.status).toBe(503);
    expect(response.body.checks).toEqual({ mongo: "down", redis: "up" });
  } finally {
    command.mockRestore();
  }
});
