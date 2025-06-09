import httpStatus from "http-status";

import { taxFilingModel } from "../models";
import { ApiError } from "../utils/apiError";
import { CreateTaxFilingRequest } from "../validations/taxation.validation";

async function generateRefNumForTaxFiling() {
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

    const isExist = await taxFilingModel.exists({ referenceNumber: ref });
    if (!isExist) break;
  } while (true);

  return ref;
}

async function createTaxFiling(payload: CreateTaxFilingRequest["body"]) {
  const referenceNumber = await generateRefNumForTaxFiling();
  return await taxFilingModel.create({
    ...payload,
    referenceNumber,
  });
}

export { createTaxFiling };
