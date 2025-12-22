import httpStatus from "http-status";
import { customAlphabet } from "nanoid";

import {
  consultAppointmentBookingModel,
  consultInstructorBookingModel,
} from "../models";
import { ApiError } from "../utils/apiError";
import { consultValidation } from "../validations";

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
  filter: Record<string, any> = {},
  options: Record<string, any> = {}
) {
  return await consultAppointmentBookingModel.paginate(filter, options);
}

async function getConsultAppointmentBookingById(id: string) {
  return await consultAppointmentBookingModel.findById(id);
}

async function updateConsultAppointmentBookingWorkflowById(
  id: string,
  payload: consultValidation.UpdateConsultAppointmentBookingWorkflowByIdRequest["body"]
) {
  const consultAppointmentBookingDoc =
    await getConsultAppointmentBookingById(id);

  if (!consultAppointmentBookingDoc) {
    throw new ApiError(httpStatus.NOT_FOUND, "No booking found");
  }

  const workflow = {
    ...consultAppointmentBookingDoc.workflow,
    ...payload,
  };

  Object.assign(consultAppointmentBookingDoc, { workflow });
  await consultAppointmentBookingDoc.save();
  return consultAppointmentBookingDoc;
}

async function updateConsultAppointmentBookingPaymentById(
  id: string,
  payload: consultValidation.UpdateConsultAppointmentBookingPaymentByIdRequest["body"]
) {
  const consultAppointmentBookingDoc =
    await getConsultAppointmentBookingById(id);

  if (!consultAppointmentBookingDoc) {
    throw new ApiError(httpStatus.NOT_FOUND, "No booking found");
  }

  const payment = {
    ...consultAppointmentBookingDoc.payment,
    ...payload,
  };

  Object.assign(consultAppointmentBookingDoc, { payment });
  await consultAppointmentBookingDoc.save();
  return consultAppointmentBookingDoc;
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
  filter: Record<string, any> = {},
  options: Record<string, any> = {}
) {
  return await consultInstructorBookingModel.paginate(filter, options);
}

async function getConsultInstructorBookingById(id: string) {
  return await consultInstructorBookingModel.findById(id);
}

async function updateConsultInstructorBookingWorkflowById(
  id: string,
  payload: consultValidation.UpdateConsultInstructorBookingWorkflowByIdRequest["body"]
) {
  const consultInstructorBookingDoc = await getConsultInstructorBookingById(id);

  if (!consultInstructorBookingDoc) {
    throw new ApiError(httpStatus.NOT_FOUND, "No booking found");
  }

  const workflow = {
    ...consultInstructorBookingDoc.workflow,
    ...payload,
  };

  Object.assign(consultInstructorBookingDoc, { workflow });
  await consultInstructorBookingDoc.save();
  return consultInstructorBookingDoc;
}

async function updateConsultInstructorBookingPaymentById(
  id: string,
  payload: consultValidation.UpdateConsultInstructorBookingPaymentByIdRequest["body"]
) {
  const consultInstructorBookingDoc = await getConsultInstructorBookingById(id);

  if (!consultInstructorBookingDoc) {
    throw new ApiError(httpStatus.NOT_FOUND, "No booking found");
  }

  const payment = {
    ...consultInstructorBookingDoc.payment,
    ...payload,
  };

  Object.assign(consultInstructorBookingDoc, { payment });
  await consultInstructorBookingDoc.save();
  return consultInstructorBookingDoc;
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
};
