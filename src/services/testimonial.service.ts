import httpStatus from "http-status";

import { testimonialModel } from "../models";
import { ApiError } from "../utils/apiError";
import { testimonialValidation } from "../validations";

async function queryTestimonials(
  filter: Record<string, unknown> = {},
  options: Record<string, unknown> = {}
) {
  filter.isDeleted = { $ne: true };
  return await testimonialModel.paginate(filter, options);
}

async function getTestimonialById(id: string) {
  return await testimonialModel.findById(id);
}

async function createTestimonial(
  payload: testimonialValidation.CreateTestimonialRequest["body"]
) {
  return await testimonialModel.create(payload);
}

async function updateTestimonialById(
  id: string,
  payload: testimonialValidation.UpdateTestimonialRequest["body"]
) {
  return await testimonialModel.findByIdAndUpdate(id, payload, {
    new: true,
  });
}

async function changeTestimonialStatusById(
  id: string,
  payload: testimonialValidation.ChangeTestimonialStatusRequest["body"]
) {
  return await testimonialModel.findByIdAndUpdate(id, payload, {
    new: true,
  });
}

async function deleteTestimonialById(id: string) {
  const doc = await getTestimonialById(id);
  if (!doc) {
    throw new ApiError(httpStatus.NOT_FOUND, "Not found");
  }
  doc.isDeleted = true;
  doc.deletedAt = new Date();
  await doc.save();
  return doc;
}

export {
  createTestimonial,
  queryTestimonials,
  getTestimonialById,
  updateTestimonialById,
  changeTestimonialStatusById,
  deleteTestimonialById,
};
