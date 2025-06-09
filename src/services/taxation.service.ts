import httpStatus from "http-status";

import {
  CreateTaxExpertBookingRequest,
  CreateTaxFilingRequest,
} from "../validations/taxation.validation";
import { ApiError } from "../utils/apiError";
import { taxFilingModel, taxExpertBookingModel } from "../models";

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

async function generateRefNumForTaxExpertBooking() {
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

    const isExist = await taxExpertBookingModel.exists({
      referenceNumber: ref,
    });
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

async function createTaxExpertBooking(
  payload: CreateTaxExpertBookingRequest["body"]
) {
  const referenceNumber = await generateRefNumForTaxExpertBooking();
  return await taxExpertBookingModel.create({
    ...payload,
    referenceNumber,
  });
}

export { createTaxFiling, createTaxExpertBooking };
