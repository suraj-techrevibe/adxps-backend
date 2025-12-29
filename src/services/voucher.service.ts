import mongoose from "mongoose";
import httpStatus from "http-status";
import { addMonths } from "date-fns";
import { customAlphabet } from "nanoid";

import { HydratedUser } from "../models";
import { ApiError } from "../utils/apiError";
import * as loyaltyService from "./loyalty.service";
import { voucherModel } from "../models/voucher.model";
import { loyaltyPointConfig } from "../constants/loyaltyPointConfig";
import { LoyaltyTransactionSourceEnum, VoucherStatusEnum } from "../lib/enums";

async function convertLoyaltyPointsToVoucher(
  pointsToConvert: number,
  user: HydratedUser
) {
  const mongoClientSession = await mongoose.startSession();
  mongoClientSession.startTransaction();

  try {
    const voucherAmount =
      pointsToConvert /
      loyaltyPointConfig[LoyaltyTransactionSourceEnum.VOUCHER];

    const nanoid = customAlphabet("ABCDEFGHIJKLMNOPQRSTUVWXYZ23456789", 16);
    const voucherCode = nanoid();

    await loyaltyService.redeemLoyaltyPoints(
      user,
      LoyaltyTransactionSourceEnum.VOUCHER,
      voucherCode,
      pointsToConvert,
      mongoClientSession
    );

    const voucherDoc = await voucherModel.create(
      [
        {
          code: voucherCode,
          userId: user.id,
          amount: voucherAmount,
          currency: "AUD",
          pointsUsed: pointsToConvert,
          expiresAt: addMonths(new Date(), 12),
        },
      ],
      { session: mongoClientSession }
    );
    await mongoClientSession.commitTransaction();
    return voucherDoc;
  } catch (error) {
    await mongoClientSession.abortTransaction();
    console.log(error);
    throw new ApiError(
      httpStatus.FORBIDDEN,
      "Failed to convert points to voucher"
    );
  } finally {
    mongoClientSession.endSession();
  }
}

async function queryVouchers(
  filter: Record<string, any> = {},
  options: Record<string, any> = {}
) {
  const users = await voucherModel.paginate(filter, options);
  return users;
}

async function getVoucherById(id: string) {
  return await voucherModel.findById(id);
}

async function getVoucherByCode(code: string) {
  return await voucherModel.findOne({ code });
}

async function changeVoucherStatusById(id: string, status: VoucherStatusEnum) {
  const payload: Record<string, any> = {
    status,
  };

  return await voucherModel.findByIdAndUpdate(id, payload, {
    new: true,
  });
}

export {
  convertLoyaltyPointsToVoucher,
  queryVouchers,
  getVoucherById,
  getVoucherByCode,
  changeVoucherStatusById,
};
