import express from "express";
import httpStatus from "http-status";

import { HydratedUser } from "../models";
import { loyaltyService } from "../services";
import { catchAsync } from "../utils/catchAsync";
import { filterObject } from "../utils/filterObject";

const getLoyaltyTransactions = catchAsync(
  async (req: express.Request, res: express.Response) => {
    const filter = filterObject(req.query, ["user", "fiscalYear"]);
    const options = filterObject(req.query, ["limit", "page"]);

    if (filter.fiscalYear) {
      const [startYearStr, endYearStr] = (filter.fiscalYear as string).split("/");
      const startYear = parseInt(startYearStr, 10);
      const endYear = parseInt(endYearStr, 10);
      if (!isNaN(startYear) && !isNaN(endYear)) {
        filter.createdAt = {
          $gte: new Date(`${startYear}-07-01T00:00:00.000Z`),
          $lte: new Date(`${endYear}-06-30T23:59:59.999Z`),
        };
      }
      delete filter.fiscalYear;
    }

    const result = await loyaltyService.queryLoyaltyTransactions(
      filter,
      options
    );

    res.status(httpStatus.OK).send(result);
  }
);

const getMyLoyaltyTransactions = catchAsync(
  async (req: express.Request, res: express.Response) => {
    const options = filterObject(req.query, ["limit", "page"]);

    const result = await loyaltyService.queryLoyaltyTransactions(
      {
        user: (req.user as HydratedUser).email,
      },
      options
    );
    res.status(httpStatus.OK).send(result);
  }
);

const deleteLoyaltyTransaction = catchAsync(
  async (req: express.Request, res: express.Response) => {
    await loyaltyService.deleteLoyaltyTransactionById(req.params.transactionId as string);
    res.status(httpStatus.NO_CONTENT).send();
  }
);

export { getLoyaltyTransactions, getMyLoyaltyTransactions, deleteLoyaltyTransaction };
