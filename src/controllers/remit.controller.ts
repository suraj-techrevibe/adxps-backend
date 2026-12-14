import express from "express";
import httpStatus from "http-status";

import { remitService } from "../services";
import { catchAsync } from "../utils/catchAsync";
import { filterObject } from "../utils/filterObject";
import { ApiError } from "../utils/apiError";

const createRemitCurrency = catchAsync(
  async (req: express.Request, res: express.Response) => {
    const doc = await remitService.createRemitCurrency(req.body);
    res.status(httpStatus.CREATED).send(doc);
  }
);

const getRemitCurrencies = catchAsync(
  async (req: express.Request, res: express.Response) => {
    const filters = filterObject(req.query, ["code", "excludeCode"]);
    const options = filterObject(req.query, ["sortBy", "limit", "page"]);

    const codeFilter: Record<string, unknown> = {};

    if (filters.code) {
      codeFilter.$regex = filters.code;
      codeFilter.$options = "i";
    }

    if (filters.excludeCode) {
      codeFilter.$ne = filters.excludeCode;
    }

    const actualFilters = Object.keys(codeFilter).length
      ? { code: codeFilter }
      : {};

    const result = await remitService.queryRemitCurrencies(
      actualFilters,
      options
    );
    res.status(httpStatus.OK).send(result);
  }
);

const getRemitCurrency = catchAsync(
  async (req: express.Request, res: express.Response) => {
    const currencyInfo = await remitService.getRemitCurrencyById(
      req.params.currencyId as string
    );

    if (!currencyInfo) {
      throw new ApiError(httpStatus.NOT_FOUND, "No currency found");
    }

    res.status(httpStatus.OK).send(currencyInfo);
  }
);

const getPublicRemitCurrencies = catchAsync(
  async (req: express.Request, res: express.Response) => {
    const options = filterObject(req.query, ["sortBy", "limit", "page"]);

    const result = await remitService.queryRemitCurrencies({}, options);
    res.status(httpStatus.OK).send(result);
  }
);

const getPublicRemitCurrency = catchAsync(
  async (req: express.Request, res: express.Response) => {
    const currencyInfo = await remitService.getRemitCurrencyById(
      req.params.currencyId as string
    );

    if (!currencyInfo) {
      throw new ApiError(httpStatus.NOT_FOUND, "No currency found");
    }

    if (!currencyInfo.isConversionAllowed) {
      throw new ApiError(
        httpStatus.FORBIDDEN,
        "Conversion for this currency is forbidden"
      );
    }

    res.status(httpStatus.OK).send(currencyInfo);
  }
);

const updateRemitCurrency = catchAsync(
  async (req: express.Request, res: express.Response) => {
    const currencyInfo = await remitService.updateRemitCurrencyById(
      req.params.currencyId as string,
      req.body
    );
    res.status(httpStatus.OK).send(currencyInfo);
  }
);

const deleteRemitCurrency = catchAsync(
  async (req: express.Request, res: express.Response) => {
    const currencyInfo = await remitService.deleteRemitCurrencyById(
      req.params.currencyId as string
    );
    res.status(httpStatus.OK).send(currencyInfo);
  }
);

export {
  createRemitCurrency,
  getRemitCurrencies,
  getRemitCurrency,
  getPublicRemitCurrencies,
  getPublicRemitCurrency,
  updateRemitCurrency,
  deleteRemitCurrency,
};
