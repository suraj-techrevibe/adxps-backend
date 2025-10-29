import httpStatus from "http-status";
import { customAlphabet } from "nanoid";

import {
  travelFlightBookingModel,
  travelPackageBookingModel,
  travelFlightDealModel,
} from "../models";
import { ApiError } from "../utils/apiError";
import { travelValidation } from "../validations";
import { CreateTravelFlightBookingPayload } from "../lib/types";

async function getTravelFlightBookingRef() {
  const MAX_ATTEMPTS = 10;

  const alphabet = "0123456789";
  const nanoid = customAlphabet(alphabet, 12);

  for (let attempts = 0; attempts < MAX_ATTEMPTS; attempts++) {
    const ref = nanoid();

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
  const MAX_ATTEMPTS = 10;

  const alphabet = "0123456789";
  const nanoid = customAlphabet(alphabet, 12);

  for (let attempts = 0; attempts < MAX_ATTEMPTS; attempts++) {
    const ref = nanoid();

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

  const { dealId, ...others } = payload;
  const parsedPayload: CreateTravelFlightBookingPayload = {
    ...others,
    referenceNumber,
    deal: null,
  };

  if (dealId) {
    const dealInfo = await getTravelFlightDealById(dealId);

    if (dealInfo) {
      parsedPayload.deal = {
        id: dealInfo.id,
        airlines: dealInfo.airlines,
        departureDate: dealInfo.departureDate,
        returnDate: dealInfo.returnDate ?? null,
        price: dealInfo.price,
      };
    }
  }

  return await travelFlightBookingModel.create({
    ...parsedPayload,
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

async function changeTravelFlightDealStatusById(
  id: string,
  payload: travelValidation.ChangeTravelFlightDealStatusRequest["body"]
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
  changeTravelFlightDealStatusById,
};
