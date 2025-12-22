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

async function createTravelFlightBooking(
  payload: travelValidation.CreateTravelFlightBookingRequest["body"],
  userId: string | null
) {
  const referenceNumber = await getTravelFlightBookingRef();

  const { dealId, ...others } = payload;
  const parsedPayload: CreateTravelFlightBookingPayload = {
    ...others,
    referenceNumber,
    userId,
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

async function queryTravelFlightBookings(
  filter: Record<string, any> = {},
  options: Record<string, any> = {}
) {
  return await travelFlightBookingModel.paginate(filter, options);
}

async function getTravelFlightBookingById(id: string) {
  return await travelFlightBookingModel.findById(id);
}

async function updateTravelFlightBookingWorkflowById(
  id: string,
  payload: travelValidation.UpdateTravelFlightBookingWorkflowByIdRequest["body"]
) {
  const travelFlightBookingDoc = await getTravelFlightBookingById(id);

  if (!travelFlightBookingDoc) {
    throw new ApiError(httpStatus.NOT_FOUND, "No booking found");
  }

  const workflow = {
    ...travelFlightBookingDoc.workflow,
    ...payload,
  };

  Object.assign(travelFlightBookingDoc, { workflow });
  await travelFlightBookingDoc.save();
  return travelFlightBookingDoc;
}

async function updateTravelFlightBookingPaymentById(
  id: string,
  payload: travelValidation.UpdateTravelFlightBookingPaymentByIdRequest["body"]
) {
  const travelFlightBookingDoc = await getTravelFlightBookingById(id);

  if (!travelFlightBookingDoc) {
    throw new ApiError(httpStatus.NOT_FOUND, "No booking found");
  }

  const payment = {
    ...travelFlightBookingDoc.payment,
    ...payload,
  };

  Object.assign(travelFlightBookingDoc, { payment });
  await travelFlightBookingDoc.save();
  return travelFlightBookingDoc;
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

async function createTravelPackageBooking(
  payload: travelValidation.CreateTravelPackageBookingRequest["body"],
  userId: string | null
) {
  const referenceNumber = await getTravelPackageBookingRef();
  return await travelPackageBookingModel.create({
    ...payload,
    referenceNumber,
    userId,
  });
}

async function queryTravelPackageBookings(
  filter: Record<string, any> = {},
  options: Record<string, any> = {}
) {
  return await travelPackageBookingModel.paginate(filter, options);
}

async function getTravelPackageBookingById(id: string) {
  return await travelPackageBookingModel.findById(id);
}

async function updateTravelPackageBookingWorkflowById(
  id: string,
  payload: travelValidation.UpdateTravelPackageBookingWorkflowByIdRequest["body"]
) {
  const travelPackageBookingDoc = await getTravelPackageBookingById(id);

  if (!travelPackageBookingDoc) {
    throw new ApiError(httpStatus.NOT_FOUND, "No booking found");
  }

  const workflow = {
    ...travelPackageBookingDoc.workflow,
    ...payload,
  };

  Object.assign(travelPackageBookingDoc, { workflow });
  await travelPackageBookingDoc.save();
  return travelPackageBookingDoc;
}

async function updateTravelPackageBookingPaymentById(
  id: string,
  payload: travelValidation.UpdateTravelPackageBookingPaymentByIdRequest["body"]
) {
  const travelPackageBookingDoc = await getTravelPackageBookingById(id);

  if (!travelPackageBookingDoc) {
    throw new ApiError(httpStatus.NOT_FOUND, "No booking found");
  }

  const payment = {
    ...travelPackageBookingDoc.payment,
    ...payload,
  };

  Object.assign(travelPackageBookingDoc, { payment });
  await travelPackageBookingDoc.save();
  return travelPackageBookingDoc;
}

async function createTravelFlightDeal(
  payload: travelValidation.CreateTravelFlightDealRequest["body"]
) {
  return await travelFlightDealModel.create(payload);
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
  queryTravelFlightBookings,
  getTravelFlightBookingById,
  updateTravelFlightBookingWorkflowById,
  updateTravelFlightBookingPaymentById,
  createTravelPackageBooking,
  queryTravelPackageBookings,
  getTravelPackageBookingById,
  updateTravelPackageBookingWorkflowById,
  updateTravelPackageBookingPaymentById,
  createTravelFlightDeal,
  queryTravelFlightDeals,
  getTravelFlightDealById,
  updateTravelFlightDealById,
  changeTravelFlightDealStatusById,
};
