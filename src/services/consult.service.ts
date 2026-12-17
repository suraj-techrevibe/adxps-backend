import mongoose from "mongoose";
import httpStatus from "http-status";
import { customAlphabet } from "nanoid";

import {
  consultAppointmentBookingModel,
  consultInstructorBookingModel,
} from "../models";
import { ApiError } from "../utils/apiError";
import { consultValidation } from "../validations";
import * as loyaltyService from "./loyalty.service";
import { LoyaltyTransactionSourceEnum } from "../lib/enums";
import { resolveBookingPaymentPayload } from "../helpers/resolveBookingPaymentPayload";
import { resolveBookingWorkflowPayload } from "../helpers/resolveBookingWorkflowPayload";

async function getConsultAppointmentBookingRef(): Promise<string> {
  const MAX_ATTEMPTS = 10;

  const alphabet = "0123456789";
  const nanoid = customAlphabet(alphabet, 12);

  for (let attempts = 0; attempts < MAX_ATTEMPTS; attempts++) {
    const ref = nanoid();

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
  payload: consultValidation.CreateConsultAppointmentRequest["body"],
  userId: string | null
) {
  const referenceNumber = await getConsultAppointmentBookingRef();
  return await consultAppointmentBookingModel.create({
    ...payload,
    referenceNumber,
    userId,
  });
}

async function getConsultInstructorBookingRef(): Promise<string> {
  const MAX_ATTEMPTS = 10;

  const alphabet = "0123456789";
  const nanoid = customAlphabet(alphabet, 12);

  for (let attempts = 0; attempts < MAX_ATTEMPTS; attempts++) {
    const ref = nanoid();

    const exists = await consultInstructorBookingModel.exists({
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

async function queryConsultAppointmentBookings(
  filter: Record<string, unknown> = {},
  options: Record<string, unknown> = {}
) {
  filter.isDeleted = { $ne: true };
  return await consultAppointmentBookingModel.paginate(filter, options);
}

async function getConsultAppointmentBookingById(id: string) {
  return await consultAppointmentBookingModel.findById(id);
}

async function updateConsultAppointmentBookingWorkflowById(
  id: string,
  payload: consultValidation.UpdateConsultAppointmentBookingWorkflowByIdRequest["body"]
) {
  const bookingDoc = await getConsultAppointmentBookingById(id);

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
            LoyaltyTransactionSourceEnum.CONSULT_APPOINTMENT_BOOKING,
            bookingDoc.id,
            mongoClientSession
          );
        }
      },
      async () => {
        if (bookingDoc.userId) {
          await loyaltyService.cancelLoyaltyPoints(
            bookingDoc.userId.toString(),
            LoyaltyTransactionSourceEnum.CONSULT_APPOINTMENT_BOOKING,
            bookingDoc.id,
            mongoClientSession
          );
        }
      }
    );

    const updatedBookingDoc =
      await consultAppointmentBookingModel.findByIdAndUpdate(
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

async function updateConsultAppointmentBookingPaymentById(
  id: string,
  payload: consultValidation.UpdateConsultAppointmentBookingPaymentByIdRequest["body"]
) {
  const bookingDoc = await getConsultAppointmentBookingById(id);

  if (!bookingDoc) {
    throw new ApiError(httpStatus.NOT_FOUND, "No booking found");
  }

  const resolvedPayload = await resolveBookingPaymentPayload(
    bookingDoc.payment,
    payload
  );

  return await consultAppointmentBookingModel.findByIdAndUpdate(
    id,
    { $set: resolvedPayload },
    { new: true }
  );
}

async function createConsultInstructorBooking(
  payload: consultValidation.CreateConsultInstructorRequest["body"],
  userId: string | null
) {
  const referenceNumber = await getConsultInstructorBookingRef();
  return await consultInstructorBookingModel.create({
    ...payload,
    referenceNumber,
    userId,
  });
}

async function queryConsultInstructorBookings(
  filter: Record<string, unknown> = {},
  options: Record<string, unknown> = {}
) {
  filter.isDeleted = { $ne: true };
  return await consultInstructorBookingModel.paginate(filter, options);
}

async function getConsultInstructorBookingById(id: string) {
  return await consultInstructorBookingModel.findById(id);
}

async function updateConsultInstructorBookingWorkflowById(
  id: string,
  payload: consultValidation.UpdateConsultInstructorBookingWorkflowByIdRequest["body"]
) {
  const bookingDoc = await getConsultInstructorBookingById(id);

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
            LoyaltyTransactionSourceEnum.CONSULT_INSTRUCTOR_BOOKING,
            bookingDoc.id,
            mongoClientSession
          );
        }
      },
      async () => {
        if (bookingDoc.userId) {
          await loyaltyService.cancelLoyaltyPoints(
            bookingDoc.userId.toString(),
            LoyaltyTransactionSourceEnum.CONSULT_INSTRUCTOR_BOOKING,
            bookingDoc.id,
            mongoClientSession
          );
        }
      }
    );

    const updatedBookingDoc =
      await consultInstructorBookingModel.findByIdAndUpdate(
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

async function updateConsultInstructorBookingPaymentById(
  id: string,
  payload: consultValidation.UpdateConsultInstructorBookingPaymentByIdRequest["body"]
) {
  const bookingDoc = await getConsultInstructorBookingById(id);

  if (!bookingDoc) {
    throw new ApiError(httpStatus.NOT_FOUND, "No booking found");
  }

  const resolvedPayload = await resolveBookingPaymentPayload(
    bookingDoc.payment,
    payload
  );

  return await consultInstructorBookingModel.findByIdAndUpdate(
    id,
    { $set: resolvedPayload },
    { new: true }
  );
}

async function deleteConsultAppointmentBookingById(id: string) {
  const booking = await getConsultAppointmentBookingById(id);
  if (!booking) {
    throw new ApiError(httpStatus.NOT_FOUND, "No appointment booking found");
  }
  booking.isDeleted = true;
  booking.deletedAt = new Date();
  await booking.save();
  return booking;
}

async function deleteConsultInstructorBookingById(id: string) {
  const booking = await getConsultInstructorBookingById(id);
  if (!booking) {
    throw new ApiError(httpStatus.NOT_FOUND, "No instructor booking found");
  }
  booking.isDeleted = true;
  booking.deletedAt = new Date();
  await booking.save();
  return booking;
}

export {
  createConsultAppointmentBooking,
  queryConsultAppointmentBookings,
  getConsultAppointmentBookingById,
  updateConsultAppointmentBookingWorkflowById,
  updateConsultAppointmentBookingPaymentById,
  createConsultInstructorBooking,
  queryConsultInstructorBookings,
  getConsultInstructorBookingById,
  updateConsultInstructorBookingWorkflowById,
  updateConsultInstructorBookingPaymentById,
  deleteConsultAppointmentBookingById,
  deleteConsultInstructorBookingById,
};
