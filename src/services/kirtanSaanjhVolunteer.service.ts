import mongoose from "mongoose";
import httpStatus from "http-status";

import { ApiError } from "../utils/apiError";
import { kirtanSaanjhVolunteerModel } from "../models";
import { kirtanSaanjhVolunteerValidation } from "../validations";
import { resolveBookingWorkflowPayload } from "../helpers/resolveBookingWorkflowPayload";

async function createKirtanSaanjhVolunteer(
  payload: kirtanSaanjhVolunteerValidation.CreateKirtanSaanjhVolunteerRequest["body"],
  userId: string | null
) {
  const existing = await kirtanSaanjhVolunteerModel.findOne({ email: payload.email });
  if (existing) {
    throw new ApiError(httpStatus.CONFLICT, "You've already registered as a volunteer");
  }
  return await kirtanSaanjhVolunteerModel.create({ ...payload, userId });
}

async function queryKirtanSaanjhVolunteers(
  filter: Record<string, unknown> = {},
  options: Record<string, unknown> = {}
) {
  filter.isDeleted = { $ne: true };
  return await kirtanSaanjhVolunteerModel.paginate(filter, options);
}

async function getKirtanSaanjhVolunteerById(id: string) {
  return await kirtanSaanjhVolunteerModel.findById(id);
}

async function updateKirtanSaanjhVolunteerWorkflowById(
  id: string,
  payload: kirtanSaanjhVolunteerValidation.UpdateKirtanSaanjhVolunteerWorkflowByIdRequest["body"]
) {
  const doc = await getKirtanSaanjhVolunteerById(id);

  if (!doc) {
    throw new ApiError(httpStatus.NOT_FOUND, "No volunteer found");
  }

  const resolvedPayload = await resolveBookingWorkflowPayload(
    doc.workflow,
    payload,
    async () => {},
    async () => {}
  );

  const updatedDoc = await kirtanSaanjhVolunteerModel.findByIdAndUpdate(
    id,
    { $set: resolvedPayload },
    { new: true }
  );

  return updatedDoc;
}

async function deleteKirtanSaanjhVolunteerById(id: string) {
  const doc = await getKirtanSaanjhVolunteerById(id);

  if (!doc) {
    throw new ApiError(httpStatus.NOT_FOUND, "No volunteer found");
  }

  doc.isDeleted = true;
  doc.deletedAt = new Date();
  await doc.save();
  return doc;
}

export {
  createKirtanSaanjhVolunteer,
  queryKirtanSaanjhVolunteers,
  getKirtanSaanjhVolunteerById,
  updateKirtanSaanjhVolunteerWorkflowById,
  deleteKirtanSaanjhVolunteerById,
};
