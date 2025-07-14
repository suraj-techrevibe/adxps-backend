import httpStatus from "http-status";

import { ApiError } from "../utils/apiError";
import { taxationValidation } from "../validations";
import { taxFilingModel, taxExpertBookingModel } from "../models";

async function getTaxFilingRef(): Promise<string> {
  const MAX_ATTEMPTS = 100;

  for (let attempts = 0; attempts < MAX_ATTEMPTS; attempts++) {
    const ref = Math.floor(100000 + Math.random() * 900000).toString();

    const exists = await taxFilingModel.exists({
      referenceNumber: ref,
    });
    if (!exists) {
      return ref;
    }
  }

  throw new ApiError(
    httpStatus.INTERNAL_SERVER_ERROR,
    "Failed to generate unique reference number"
  );
}

async function getTaxExpertBookingRef(): Promise<string> {
  const MAX_ATTEMPTS = 100;

  for (let attempts = 0; attempts < MAX_ATTEMPTS; attempts++) {
    const ref = Math.floor(100000 + Math.random() * 900000).toString();

    const exists = await taxExpertBookingModel.exists({
      referenceNumber: ref,
    });
    if (!exists) {
      return ref;
    }
  }

  throw new ApiError(
    httpStatus.INTERNAL_SERVER_ERROR,
    "Failed to generate unique reference number"
  );
}

async function createTaxFiling(
  payload: taxationValidation.CreateTaxFilingRequest["body"]
) {
  const referenceNumber = await getTaxFilingRef();
  return await taxFilingModel.create({
    ...payload,
    referenceNumber,
  });
}

async function createTaxExpertBooking(
  payload: taxationValidation.CreateTaxExpertBookingRequest["body"]
) {
  const referenceNumber = await getTaxExpertBookingRef();
  return await taxExpertBookingModel.create({
    ...payload,
    referenceNumber,
  });
}

export { createTaxFiling, createTaxExpertBooking };
