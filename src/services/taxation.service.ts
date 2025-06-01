import httpStatus from "http-status";

import { taxationModel } from "../models";
import { ApiError } from "../utils/apiError";
import { CreateTaxationRequest } from "../validations/taxation.validation";

async function generateReferenceNumber() {
  let ref: string = "";
  let attempts: number = 0;

  do {
    if (attempts > 100) {
      throw new ApiError(
        httpStatus.INTERNAL_SERVER_ERROR,
        "Failed to generate reference number"
      );
    }
    ref = Math.floor(100000 + Math.random() * 900000).toString();
    attempts = attempts + 1;

    const isExist = await taxationModel.exists({ referenceNumber: ref });
    if (!isExist) break;
  } while (true);

  return ref;
}

async function createTaxation(payload: CreateTaxationRequest["body"]) {
  const referenceNumber = await generateReferenceNumber();
  return await taxationModel.create({
    ...payload,
    referenceNumber,
  });
}

export { createTaxation };
