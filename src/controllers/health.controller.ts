import express from "express";
import httpStatus from "http-status";
import mongoose from "mongoose";

import { pingRedis } from "../queues";
import { catchAsync } from "../utils/catchAsync";

const CHECK_TIMEOUT_MS = 2_000;

async function pingMongo() {
  const { db, readyState } = mongoose.connection;
  if (readyState !== 1 || !db) return false;
  await db.command({ ping: 1 }, { timeoutMS: CHECK_TIMEOUT_MS });
  return true;
}

const getHealth = catchAsync(
  async (req: express.Request, res: express.Response) => {
    const [mongo, redis] = await Promise.allSettled([
      pingMongo(),
      pingRedis(CHECK_TIMEOUT_MS),
    ]);
    const checks = {
      mongo: mongo.status === "fulfilled" && mongo.value ? "up" : "down",
      redis: redis.status === "fulfilled" && redis.value ? "up" : "down",
    };
    const healthy = checks.mongo === "up" && checks.redis === "up";

    res.set("Cache-Control", "no-store");
    res.status(healthy ? httpStatus.OK : httpStatus.SERVICE_UNAVAILABLE).send({
      timestamp: new Date(),
      uptime: process.uptime(),
      clientIp: req.ip,
      message: healthy ? "Server is up and running" : "A required dependency is unavailable",
      checks,
    });
  }
);

export { getHealth };
