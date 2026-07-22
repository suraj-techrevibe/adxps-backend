import {
  HydratedTravelFlightBooking,
  HydratedTravelPackageBooking,
} from "../../../models";
import { inquiryValidation } from "../../../validations";
import * as telegramService from "../../../services/telegram.service";

interface TravelTelegramPayload {
  type: "flight-booking" | "package-booking" | "inquiry";
  data:
    | HydratedTravelFlightBooking
    | HydratedTravelPackageBooking
    | inquiryValidation.DispatchTravelInquiryRequest["body"];
}

export async function notifyTravelTelegram(
  payload: TravelTelegramPayload
): Promise<void> {
  const { type, data } = payload;

  if (type === "flight-booking") {
    await telegramService.sendTravelFlightBookingMessage(
      data as HydratedTravelFlightBooking
    );
  } else if (type === "package-booking") {
    await telegramService.sendTravelPackageBookingMessage(
      data as HydratedTravelPackageBooking
    );
  } else {
    await telegramService.sendTravelInquiryMessage(
      data as inquiryValidation.DispatchTravelInquiryRequest["body"]
    );
  }
}
