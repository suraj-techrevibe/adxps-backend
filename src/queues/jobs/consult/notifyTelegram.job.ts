import {
  HydratedConsultAppointmentBooking,
  HydratedConsultInstructorBooking,
} from "../../../models";
import { inquiryValidation } from "../../../validations";
import * as telegramService from "../../../services/telegram.service";

interface ConsultTelegramPayload {
  type: "appointment-booking" | "instructor-booking" | "inquiry";
  data:
    | HydratedConsultAppointmentBooking
    | HydratedConsultInstructorBooking
    | inquiryValidation.DispatchConsultInquiryRequest["body"];
}

export async function notifyConsultTelegram(
  payload: ConsultTelegramPayload
): Promise<void> {
  const { type, data } = payload;

  if (type === "appointment-booking") {
    await telegramService.sendConsultAppointmentBookingMessage(
      data as HydratedConsultAppointmentBooking
    );
  } else if (type === "instructor-booking") {
    await telegramService.sendConsultInstructorBookingMessage(
      data as HydratedConsultInstructorBooking
    );
  } else {
    await telegramService.sendConsultInquiryMessage(
      data as inquiryValidation.DispatchConsultInquiryRequest["body"]
    );
  }
}
