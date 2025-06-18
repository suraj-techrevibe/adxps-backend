import httpStatus from "http-status";

import { ApiError } from "../utils/apiError";
import { travelFlightBookingModel, travelPackageBookingModel } from "../models";
import {
  CreateTravelFlightBookingRequest,
  CreateTravelPackageBookingRequest,
} from "../validations/travel.validation";

async function generateRefNumForTravelFlightBooking() {
  let ref: string = "";
  let attempts: number = 0;

  do {
    if (attempts > 100) {
      throw new ApiError(
        httpStatus.INTERNAL_SERVER_ERROR,
        "Failed to generate reference number"
      );
    }
    ref = Math.floor(100000 + Math.random() * 900000).toString();
    attempts = attempts + 1;

    const isExist = await travelFlightBookingModel.exists({
      referenceNumber: ref,
    });
    if (!isExist) break;
  } while (true);

  return ref;
}

async function generateRefNumForTravelPackageBooking() {
  let ref: string = "";
  let attempts: number = 0;

  do {
    if (attempts > 100) {
      throw new ApiError(
        httpStatus.INTERNAL_SERVER_ERROR,
        "Failed to generate reference number"
      );
    }
    ref = Math.floor(100000 + Math.random() * 900000).toString();
    attempts = attempts + 1;

    const isExist = await travelPackageBookingModel.exists({
      referenceNumber: ref,
    });
    if (!isExist) break;
  } while (true);

  return ref;
}

async function createTravelFlightBooking(
  payload: CreateTravelFlightBookingRequest
) {
  const referenceNumber = await generateRefNumForTravelFlightBooking();
  return await travelFlightBookingModel.create({
    ...payload,
    referenceNumber,
  });
}

async function createTravelPackageBooking(
  payload: CreateTravelPackageBookingRequest
) {
  const referenceNumber = await generateRefNumForTravelPackageBooking();
  return await travelPackageBookingModel.create({
    ...payload,
    referenceNumber,
  });
}

export { createTravelFlightBooking, createTravelPackageBooking };
