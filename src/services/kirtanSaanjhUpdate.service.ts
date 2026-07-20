import httpStatus from "http-status";
import { ApiError } from "../utils/apiError";
import { kirtanSaanjhUpdateModel } from "../models";

async function createUpdate(payload: Record<string, any>) {
  return await kirtanSaanjhUpdateModel.create(payload);
}

async function queryUpdates(
  filter: Record<string, any> = {},
  options: Record<string, any> = {}
) {
  return await kirtanSaanjhUpdateModel.paginate(filter, options);
}

async function getUpdateById(id: string) {
  return await kirtanSaanjhUpdateModel.findById(id);
}

async function updateUpdateById(id: string, payload: Record<string, any>) {
  const update = await kirtanSaanjhUpdateModel.findByIdAndUpdate(id, payload, {
    new: true,
    runValidators: true,
  });
  if (!update) {
    throw new ApiError(httpStatus.NOT_FOUND, "Update not found");
  }
  return update;
}

async function deleteUpdateById(id: string) {
  const update = await kirtanSaanjhUpdateModel.findByIdAndDelete(id);
  if (!update) {
    throw new ApiError(httpStatus.NOT_FOUND, "Update not found");
  }
  return update;
}

export {
  createUpdate,
  queryUpdates,
  getUpdateById,
  updateUpdateById,
  deleteUpdateById,
};
