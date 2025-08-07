import httpStatus from "http-status";

import {
  travelFlightBookingModel,
  travelPackageBookingModel,
  travelFlightDealModel,
} from "../models";
import { ApiError } from "../utils/apiError";
import { travelValidation } from "../validations";

async function getTravelFlightBookingRef() {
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

async function getTravelPackageBookingRef() {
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

async function queryTravelFlightDeals(
  filter: Record<string, any> = {},
  options: Record<string, any> = {}
) {
  return await travelFlightDealModel.paginate(filter, options);
}

async function getTravelFlightDealById(id: string) {
  return await travelFlightDealModel.findById(id);
}

async function createTravelFlightDeal(
  payload: travelValidation.CreateTravelFlightDealRequest["body"]
) {
  return await travelFlightDealModel.create(payload);
}

async function updateTravelFlightDealById(
  id: string,
  payload: travelValidation.UpdateTravelFlightDealRequest["body"]
) {
  return await travelFlightDealModel.findByIdAndUpdate(id, payload, {
    new: true,
  });
}

export {
  createTravelFlightBooking,
  createTravelPackageBooking,
  queryTravelFlightDeals,
  getTravelFlightDealById,
  createTravelFlightDeal,
  updateTravelFlightDealById,
};
