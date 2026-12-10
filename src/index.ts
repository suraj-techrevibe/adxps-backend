import type { Server } from "http";
import mongoose from "mongoose";

import app from "./app";
import { config } from "./constants/config";
import { closeConnection } from "./queues";
import { logger } from "./utils/logger";
import { connectMongo, runProcess } from "./utils/runtime";

let server: Server | undefined;

const isShuttingDown = runProcess(
  "API",
  async () => {
    await connectMongo();
    if (isShuttingDown()) return;

    await new Promise<void>((resolve, reject) => {
      server = app.listen(config.port, () => {
        logger.info("API listening on port %s", config.port);
        resolve();
      });
      server.once("error", reject);
    });
  },
  async () => {
    const activeServer = server;
    if (activeServer?.listening) {
      await new Promise<void>((resolve, reject) => {
        activeServer.close((error) => error ? reject(error) : resolve());
      });
    }
    await Promise.all([closeConnection(), mongoose.disconnect()]);
  }
);
