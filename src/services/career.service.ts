import httpStatus from "http-status";

import { careerModel } from "../models";
import { ApiError } from "../utils/apiError";
import { careerValidation } from "../validations";
import { CareerStatusEnum } from "../lib/enums";

async function createCareer(
  payload: careerValidation.CreateCareerRequest["body"]
) {
  return await careerModel.create(payload);
}

async function queryCareers(
  filter: Record<string, any> = {},
  options: Record<string, any> = {}
) {
  return await careerModel.paginate(filter, options);
}

async function getCareerById(id: string) {
  return await careerModel.findById(id);
}

async function getCareerBySlug(slug: string) {
  return await careerModel.findOne({ slug });
}

async function updateCareerById(
  id: string,
  payload: careerValidation.UpdateCareerByIdRequest["body"]
) {
  const careerDoc = await getCareerById(id);

  if (!careerDoc) {
    throw new ApiError(httpStatus.NOT_FOUND, "Career not found");
  }

  Object.assign(careerDoc, payload);
  await careerDoc.save();
  return careerDoc;
}

async function changeCareerStatusById(
  id: string,
  payload: careerValidation.ChangeCareerStatusByIdRequest["body"]
) {
  return await careerModel.findByIdAndUpdate(id, payload, {
    new: true,
  });
}

export {
  createCareer,
  queryCareers,
  getCareerById,
  getCareerBySlug,
  updateCareerById,
  changeCareerStatusById,
};
