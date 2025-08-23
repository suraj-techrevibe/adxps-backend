import mongoose from "mongoose";

import { logger } from "../../utils/logger";
import { config } from "../../constants/config";
import { travelFlightBookingModel } from "../../models";

async function addDealToFlightBookings() {
  try {
    await mongoose.connect(config.mongoose.url, config.mongoose.options);
    logger.info("Connected to MongoDB");

    logger.info("Adding deal field in flight bookings...");
    const result = await travelFlightBookingModel.updateMany(
      { deal: { $exists: false } },
      { $set: { deal: null } }
    );
    logger.info(`Updated ${result.modifiedCount} flight bookings`);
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

export { addDealToFlightBookings };
