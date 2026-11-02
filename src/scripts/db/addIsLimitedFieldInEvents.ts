import mongoose from "mongoose";

import { logger } from "../../utils/logger";
import { config } from "../../constants/config";
import { eventModel } from "../../models";

async function addIsLimitedFieldInEvents() {
  try {
    await mongoose.connect(config.mongoose.url, config.mongoose.options);
    logger.info("Connected to MongoDB");

    logger.info("Adding new field in events...");
    const result = await eventModel.updateMany(
      { "tickets.isLimited": { $exists: false } },
      {
        $set: {
          "tickets.$[ticket].isLimited": true,
        },
      },
      {
        arrayFilters: [{ "ticket.isLimited": { $exists: false } }],
      }
    );
    logger.info(`Updated ${result.modifiedCount} events`);
  } catch (error: unknown) {
    logger.error(error);
  } finally {
    if (mongoose.connection.readyState !== 0) {
      await mongoose.disconnect();
      logger.info("Closed MongoDB connection");
    }

    process.exit(0);
  }
}

export { addIsLimitedFieldInEvents };
