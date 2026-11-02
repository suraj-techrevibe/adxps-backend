import http from "http";
import mongoose from "mongoose";

import app from "./app";
import { config } from "./constants/config";
import { logger } from "./utils/logger";
import { startAllWorkers } from "./queues/worker";
import { closeConnection } from "./queues";

let server: http.Server;

const hasTelegramToken = !!config.telegram.botToken;
const hasTravelGroupId = !!config.telegram.groupIds.travel;
const hasConsultGroupId = !!config.telegram.groupIds.consult;

if (!hasTelegramToken || !hasTravelGroupId || !hasConsultGroupId) {
  logger.warn("Telegram notifications will not work — missing configuration");
}

mongoose
  .connect(
    config.mongoose.url,
    config.mongoose.options as mongoose.ConnectOptions
  )
  .then(() => {
    logger.info("Connected to MongoDB");
    startAllWorkers();
    server = app.listen(config.port, () => {
      logger.info(`Server running on port ${String(config.port)}`);
    });
  })
  .catch((error: unknown) => {
    logger.error("MongoDB connection error: ", error);
  });

function exitHandler() {
  const shutdown = () => {
    closeConnection().then(() => process.exit(1));
  };
  if (server) {
    server.close(() => {
      logger.info("Server closed");
      shutdown();
    });
  } else {
    shutdown();
  }
}

function unexpectedErrorHandler(error: Error) {
  logger.error(error);
  exitHandler();
}

process.on("uncaughtException", unexpectedErrorHandler);
process.on("unhandledRejection", unexpectedErrorHandler);

process.on("SIGTERM", () => {
  logger.info("SIGTERM received");
  if (server) {
    server.close(() => {
      closeConnection().then(() => process.exit(0));
    });
  } else {
    closeConnection().then(() => process.exit(0));
  }
});
