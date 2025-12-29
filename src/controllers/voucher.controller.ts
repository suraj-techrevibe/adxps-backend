import express from "express";
import httpStatus from "http-status";

import { HydratedUser } from "../models";
import { voucherService } from "../services";
import { ApiError } from "../utils/apiError";
import { catchAsync } from "../utils/catchAsync";
import { filterObject } from "../utils/filterObject";

const convertLoyaltyPointsToVoucher = catchAsync(
  async (req: express.Request, res: express.Response) => {
    const voucherDoc = await voucherService.convertLoyaltyPointsToVoucher(
      req.body.points,
      req.user as HydratedUser
    );

    res.status(httpStatus.OK).send(voucherDoc);
  }
);

const getVouchers = catchAsync(
  async (req: express.Request, res: express.Response) => {
    const filter = filterObject(req.query, ["userId", "code", "status"]);
    const options = filterObject(req.query, ["sortBy", "limit", "page"]);

    const result = await voucherService.queryVouchers(filter, options);
    res.status(httpStatus.OK).send(result);
  }
);

const getVoucherById = catchAsync(
  async (req: express.Request, res: express.Response) => {
    const voucherDoc = await voucherService.getVoucherById(
      req.params.voucherId
    );

    if (!voucherDoc) {
      throw new ApiError(httpStatus.NOT_FOUND, "No voucher found");
    }

    res.status(httpStatus.OK).send(voucherDoc);
  }
);

const changeVoucherStatusById = catchAsync(
  async (req: express.Request, res: express.Response) => {
    const voucherDoc = await voucherService.changeVoucherStatusById(
      req.params.voucherId,
      req.body.status
    );

    if (!voucherDoc) {
      throw new ApiError(httpStatus.NOT_FOUND, "No voucher found");
    }

    res.status(httpStatus.OK).send(voucherDoc);
  }
);

const getMyVouchers = catchAsync(
  async (req: express.Request, res: express.Response) => {
    const filter = filterObject(req.query, ["status"]);
    const options = filterObject(req.query, ["sortBy", "limit", "page"]);

    filter.userId = (req.user as HydratedUser).id;

    const result = await voucherService.queryVouchers(filter, options);
    res.status(httpStatus.OK).send(result);
  }
);

export {
  convertLoyaltyPointsToVoucher,
  getVouchers,
  getVoucherById,
  changeVoucherStatusById,
  getMyVouchers,
};
