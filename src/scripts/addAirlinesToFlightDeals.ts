import mongoose from "mongoose";

import { logger } from "../utils/logger";
import { config } from "../constants/config";
import { travelFlightDealModel } from "../models";

async function addAirlinesToFlightDeals() {
  try {
    await mongoose.connect(config.mongoose.url, config.mongoose.options);
    logger.info("Connected to MongoDB");

    logger.info("Add airlines field to flight deals...");
    const result = await travelFlightDealModel.updateMany(
      { airlines: { $exists: false } },
      { $set: { airlines: "" } }
    );
    logger.info(`Updated ${result.modifiedCount} flight deals`);
  } catch (error: unknown) {
    logger.error(error);
  } finally {
    if (mongoose.connection && mongoose.connection.readyState !== 0) {
      await mongoose.connection.close();
      logger.info("Closed MongoDB connection");
    }

    process.exit(0);
  }
}

addAirlinesToFlightDeals();
