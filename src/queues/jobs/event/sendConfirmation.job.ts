import { HydratedEvent, HydratedEventBooking } from "../../../models";
import * as emailService from "../../../services/email.service";

interface EventConfirmationPayload {
  event: HydratedEvent;
  booking: HydratedEventBooking;
  type: "booking-confirmation" | "guest-invitation";
}

export async function sendEventConfirmation(
  payload: EventConfirmationPayload
): Promise<void> {
  const { event, booking, type } = payload;

  if (type === "booking-confirmation") {
    await emailService.sendEventBookingConfirmationEmail(event, booking);
  } else {
    await emailService.sendEventGuestInvitationEmail(event, booking);
  }
}
