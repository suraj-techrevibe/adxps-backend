import mongoose from "mongoose";

import { config } from "../constants/config";
import { logger } from "./logger";

export async function connectMongo() {
  mongoose.connection.on("error", (error) =>
    logger.error("MongoDB connection error: %s", error.message)
  );
  mongoose.connection.on("disconnected", () => logger.warn("MongoDB disconnected"));
  mongoose.connection.on("reconnected", () => logger.info("MongoDB reconnected"));

  await mongoose.connect(config.mongoose.url, {
    ...config.mongoose.options,
    serverSelectionTimeoutMS: 5_000,
  });
  logger.info("Connected to MongoDB");
}

export function runProcess(
  name: string,
  start: () => Promise<void>,
  stop: () => Promise<void>
) {
  let shuttingDown = false;

  async function shutdown(code: number) {
    if (shuttingDown) return;
    shuttingDown = true;
    const deadline = setTimeout(() => {
      logger.error("%s shutdown timed out", name);
      process.exit(1);
    }, 25_000);
    deadline.unref();

    try {
      await stop();
      process.exit(code);
    } catch (error) {
      logger.error("%s shutdown failed: %s", name, error);
      process.exit(1);
    }
  }

  for (const signal of ["SIGINT", "SIGTERM"] as const) {
    process.on(signal, () => {
      logger.info("%s received %s", name, signal);
      void shutdown(0);
    });
  }

  function fatal(error: unknown) {
    logger.error("%s fatal error: %s", name, error);
    void shutdown(1);
  }

  process.on("uncaughtException", fatal);
  process.on("unhandledRejection", fatal);

  void start().catch((error: unknown) => {
    if (shuttingDown) return;
    logger.error("%s startup failed: %s", name, error);
    process.exit(1);
  });

  return () => shuttingDown;
}
