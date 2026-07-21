import httpStatus from "http-status";

import { ApiError } from "../utils/apiError";
import { kirtanSaanjhUpdateModel } from "../models";

async function createUpdate(
  payload: Record<string, any>
) {
  return await kirtanSaanjhUpdateModel.create(payload);
}

async function queryUpdates(
  filter: Record<string, any> = {},
  options: Record<string, any> = {}
) {
  filter.isDeleted = { $ne: true };
  if (filter.status) {
    filter.status = filter.status;
  }
  return await kirtanSaanjhUpdateModel.paginate(filter, options);
}

async function getUpdateById(id: string) {
  return await kirtanSaanjhUpdateModel.findById(id);
}

async function updateUpdateById(
  id: string,
  payload: Record<string, any>
) {
  const doc = await getUpdateById(id);

  if (!doc) {
    throw new ApiError(httpStatus.NOT_FOUND, "No update found");
  }

  Object.assign(doc, payload);
  await doc.save();
  return doc;
}

async function deleteUpdateById(id: string) {
  const doc = await getUpdateById(id);

  if (!doc) {
    throw new ApiError(httpStatus.NOT_FOUND, "No update found");
  }

  doc.isDeleted = true;
  doc.deletedAt = new Date();
  await doc.save();
  return doc;
}

export {
  createUpdate,
  queryUpdates,
  getUpdateById,
  updateUpdateById,
  deleteUpdateById,
};
