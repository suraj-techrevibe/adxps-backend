import {
  HydratedTaxExpertBooking,
  HydratedTaxFiling,
  HydratedTravelFlightBooking,
  HydratedTravelPackageBooking,
} from "../models";
import { logger } from "../utils/logger";
import { config } from "../constants/config";
import { TelegramMessageResponse } from "../lib/types/telegramMessage.type";

type MessagePayload = {
  chat_id: string;
  text: string;
};

async function sendMessage(
  payload: MessagePayload
): Promise<TelegramMessageResponse> {
  const res = await fetch(
    `https://api.telegram.org/bot${config.telegram.botToken}/sendMessage`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
    }
  );

  if (!res.ok) {
    throw new Error("Failed to send message");
  }

  return (await res.json()) as TelegramMessageResponse;
}

async function sendTravelFlightBookingMessage(
  travelFlightBookingInfo: HydratedTravelFlightBooking
) {
  try {
    const text = `A travel flight booking form has been submitted. — Ref: #${travelFlightBookingInfo.referenceNumber}, Name: ${travelFlightBookingInfo.firstName} ${travelFlightBookingInfo.lastName},  Contact: ${travelFlightBookingInfo.phone}, Email: ${travelFlightBookingInfo.email}.`;

    return await sendMessage({
      chat_id: config.telegram.groupIds.travel,
      text,
    });
  } catch (error) {
    logger.error(error);
  }
}

async function sendTravelPackageBookingMessage(
  travelPackageBookingInfo: HydratedTravelPackageBooking
) {
  try {
    const text = `A travel package booking form has been submitted. — Ref: #${travelPackageBookingInfo.referenceNumber}, Name: ${travelPackageBookingInfo.firstName} ${travelPackageBookingInfo.lastName},  Contact: ${travelPackageBookingInfo.phone}, Email: ${travelPackageBookingInfo.email}.`;

    return await sendMessage({
      chat_id: config.telegram.groupIds.travel,
      text,
    });
  } catch (error) {
    logger.error(error);
  }
}

export { sendTravelFlightBookingMessage, sendTravelPackageBookingMessage };
