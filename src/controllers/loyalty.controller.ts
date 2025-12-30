import express from "express";
import httpStatus from "http-status";

import { HydratedUser } from "../models";
import { loyaltyService } from "../services";
import { catchAsync } from "../utils/catchAsync";
import { filterObject } from "../utils/filterObject";

const getLoyaltyTransactions = catchAsync(
  async (req: express.Request, res: express.Response) => {
    const filter = filterObject(req.query, ["userId"]);
    const options = filterObject(req.query, ["sortBy", "limit", "page"]);

    const result = await loyaltyService.queryLoyaltyTransactions(
      filter,
      options
    );
    res.status(httpStatus.OK).send(result);
  }
);

const getMyLoyaltyTransactions = catchAsync(
  async (req: express.Request, res: express.Response) => {
    const options = filterObject(req.query, ["sortBy", "limit", "page"]);

    const result = await loyaltyService.queryLoyaltyTransactions(
      {
        userId: (req.user as HydratedUser).id,
      },
      options
    );
    res.status(httpStatus.OK).send(result);
  }
);

export { getLoyaltyTransactions, getMyLoyaltyTransactions };
