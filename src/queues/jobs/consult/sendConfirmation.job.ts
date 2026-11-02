import {
  HydratedConsultAppointmentBooking,
  HydratedConsultInstructorBooking,
} from "../../../models";
import { inquiryValidation } from "../../../validations";
import * as emailService from "../../../services/email.service";

interface ConsultConfirmationPayload {
  type:
    | "appointment-booking"
    | "instructor-booking"
    | "inquiry"
    | "appointment-report"
    | "instructor-report";
  data:
    | HydratedConsultAppointmentBooking
    | HydratedConsultInstructorBooking
    | inquiryValidation.DispatchConsultInquiryRequest["body"];
}

export async function sendConsultConfirmation(
  payload: ConsultConfirmationPayload
): Promise<void> {
  const { type, data } = payload;

  if (type === "appointment-booking") {
    await emailService.sendConsultAppointmentBookingConfirmationEmail(
      data as HydratedConsultAppointmentBooking
    );
  } else if (type === "instructor-booking") {
    await emailService.sendConsultInstructorBookingConfirmationEmail(
      data as HydratedConsultInstructorBooking
    );
  } else if (type === "appointment-report") {
    await emailService.sendConsultAppointmentBookingReportEmail(
      data as HydratedConsultAppointmentBooking
    );
  } else if (type === "instructor-report") {
    await emailService.sendConsultInstructorBookingReportEmail(
      data as HydratedConsultInstructorBooking
    );
  } else {
    await emailService.sendConsultInquiryEmail(
      data as inquiryValidation.DispatchConsultInquiryRequest["body"]
    );
  }
}
