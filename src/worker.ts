import mongoose from "mongoose";

import { config } from "./constants/config";
import { closeConnection } from "./queues";
import { closeWorkers } from "./queues/queue.service";
import { startAllWorkers } from "./queues/worker";
import { logger } from "./utils/logger";
import { verifyMailTransports } from "./utils/nodemailer";
import { connectMongo, runProcess } from "./utils/runtime";

const isShuttingDown = runProcess(
  "Worker",
  async () => {
    await connectMongo();
    if (isShuttingDown()) return;

    const { botToken, groupIds } = config.telegram;
    if (!botToken || !groupIds.travel || !groupIds.consult) {
      logger.warn("Telegram notifications are missing configuration");
    }
    verifyMailTransports();
    startAllWorkers();
  },
  async () => {
    try {
      await closeWorkers();
    } finally {
      await Promise.all([closeConnection(), mongoose.disconnect()]);
    }
  }
);
