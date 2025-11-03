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

    const codeFilter: any = {};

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
      req.params.currencyId
    );

    if (!currencyInfo) {
      throw new ApiError(httpStatus.NOT_FOUND, "No currency found");
    }

    res.status(httpStatus.OK).send(currencyInfo);
  }
);

const updateRemitCurrency = catchAsync(
  async (req: express.Request, res: express.Response) => {
    const currencyInfo = await remitService.updateRemitCurrencyById(
      req.params.currencyId,
      req.body
    );
    res.status(httpStatus.OK).send(currencyInfo);
  }
);

const deleteRemitCurrency = catchAsync(
  async (req: express.Request, res: express.Response) => {
    const currencyInfo = await remitService.deleteRemitCurrencyById(
      req.params.currencyId
    );
    res.status(httpStatus.OK).send(currencyInfo);
  }
);

export {
  createRemitCurrency,
  getRemitCurrencies,
  getRemitCurrency,
  updateRemitCurrency,
  deleteRemitCurrency,
};
