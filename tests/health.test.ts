import type { Command } from "ioredis";
import mongoose from "mongoose";
import request from "supertest";
import { beforeEach, expect, it, vi } from "vitest";

import app from "../src/app";
import { getConnection } from "../src/queues";

const { sendCommand } = vi.hoisted(() => ({
  sendCommand: vi.fn((command: Command) => {
    // ioredis passes raw RESP replies to Command before decoding them.
    command.resolve(Buffer.from("PONG"));
    return command.promise;
  }),
}));

vi.mock("ioredis", async (importOriginal) => ({
  ...await importOriginal<typeof import("ioredis")>(),
  Redis: class {
    status = "ready";
    on() {}
    sendCommand = sendCommand;
  },
}));

beforeEach(() => {
  getConnection();
});

it("reports readiness when MongoDB and Redis respond", async () => {
  const response = await request(app).get("/v1/health");
  expect(response.status).toBe(200);
  expect(response.body.checks).toEqual({ mongo: "up", redis: "up" });
  expect(response.headers["cache-control"]).toBe("no-store");
});

it("returns 503 when Redis cannot respond", async () => {
  sendCommand.mockImplementationOnce((command) => {
    command.reject(new Error("Redis timeout"));
    return command.promise;
  });
  const response = await request(app).get("/v1/health");
  expect(response.status).toBe(503);
  expect(response.body.checks).toEqual({ mongo: "up", redis: "down" });
  expect(response.text).not.toContain("Redis timeout");
});

it("returns 503 when a connected MongoDB client cannot ping the server", async () => {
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
