import httpStatus from "http-status";

import { ApiError } from "../utils/apiError";
import { consultValidation } from "../validations";
import { consultAppointmentBookingModel } from "../models";

async function getConsultAppointmentBookingRef(): Promise<string> {
  const MAX_ATTEMPTS = 100;

  for (let attempts = 0; attempts < MAX_ATTEMPTS; attempts++) {
    const ref = Math.floor(100000 + Math.random() * 900000).toString();

    const exists = await consultAppointmentBookingModel.exists({
      referenceNumber: ref,
    });
    if (!exists) {
      return ref;
    }
  }

  throw new ApiError(
    httpStatus.INTERNAL_SERVER_ERROR,
    "Failed to generate unique reference number"
  );
}

async function createConsultAppointmentBooking(
  payload: consultValidation.CreateConsultAppointmentRequest["body"]
) {
  const referenceNumber = await getConsultAppointmentBookingRef();
  return await consultAppointmentBookingModel.create({
    ...payload,
    referenceNumber,
  });
}

export { createConsultAppointmentBooking };
