import mongoose from "mongoose";

import { logger } from "../../utils/logger";
import { config } from "../../constants/config";
import { eventBookingModel } from "../../models";

async function renameCreatedByFieldInEventBookings() {
  try {
    await mongoose.connect(config.mongoose.url, config.mongoose.options);
    logger.info("Connected to MongoDB");

    logger.info("Renaming createdBy field in event bookings...");
    const result = await eventBookingModel.updateMany(
      { createdBy: { $exists: true, $ne: null } },
      [
        { $set: { userId: "$createdBy", isAdminBooking: true } },
        { $unset: ["createdBy"] },
      ]
    );
    logger.info(`Renamed ${result.modifiedCount} event bookings`);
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

export { renameCreatedByFieldInEventBookings };
