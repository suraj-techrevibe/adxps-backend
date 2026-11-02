import mongoose from "mongoose";

import { logger } from "../../utils/logger";
import { config } from "../../constants/config";
import { TravelTypeEnum } from "../../lib/enums";
import { travelFlightBookingModel } from "../../models";

async function updateTravelTypeInFlightBookings() {
  try {
    await mongoose.connect(config.mongoose.url, config.mongoose.options);
    logger.info("Connected to MongoDB");

    logger.info("Updating travelType field in flight bookings...");
    const result = await travelFlightBookingModel.updateMany(
      { travelType: "TWO_WAY" },
      { $set: { travelType: TravelTypeEnum.RETURN } }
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

export { updateTravelTypeInFlightBookings };
