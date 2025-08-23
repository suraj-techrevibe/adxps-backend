import mongoose from "mongoose";

import { logger } from "../../utils/logger";
import { config } from "../../constants/config";
import { travelFlightBookingModel } from "../../models";

async function addSegmentsToFlightBookings() {
  try {
    await mongoose.connect(config.mongoose.url, config.mongoose.options);
    logger.info("Connected to MongoDB");

    logger.info("Adding segments field to flight deals...");
    const result = await travelFlightBookingModel.updateMany(
      { segments: { $exists: false } },
      [
        {
          $set: {
            segments: [
              {
                ticketCategory: "$ticketCategory",
                departureLocation: "$departureLocation",
                destinationLocation: "$destinationLocation",
                departureDate: "$departureDate",
                passengers: "$passengers",
              },
            ],
          },
        },
        {
          $unset: [
            "ticketCategory",
            "departureLocation",
            "destinationLocation",
            "departureDate",
            "passengers",
          ],
        },
      ]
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

export { addSegmentsToFlightBookings };
