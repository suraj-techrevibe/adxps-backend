import mongoose from "mongoose";
import httpStatus from "http-status";
import { customAlphabet } from "nanoid";

import {
  BookingPaymentStatusEnum,
  LoyaltyTransactionSourceEnum,
  StripePaymentActionEnum,
  VisaStatusEnum,
} from "../lib/enums";
import { ApiError } from "../utils/apiError";
import { taxationValidation } from "../validations";
import * as loyaltyService from "./loyalty.service";
import * as stripeService from "./stripe.service";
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
  filter: Record<string, unknown> = {},
  options: Record<string, unknown> = {}
) {
  filter.isDeleted = { $ne: true };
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
  filter: Record<string, unknown> = {},
  options: Record<string, unknown> = {}
) {
  filter.isDeleted = { $ne: true };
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

const FEE_VISA_55: VisaStatusEnum[] = [
  VisaStatusEnum.StudentAndTrainingVisa,
  VisaStatusEnum.TemporaryGraduateVisa,
];

function getTaxFilingFee(visaStatus: VisaStatusEnum): number {
  return FEE_VISA_55.includes(visaStatus) ? 55 : 70;
}

async function createTaxFilingCheckout(
  appName: string,
  filingId: string,
  successUrl: string,
  cancelUrl: string
) {
  const filing = await taxFilingModel.findById(filingId);
  if (!filing) {
    throw new ApiError(httpStatus.NOT_FOUND, "Tax filing not found");
  }

  if (filing.payment.status === BookingPaymentStatusEnum.PAID) {
    throw new ApiError(
      httpStatus.BAD_REQUEST,
      "Tax filing fee already paid"
    );
  }

  const fee = getTaxFilingFee(filing.visaStatus as VisaStatusEnum);
  const amountInCents = fee * 100;

  const session = await stripeService.createCheckoutSession(
    appName,
    [
      {
        price_data: {
          currency: "aud",
          product_data: {
            name: "Tax Filing Fee",
            description: `Visa Status: ${filing.visaStatus}`,
          },
          unit_amount: amountInCents,
        },
        quantity: 1,
      },
    ],
    {
      action: StripePaymentActionEnum.PAY_TAX_FILING_FEE,
      filingId: filing._id.toString(),
    },
    successUrl,
    cancelUrl,
    filing.email
  );

  filing.payment.status = BookingPaymentStatusEnum.PENDING;
  await filing.save();

  return { url: session.url, sessionId: session.id };
}

async function deleteTaxFilingById(id: string) {
  const doc = await getTaxFilingById(id);
  if (!doc) {
    throw new ApiError(httpStatus.NOT_FOUND, "Not found");
  }
  doc.isDeleted = true;
  doc.deletedAt = new Date();
  await doc.save();
  return doc;
}

async function deleteTaxExpertBookingById(id: string) {
  const doc = await getTaxExpertBookingById(id);
  if (!doc) {
    throw new ApiError(httpStatus.NOT_FOUND, "Not found");
  }
  doc.isDeleted = true;
  doc.deletedAt = new Date();
  await doc.save();
  return doc;
}

export {
  createTaxFiling,
  queryTaxFilings,
  getTaxFilingById,
  updateTaxFilingWorkflowById,
  updateTaxFilingPaymentById,
  deleteTaxFilingById,
  createTaxExpertBooking,
  queryTaxExpertBookings,
  getTaxExpertBookingById,
  updateTaxExpertBookingWorkflowById,
  updateTaxExpertBookingPaymentById,
  deleteTaxExpertBookingById,
  createTaxFilingCheckout,
};
