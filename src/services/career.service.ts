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
  filter: Record<string, unknown> = {},
  options: Record<string, unknown> = {}
) {
  filter.isDeleted = { $ne: true };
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

async function deleteCareerById(id: string) {
  const doc = await getCareerById(id);
  if (!doc) {
    throw new ApiError(httpStatus.NOT_FOUND, "Not found");
  }
  doc.isDeleted = true;
  doc.deletedAt = new Date();
  await doc.save();
  return doc;
}

export {
  createCareer,
  queryCareers,
  getCareerById,
  getCareerBySlug,
  updateCareerById,
  changeCareerStatusById,
  deleteCareerById,
};
