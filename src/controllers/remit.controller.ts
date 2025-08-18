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
    const filters = filterObject(req.query, ["code"]);
    const options = filterObject(req.query, ["sortBy", "limit", "page"]);

    const result = await remitService.queryRemitCurrencies(
      {
        ...filters,
        code: filters.code
          ? { $regex: filters.code, $options: "i" }
          : undefined,
      },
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
