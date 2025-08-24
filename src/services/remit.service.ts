import httpStatus from "http-status";

import { ApiError } from "../utils/apiError";
import { remitCurrencyModel } from "../models";
import { remitValidation } from "../validations";

async function queryRemitCurrencies(
  filter: Record<string, any> = {},
  options: Record<string, any> = {}
) {
  return await remitCurrencyModel.paginate(filter, options);
}

async function getRemitCurrencyById(id: string) {
  return await remitCurrencyModel.findById(id);
}

async function checkAllowedTargetCurrenciesExist(currencies: string[]) {
  if (!currencies || currencies.length === 0) return;

  const count = await remitCurrencyModel.countDocuments({
    code: { $in: currencies },
  });

  if (count !== currencies.length) {
    throw new ApiError(
      httpStatus.BAD_REQUEST,
      "One or more target currencies are invalid"
    );
  }
}

async function checkIfConversionFeesValid(fees: Record<string, number>) {
  const feeKeys = Object.keys(fees);
  const currencies = feeKeys.filter((k) => k !== "default");

  if (currencies.length === 0) return;

  const count = await remitCurrencyModel.countDocuments({
    code: { $in: currencies },
  });

  if (count !== currencies.length) {
    throw new ApiError(
      httpStatus.BAD_REQUEST,
      "One or more target currencies are invalid"
    );
  }
}

async function createRemitCurrency(
  payload: remitValidation.CreateRemitCurrencyRequest["body"]
) {
  if (await remitCurrencyModel.isCurrencyCodeTaken(payload.code)) {
    throw new ApiError(httpStatus.BAD_REQUEST, "Currency code already taken");
  }

  if (await remitCurrencyModel.isCountryCodeTaken(payload.countryCode)) {
    throw new ApiError(httpStatus.BAD_REQUEST, "Country code already taken");
  }

  if (payload.isConversionRestricted) {
    await checkAllowedTargetCurrenciesExist(
      payload.allowedTargetCurrencies ?? []
    );
  }

  if (payload.conversionFees) {
    await checkIfConversionFeesValid(payload.conversionFees ?? {});
  }

  if (payload.isBaseCurrency) {
    await remitCurrencyModel.updateMany(
      { isBaseCurrency: true },
      { isBaseCurrency: false }
    );
  }

  return await remitCurrencyModel.create({
    ...payload,
    rate: payload.isBaseCurrency ? 1 : payload.rate,
    allowedTargetCurrencies: payload.isConversionRestricted
      ? payload.allowedTargetCurrencies
      : [],
  });
}

async function updateRemitCurrencyById(
  id: string,
  payload: remitValidation.UpdateRemitCurrencyRequest["body"]
) {
  const currencyInfo = await getRemitCurrencyById(id);

  if (!currencyInfo) {
    throw new ApiError(httpStatus.NOT_FOUND, "No currency found");
  }

  if (
    payload.code &&
    (await remitCurrencyModel.isCurrencyCodeTaken(
      payload.code,
      currencyInfo.id
    ))
  ) {
    throw new ApiError(httpStatus.BAD_REQUEST, "Currency code already taken");
  }

  if (
    payload.countryCode &&
    (await remitCurrencyModel.isCountryCodeTaken(
      payload.countryCode,
      currencyInfo.id
    ))
  ) {
    throw new ApiError(httpStatus.BAD_REQUEST, "Country code already taken");
  }

  if (payload.isConversionRestricted) {
    await checkAllowedTargetCurrenciesExist(
      payload.allowedTargetCurrencies ?? []
    );
  }

  if (payload.conversionFees) {
    await checkIfConversionFeesValid(payload.conversionFees ?? {});
  }

  if (payload.isBaseCurrency) {
    await remitCurrencyModel.updateMany(
      { isBaseCurrency: true },
      { isBaseCurrency: false }
    );
  }

  Object.assign(currencyInfo, {
    ...payload,
    rate: payload.isBaseCurrency ? 1 : payload.rate,
    allowedTargetCurrencies: payload.isConversionRestricted
      ? payload.allowedTargetCurrencies
      : [],
  });
  await currencyInfo.save();
  return currencyInfo;
}

async function deleteRemitCurrencyById(id: string) {
  const currencyInfo = await getRemitCurrencyById(id);

  if (!currencyInfo) {
    throw new ApiError(httpStatus.NOT_FOUND, "No currency found");
  }

  await remitCurrencyModel.updateMany(
    { allowedTargetCurrencies: currencyInfo.code },
    { $pull: { allowedTargetCurrencies: currencyInfo.code } }
  );

  await remitCurrencyModel.updateMany(
    { [`conversionFees.${currencyInfo.code}`]: { $exists: true } },
    { $unset: { [`conversionFees.${currencyInfo.code}`]: "" } }
  );
  await currencyInfo.deleteOne();
  return currencyInfo;
}

export {
  createRemitCurrency,
  queryRemitCurrencies,
  getRemitCurrencyById,
  updateRemitCurrencyById,
  deleteRemitCurrencyById,
};
