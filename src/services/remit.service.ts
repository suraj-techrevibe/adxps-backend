import httpStatus from "http-status";

import { ApiError } from "../utils/apiError";
import { remitCurrencyModel } from "../models";
import { remitValidation } from "../validations";

async function queryRemitCurrencies(
  filter: Record<string, unknown> = {},
  options: Record<string, unknown> = {}
) {
  filter.isDeleted = { $ne: true };
  return await remitCurrencyModel.paginate(filter, options);
}

async function getRemitCurrencyById(id: string) {
  return await remitCurrencyModel.findById(id);
}

async function checkTargetCurrenciesExist(currencies: string[]) {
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

async function createRemitCurrency(
  payload: remitValidation.CreateRemitCurrencyRequest["body"]
) {
  if (await remitCurrencyModel.isCurrencyCodeTaken(payload.code)) {
    throw new ApiError(httpStatus.BAD_REQUEST, "Currency code already taken");
  }

  if (await remitCurrencyModel.isCountryCodeTaken(payload.country)) {
    throw new ApiError(httpStatus.BAD_REQUEST, "Country code already taken");
  }

  if (payload.isConversionAllowed) {
    const targets = payload.conversions
      ? payload.conversions.map((conv) => conv.target)
      : [];

    await checkTargetCurrenciesExist(targets);
  }

  if (payload.isDefault) {
    await remitCurrencyModel.updateMany(
      { isDefault: true },
      { isDefault: false }
    );
  }

  return await remitCurrencyModel.create({
    ...payload,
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
    payload.country &&
    (await remitCurrencyModel.isCountryCodeTaken(
      payload.country,
      currencyInfo.id
    ))
  ) {
    throw new ApiError(httpStatus.BAD_REQUEST, "Country code already taken");
  }

  if (payload.isConversionAllowed) {
    const targets = payload.conversions
      ? payload.conversions.map((conv) => conv.target)
      : [];

    await checkTargetCurrenciesExist(targets);
  }

  if (payload.isDefault) {
    await remitCurrencyModel.updateMany(
      { isDefault: true },
      { isDefault: false }
    );
  }

  Object.assign(currencyInfo, {
    ...payload,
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
    {
      "conversions.target": currencyInfo.code,
    },
    {
      $pull: { conversions: { target: currencyInfo.code } },
    }
  );

  currencyInfo.isDeleted = true;
  currencyInfo.deletedAt = new Date();
  await currencyInfo.save();
  return currencyInfo;
}

export {
  createRemitCurrency,
  queryRemitCurrencies,
  getRemitCurrencyById,
  updateRemitCurrencyById,
  deleteRemitCurrencyById,
};
