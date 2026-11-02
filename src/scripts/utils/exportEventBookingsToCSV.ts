import fs from "fs";
import path from "path";
import mongoose from "mongoose";
import { json2csv } from "json-2-csv";

import { logger } from "../../utils/logger";
import { config } from "../../constants/config";
import { eventBookingModel } from "../../models/eventBooking.model";

async function exportEventBookingsToCSV(eventId: string) {
  try {
    await mongoose.connect(config.mongoose.url, config.mongoose.options);
    logger.info("Connected to MongoDB");

    logger.info("Exporting event bookings to csv...");

    const bookings = await eventBookingModel
      .find({ eventId: new mongoose.Types.ObjectId(eventId) })
      .lean();

    const rows = bookings.flatMap((booking) =>
      booking.tickets.map((ticket) => ({
        bookingId: booking._id.toString(),
        referenceNumber: booking.referenceNumber,
        eventId: booking.eventId.toString(),

        customerName: booking.customer.name,
        customerEmail: booking.customer.email,
        customerPhone: booking.customer.phone,

        ticketId: ticket.id,
        ticketVariant: ticket.variant,
        ticketPrice: ticket.price,
        ticketStatus: ticket.status,

        currency: booking.currency,
        totalAmount: booking.totalAmount,
        totalBookingFee: booking.totalBookingFee,

        paymentMethod: booking.payment.method,
        paymentStatus: booking.payment.status,

        isAdminBooking: booking.isAdminBooking,
        userId: booking.userId?.toString() ?? null,

        createdAt: booking.createdAt,
        updatedAt: booking.updatedAt,
        expiredAt: booking.expiredAt,
      }))
    );

    if (rows.length === 0) {
      throw new Error("No bookings found for this event");
    }

    const csv = json2csv(rows);

    const currentTime = new Date().getTime();
    const dir = path.join(__dirname, "..", "..", "..", "temp");
    fs.mkdirSync(path.dirname(dir), { recursive: true });
    const filePath = path.join(dir, `EVTBK_${currentTime}.csv`);
    fs.writeFileSync(filePath, csv);

    logger.info(`Exported ${rows.length} event bookings to csv`);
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

export { exportEventBookingsToCSV };
