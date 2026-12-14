import mongoose from "mongoose";
import httpStatus from "http-status";

import { ApiError } from "../utils/apiError";
import { loanInquiryModel } from "../models";
import { loanInquiryValidation } from "../validations";
import { resolveBookingWorkflowPayload } from "../helpers/resolveBookingWorkflowPayload";

async function createLoanInquiry(
  payload: loanInquiryValidation.CreateLoanInquiryRequest["body"],
  userId: string | null
) {
  return await loanInquiryModel.create({
    ...payload,
    userId,
  });
}

async function queryLoanInquiries(
  filter: Record<string, unknown> = {},
  options: Record<string, unknown> = {}
) {
  filter.isDeleted = { $ne: true };
  return await loanInquiryModel.paginate(filter, options);
}

async function getLoanInquiryById(id: string) {
  return await loanInquiryModel.findById(id);
}

async function updateLoanInquiryWorkflowById(
  id: string,
  payload: loanInquiryValidation.UpdateLoanInquiryWorkflowByIdRequest["body"]
) {
  const bookingDoc = await getLoanInquiryById(id);

  if (!bookingDoc) {
    throw new ApiError(httpStatus.NOT_FOUND, "No loan inquiry found");
  }

  const mongoClientSession = await mongoose.startSession();
  mongoClientSession.startTransaction();

  try {
    const resolvedPayload = await resolveBookingWorkflowPayload(
      bookingDoc.workflow,
      payload,
      async () => {},
      async () => {}
    );

    const updatedBookingDoc = await loanInquiryModel.findByIdAndUpdate(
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

async function deleteLoanInquiryById(id: string) {
  const doc = await getLoanInquiryById(id);
  if (!doc) {
    throw new ApiError(httpStatus.NOT_FOUND, "Not found");
  }
  doc.isDeleted = true;
  doc.deletedAt = new Date();
  await doc.save();
  return doc;
}

export {
  createLoanInquiry,
  queryLoanInquiries,
  getLoanInquiryById,
  updateLoanInquiryWorkflowById,
  deleteLoanInquiryById,
};
