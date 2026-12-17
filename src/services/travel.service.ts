import mongoose from "mongoose";
import httpStatus from "http-status";
import { customAlphabet } from "nanoid";

import {
  travelFlightBookingModel,
  travelPackageBookingModel,
  travelFlightDealModel,
} from "../models";
import { ApiError } from "../utils/apiError";
import { travelValidation } from "../validations";
import * as loyaltyService from "./loyalty.service";
import { resolveBookingWorkflowPayload } from "../helpers/resolveBookingWorkflowPayload";
import { LoyaltyTransactionSourceEnum } from "../lib/enums";
import { CreateTravelFlightBookingPayload } from "../lib/types";
import { resolveBookingPaymentPayload } from "../helpers/resolveBookingPaymentPayload";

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
  filter: Record<string, unknown> = {},
  options: Record<string, unknown> = {}
) {
  filter.isDeleted = { $ne: true };
  return await travelFlightBookingModel.paginate(filter, options);
}

async function getTravelFlightBookingById(id: string) {
  return await travelFlightBookingModel.findById(id);
}

async function updateTravelFlightBookingWorkflowById(
  id: string,
  payload: travelValidation.UpdateTravelFlightBookingWorkflowByIdRequest["body"]
) {
  const bookingDoc = await getTravelFlightBookingById(id);

  if (!bookingDoc) {
    throw new ApiError(httpStatus.NOT_FOUND, "No booking found");
  }

  const mongoClientSession = await mongoose.startSession();
  mongoClientSession.startTransaction();

  try {
    const resolvedPayload = await resolveBookingWorkflowPayload(
      bookingDoc.workflow,
      payload,
      async () => {
        if (bookingDoc.userId) {
          await loyaltyService.earnLoyaltyPoints(
            bookingDoc.userId.toString(),
            LoyaltyTransactionSourceEnum.TRAVEL_FLIGHT_BOOKING,
            bookingDoc.id,
            mongoClientSession
          );
        }
      },
      async () => {
        if (bookingDoc.userId) {
          await loyaltyService.cancelLoyaltyPoints(
            bookingDoc.userId.toString(),
            LoyaltyTransactionSourceEnum.TRAVEL_FLIGHT_BOOKING,
            bookingDoc.id,
            mongoClientSession
          );
        }
      }
    );

    const updatedBookingDoc = await travelFlightBookingModel.findByIdAndUpdate(
      id,
      { $set: resolvedPayload },
      {
        new: true,
        session: mongoClientSession,
      }
    );

    await mongoClientSession.commitTransaction();
    return updatedBookingDoc;
  } catch (error) {
    await mongoClientSession.abortTransaction();

    const errorMessage =
      error instanceof ApiError && error.message
        ? error.message
        : "Failed to update workflow detail";
    const errorStatusCode =
      error instanceof ApiError && error.statusCode
        ? error.statusCode
        : httpStatus.BAD_REQUEST;

    throw new ApiError(errorStatusCode, errorMessage);
  } finally {
    mongoClientSession.endSession();
  }
}

async function updateTravelFlightBookingPaymentById(
  id: string,
  payload: travelValidation.UpdateTravelFlightBookingPaymentByIdRequest["body"]
) {
  const bookingDoc = await getTravelFlightBookingById(id);

  if (!bookingDoc) {
    throw new ApiError(httpStatus.NOT_FOUND, "No booking found");
  }

  const resolvedPayload = await resolveBookingPaymentPayload(
    bookingDoc.payment,
    payload
  );

  return await travelFlightBookingModel.findByIdAndUpdate(
    id,
    { $set: resolvedPayload },
    { new: true }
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
  filter: Record<string, unknown> = {},
  options: Record<string, unknown> = {}
) {
  filter.isDeleted = { $ne: true };
  return await travelPackageBookingModel.paginate(filter, options);
}

async function getTravelPackageBookingById(id: string) {
  return await travelPackageBookingModel.findById(id);
}

async function updateTravelPackageBookingWorkflowById(
  id: string,
  payload: travelValidation.UpdateTravelPackageBookingWorkflowByIdRequest["body"]
) {
  const bookingDoc = await getTravelPackageBookingById(id);

  if (!bookingDoc) {
    throw new ApiError(httpStatus.NOT_FOUND, "No booking found");
  }

  const mongoClientSession = await mongoose.startSession();
  mongoClientSession.startTransaction();

  try {
    const resolvedPayload = await resolveBookingWorkflowPayload(
      bookingDoc.workflow,
      payload,
      async () => {
        if (bookingDoc.userId) {
          await loyaltyService.earnLoyaltyPoints(
            bookingDoc.userId.toString(),
            LoyaltyTransactionSourceEnum.TRAVEL_PACKAGE_BOOKING,
            bookingDoc.id,
            mongoClientSession
          );
        }
      },
      async () => {
        if (bookingDoc.userId) {
          await loyaltyService.cancelLoyaltyPoints(
            bookingDoc.userId.toString(),
            LoyaltyTransactionSourceEnum.TRAVEL_PACKAGE_BOOKING,
            bookingDoc.id,
            mongoClientSession
          );
        }
      }
    );

    const updatedBookingDoc = await travelPackageBookingModel.findByIdAndUpdate(
      id,
      { $set: resolvedPayload },
      {
        new: true,
        session: mongoClientSession,
      }
    );

    await mongoClientSession.commitTransaction();
    return updatedBookingDoc;
  } catch (error) {
    await mongoClientSession.abortTransaction();

    const errorMessage =
      error instanceof ApiError && error.message
        ? error.message
        : "Failed to update workflow detail";
    const errorStatusCode =
      error instanceof ApiError && error.statusCode
        ? error.statusCode
        : httpStatus.BAD_REQUEST;

    throw new ApiError(errorStatusCode, errorMessage);
  } finally {
    mongoClientSession.endSession();
  }
}

async function updateTravelPackageBookingPaymentById(
  id: string,
  payload: travelValidation.UpdateTravelPackageBookingPaymentByIdRequest["body"]
) {
  const bookingDoc = await getTravelPackageBookingById(id);

  if (!bookingDoc) {
    throw new ApiError(httpStatus.NOT_FOUND, "No booking found");
  }

  const resolvedPayload = await resolveBookingPaymentPayload(
    bookingDoc.payment,
    payload
  );

  return await travelPackageBookingModel.findByIdAndUpdate(
    id,
    { $set: resolvedPayload },
    { new: true }
  );
}

async function createTravelFlightDeal(
  payload: travelValidation.CreateTravelFlightDealRequest["body"]
) {
  return await travelFlightDealModel.create(payload);
}

async function queryTravelFlightDeals(
  filter: Record<string, unknown> = {},
  options: Record<string, unknown> = {}
) {
  filter.isDeleted = { $ne: true };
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

async function deleteTravelFlightDealById(id: string) {
  const deal = await getTravelFlightDealById(id);
  if (!deal) {
    throw new ApiError(httpStatus.NOT_FOUND, "No flight deal found");
  }
  deal.isDeleted = true;
  deal.deletedAt = new Date();
  await deal.save();
  return deal;
}

async function deleteTravelFlightBookingById(id: string) {
  const booking = await getTravelFlightBookingById(id);
  if (!booking) {
    throw new ApiError(httpStatus.NOT_FOUND, "No flight booking found");
  }
  booking.isDeleted = true;
  booking.deletedAt = new Date();
  await booking.save();
  return booking;
}

async function deleteTravelPackageBookingById(id: string) {
  const booking = await getTravelPackageBookingById(id);
  if (!booking) {
    throw new ApiError(httpStatus.NOT_FOUND, "No package booking found");
  }
  booking.isDeleted = true;
  booking.deletedAt = new Date();
  await booking.save();
  return booking;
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
  deleteTravelFlightDealById,
  deleteTravelFlightBookingById,
  deleteTravelPackageBookingById,
};
