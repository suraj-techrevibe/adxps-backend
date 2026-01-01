import mongoose from "mongoose";
import httpStatus from "http-status";
import { customAlphabet } from "nanoid";

import {
  BookingPaymentStatusEnum,
  LoyaltyTransactionSourceEnum,
} from "../lib/enums";
import { ApiError } from "../utils/apiError";
import { taxationValidation } from "../validations";
import * as loyaltyService from "./loyalty.service";
import { taxFilingModel, taxExpertBookingModel } from "../models";
import { bookingPaymentStatusTransitions } from "../constants/bookingPaymentStatusTransitions";
import { resolveBookingWorkflowPayload } from "../helpers/resolveBookingWorkflowPayload";
import { resolveBookingPaymentPayload } from "../helpers/resolveBookingPaymentPayload";

async function getTaxFilingRef(): Promise<string> {
  const MAX_ATTEMPTS = 10;

  const alphabet = "0123456789";
  const nanoid = customAlphabet(alphabet, 12);

  for (let attempts = 0; attempts < MAX_ATTEMPTS; attempts++) {
    const ref = nanoid();

    const exists = await taxFilingModel.exists({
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

async function createTaxFiling(
  payload: taxationValidation.CreateTaxFilingRequest["body"],
  userId: string | null
) {
  const referenceNumber = await getTaxFilingRef();
  return await taxFilingModel.create({
    ...payload,
    referenceNumber,
    userId,
  });
}

async function queryTaxFilings(
  filter: Record<string, any> = {},
  options: Record<string, any> = {}
) {
  return await taxFilingModel.paginate(filter, options);
}

async function getTaxFilingById(id: string) {
  return await taxFilingModel.findById(id);
}

async function updateTaxFilingWorkflowById(
  id: string,
  payload: taxationValidation.UpdateTaxFilingWorkflowByIdRequest["body"]
) {
  const bookingDoc = await getTaxFilingById(id);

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
            LoyaltyTransactionSourceEnum.TAX_FILING,
            bookingDoc.id,
            mongoClientSession
          );
        }
      },
      async () => {
        if (bookingDoc.userId) {
          await loyaltyService.cancelLoyaltyPoints(
            bookingDoc.userId.toString(),
            LoyaltyTransactionSourceEnum.TAX_FILING,
            bookingDoc.id,
            mongoClientSession
          );
        }
      }
    );

    const updatedBookingDoc = await taxFilingModel.findByIdAndUpdate(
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

async function updateTaxFilingPaymentById(
  id: string,
  payload: taxationValidation.UpdateTaxFilingPaymentByIdRequest["body"]
) {
  const bookingDoc = await getTaxFilingById(id);

  if (!bookingDoc) {
    throw new ApiError(httpStatus.NOT_FOUND, "No booking found");
  }

  const resolvedPayload = await resolveBookingPaymentPayload(
    bookingDoc.payment,
    payload
  );

  return await taxFilingModel.findByIdAndUpdate(
    id,
    { $set: resolvedPayload },
    { new: true }
  );
}

async function getTaxExpertBookingRef(): Promise<string> {
  const MAX_ATTEMPTS = 10;

  const alphabet = "0123456789";
  const nanoid = customAlphabet(alphabet, 12);

  for (let attempts = 0; attempts < MAX_ATTEMPTS; attempts++) {
    const ref = nanoid();

    const exists = await taxExpertBookingModel.exists({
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

async function createTaxExpertBooking(
  payload: taxationValidation.CreateTaxExpertBookingRequest["body"],
  userId: string | null
) {
  const referenceNumber = await getTaxExpertBookingRef();
  return await taxExpertBookingModel.create({
    ...payload,
    referenceNumber,
    userId,
  });
}

async function queryTaxExpertBookings(
  filter: Record<string, any> = {},
  options: Record<string, any> = {}
) {
  return await taxExpertBookingModel.paginate(filter, options);
}

async function getTaxExpertBookingById(id: string) {
  return await taxExpertBookingModel.findById(id);
}

async function updateTaxExpertBookingWorkflowById(
  id: string,
  payload: taxationValidation.UpdateTaxExpertBookingWorkflowByIdRequest["body"]
) {
  const bookingDoc = await getTaxExpertBookingById(id);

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
            LoyaltyTransactionSourceEnum.TAX_EXPERT_BOOKING,
            bookingDoc.id,
            mongoClientSession
          );
        }
      },
      async () => {
        if (bookingDoc.userId) {
          await loyaltyService.cancelLoyaltyPoints(
            bookingDoc.userId.toString(),
            LoyaltyTransactionSourceEnum.TAX_EXPERT_BOOKING,
            bookingDoc.id,
            mongoClientSession
          );
        }
      }
    );

    const updatedBookingDoc = await taxExpertBookingModel.findByIdAndUpdate(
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

async function updateTaxExpertBookingPaymentById(
  id: string,
  payload: taxationValidation.UpdateTaxExpertBookingPaymentByIdRequest["body"]
) {
  const bookingDoc = await getTaxExpertBookingById(id);

  if (!bookingDoc) {
    throw new ApiError(httpStatus.NOT_FOUND, "No booking found");
  }

  const resolvedPayload = await resolveBookingPaymentPayload(
    bookingDoc.payment,
    payload
  );

  return await taxExpertBookingModel.findByIdAndUpdate(
    id,
    { $set: resolvedPayload },
    { new: true }
  );
}

export {
  createTaxFiling,
  queryTaxFilings,
  getTaxFilingById,
  updateTaxFilingWorkflowById,
  updateTaxFilingPaymentById,
  createTaxExpertBooking,
  queryTaxExpertBookings,
  getTaxExpertBookingById,
  updateTaxExpertBookingWorkflowById,
  updateTaxExpertBookingPaymentById,
};
