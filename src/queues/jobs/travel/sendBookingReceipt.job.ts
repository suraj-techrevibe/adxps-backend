import {
  HydratedTravelFlightBooking,
  HydratedTravelPackageBooking,
} from "../../../models";
import * as emailService from "../../../services/email.service";

interface TravelBookingReceiptPayload {
  type: "flight" | "package";
  data: HydratedTravelFlightBooking | HydratedTravelPackageBooking;
}

export async function sendTravelBookingReceipt(
  payload: TravelBookingReceiptPayload
): Promise<void> {
  const { type, data } = payload;

  if (type === "flight") {
    const booking = data as HydratedTravelFlightBooking;
    await emailService.sendTravelFlightBookingConfirmationEmail(booking);
    await emailService.sendTravelFlightBookingReportEmail(booking);
  } else {
    const booking = data as HydratedTravelPackageBooking;
    await emailService.sendTravelPackageBookingConfirmationEmail(booking);
    await emailService.sendTravelPackageBookingReportEmail(booking);
  }
}
