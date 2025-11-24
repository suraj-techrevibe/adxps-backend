import { testimonialModel } from "../models";
import { testimonialValidation } from "../validations";

async function queryTestimonials(
  filter: Record<string, any> = {},
  options: Record<string, any> = {}
) {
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

export {
  createTestimonial,
  queryTestimonials,
  getTestimonialById,
  updateTestimonialById,
  changeTestimonialStatusById,
};
