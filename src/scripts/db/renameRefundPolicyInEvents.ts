import mongoose from "mongoose";

import { logger } from "../../utils/logger";
import { config } from "../../constants/config";
import { eventModel } from "../../models";

async function renameRefundPolicyInEvents() {
  try {
    await mongoose.connect(config.mongoose.url, config.mongoose.options);
    logger.info("Connected to MongoDB");

    logger.info("Renaming refundPolicy field in events...");
    const result = await eventModel.updateMany(
      { refundPolicy: { $exists: true } },
      [
        { $set: { policy: "$refundPolicy.description" } },
        { $unset: ["refundPolicy"] },
      ]
    );
    logger.info(`Renamed ${result.modifiedCount} events`);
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

export { renameRefundPolicyInEvents };
