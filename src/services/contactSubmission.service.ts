import mongoose from "mongoose";
import httpStatus from "http-status";

import { ApiError } from "../utils/apiError";
import { contactSubmissionModel } from "../models";
import { contactSubmissionValidation } from "../validations";
import { resolveBookingWorkflowPayload } from "../helpers/resolveBookingWorkflowPayload";

async function createContactSubmission(
  payload: contactSubmissionValidation.CreateContactSubmissionRequest["body"],
  userId: string | null
) {
  return await contactSubmissionModel.create({
    ...payload,
    userId,
  });
}

async function queryContactSubmissions(
  filter: Record<string, unknown> = {},
  options: Record<string, unknown> = {}
) {
  filter.isDeleted = { $ne: true };
  return await contactSubmissionModel.paginate(filter, options);
}

async function getContactSubmissionById(id: string) {
  return await contactSubmissionModel.findById(id);
}

async function updateContactSubmissionWorkflowById(
  id: string,
  payload: contactSubmissionValidation.UpdateContactSubmissionWorkflowByIdRequest["body"]
) {
  const doc = await getContactSubmissionById(id);

  if (!doc) {
    throw new ApiError(httpStatus.NOT_FOUND, "No contact submission found");
  }

  const mongoClientSession = await mongoose.startSession();
  mongoClientSession.startTransaction();

  try {
    const resolvedPayload = await resolveBookingWorkflowPayload(
      doc.workflow,
      payload,
      async () => {},
      async () => {}
    );

    const updatedDoc = await contactSubmissionModel.findByIdAndUpdate(
      id,
      { $set: resolvedPayload },
      {
        new: true,
        session: mongoClientSession,
      }
    );

    await mongoClientSession.commitTransaction();
    return updatedDoc;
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

async function deleteContactSubmissionById(id: string) {
  const doc = await getContactSubmissionById(id);

  if (!doc) {
    throw new ApiError(httpStatus.NOT_FOUND, "No contact submission found");
  }

  doc.isDeleted = true;
  doc.deletedAt = new Date();
  await doc.save();
  return doc;
}

export {
  createContactSubmission,
  queryContactSubmissions,
  getContactSubmissionById,
  updateContactSubmissionWorkflowById,
  deleteContactSubmissionById,
};
