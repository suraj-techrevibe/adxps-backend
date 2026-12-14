import mongoose from "mongoose";
import httpStatus from "http-status";

import { ApiError } from "../utils/apiError";
import { kirtanSaanjhPartnerModel } from "../models";
import { kirtanSaanjhPartnerValidation } from "../validations";
import { resolveBookingWorkflowPayload } from "../helpers/resolveBookingWorkflowPayload";

async function createKirtanSaanjhPartner(
  payload: kirtanSaanjhPartnerValidation.CreateKirtanSaanjhPartnerRequest["body"],
  userId: string | null
) {
  const existing = await kirtanSaanjhPartnerModel.findOne({ email: payload.email });
  if (existing) {
    throw new ApiError(httpStatus.CONFLICT, "You've already submitted a partner application");
  }
  return await kirtanSaanjhPartnerModel.create({ ...payload, userId });
}

async function queryKirtanSaanjhPartners(
  filter: Record<string, unknown> = {},
  options: Record<string, unknown> = {}
) {
  filter.isDeleted = { $ne: true };
  return await kirtanSaanjhPartnerModel.paginate(filter, options);
}

async function getKirtanSaanjhPartnerById(id: string) {
  return await kirtanSaanjhPartnerModel.findById(id);
}

async function updateKirtanSaanjhPartnerWorkflowById(
  id: string,
  payload: kirtanSaanjhPartnerValidation.UpdateKirtanSaanjhPartnerWorkflowByIdRequest["body"]
) {
  const doc = await getKirtanSaanjhPartnerById(id);

  if (!doc) {
    throw new ApiError(httpStatus.NOT_FOUND, "No partner found");
  }

  const resolvedPayload = await resolveBookingWorkflowPayload(
    doc.workflow,
    payload,
    async () => {},
    async () => {}
  );

  const updatedDoc = await kirtanSaanjhPartnerModel.findByIdAndUpdate(
    id,
    { $set: resolvedPayload },
    { new: true }
  );

  return updatedDoc;
}

async function deleteKirtanSaanjhPartnerById(id: string) {
  const doc = await getKirtanSaanjhPartnerById(id);

  if (!doc) {
    throw new ApiError(httpStatus.NOT_FOUND, "No partner found");
  }

  doc.isDeleted = true;
  doc.deletedAt = new Date();
  await doc.save();
  return doc;
}

export {
  createKirtanSaanjhPartner,
  queryKirtanSaanjhPartners,
  getKirtanSaanjhPartnerById,
  updateKirtanSaanjhPartnerWorkflowById,
  deleteKirtanSaanjhPartnerById,
};
