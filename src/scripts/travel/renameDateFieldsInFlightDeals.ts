import mongoose from "mongoose";

import { logger } from "../../utils/logger";
import { config } from "../../constants/config";
import { travelFlightDealModel } from "../../models";

async function renameDateFieldsInFlightDeals() {
  try {
    await mongoose.connect(config.mongoose.url, config.mongoose.options);
    logger.info("Connected to MongoDB");

    logger.info("Renaming date fields in flight deals...");
    const result = await travelFlightDealModel.updateMany(
      { validFrom: { $exists: true }, validUntil: { $exists: true } },
      [
        { $set: { departureDate: "$validFrom", returnDate: "$validUntil" } },
        { $unset: ["validFrom", "validUntil"] },
      ]
    );
    logger.info(`Renamed ${result.modifiedCount} flight deals`);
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

export { renameDateFieldsInFlightDeals };
