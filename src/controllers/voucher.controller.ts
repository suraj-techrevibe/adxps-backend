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
    const filter = filterObject(req.query, ["code", "status", "fiscalYear"]);
    const options = filterObject(req.query, ["limit", "page"]);

    if (filter.fiscalYear) {
      const fiscalYearsList = Array.isArray(filter.fiscalYear)
        ? filter.fiscalYear
        : [filter.fiscalYear];

      const dateRanges = fiscalYearsList
        .map((fy: string) => {
          const [startYearStr, endYearStr] = fy.split("/");
          const startYear = parseInt(startYearStr, 10);
          const endYear = parseInt(endYearStr, 10);
          if (!isNaN(startYear) && !isNaN(endYear)) {
            return {
              $gte: new Date(`${startYear}-07-01T00:00:00.000Z`),
              $lte: new Date(`${endYear}-06-30T23:59:59.999Z`),
            };
          }
          return null;
        })
        .filter(Boolean);

      if (dateRanges.length === 1) {
        filter.createdAt = dateRanges[0];
      } else if (dateRanges.length > 1) {
        filter.$or = dateRanges.map((d) => ({ createdAt: d }));
      }
      delete filter.fiscalYear;
    }

    const result = await voucherService.queryVouchers(filter, options);
    res.status(httpStatus.OK).send(result);
  }
);

const getVoucherById = catchAsync(
  async (req: express.Request, res: express.Response) => {
    const voucherDoc = await voucherService.getVoucherById(
      req.params.voucherId as string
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
      req.params.voucherId as string,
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
    const options = filterObject(req.query, ["limit", "page"]);

    filter.user = (req.user as HydratedUser).email;

    const result = await voucherService.queryVouchers(filter, options);
    res.status(httpStatus.OK).send(result);
  }
);

const deleteVoucher = catchAsync(
  async (req: express.Request, res: express.Response) => {
    await voucherService.deleteVoucherById(req.params.voucherId as string);
    res.status(httpStatus.NO_CONTENT).send();
  }
);

export {
  convertLoyaltyPointsToVoucher,
  getVouchers,
  getVoucherById,
  changeVoucherStatusById,
  getMyVouchers,
  deleteVoucher,
};
