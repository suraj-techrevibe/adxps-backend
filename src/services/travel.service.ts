import httpStatus from "http-status";

import { ApiError } from "../utils/apiError";
import { travelValidation } from "../validations";
import { travelFlightBookingModel, travelPackageBookingModel } from "../models";

async function getTravelFlightBookingRef(): Promise<string> {
  const MAX_ATTEMPTS = 100;

  for (let attempts = 0; attempts < MAX_ATTEMPTS; attempts++) {
    const ref = Math.floor(100000 + Math.random() * 900000).toString();

    const exists = await travelFlightBookingModel.exists({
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

async function getTravelPackageBookingRef(): Promise<string> {
  const MAX_ATTEMPTS = 100;

  for (let attempts = 0; attempts < MAX_ATTEMPTS; attempts++) {
    const ref = Math.floor(100000 + Math.random() * 900000).toString();

    const exists = await travelPackageBookingModel.exists({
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

async function createTravelFlightBooking(
  payload: travelValidation.CreateTravelFlightBookingRequest["body"]
) {
  const referenceNumber = await getTravelFlightBookingRef();
  return await travelFlightBookingModel.create({
    ...payload,
    referenceNumber,
  });
}

async function createTravelPackageBooking(
  payload: travelValidation.CreateTravelPackageBookingRequest["body"]
) {
  const referenceNumber = await getTravelPackageBookingRef();
  return await travelPackageBookingModel.create({
    ...payload,
    referenceNumber,
  });
}

export { createTravelFlightBooking, createTravelPackageBooking };
