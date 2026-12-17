import mongoose from "mongoose";
import { addDays } from "date-fns";
import httpStatus from "http-status";
import { customAlphabet } from "nanoid";

import { HydratedUser } from "../models";
import { ApiError } from "../utils/apiError";
import { logger } from "../utils/logger";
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
          expiresAt: addDays(new Date(), 90),
        },
      ],
      { session: mongoClientSession }
    );
    await mongoClientSession.commitTransaction();
    return voucherDoc;
  } catch (error) {
    await mongoClientSession.abortTransaction();
    logger.error("Voucher points conversion failed: %s", error);
    throw new ApiError(
      httpStatus.FORBIDDEN,
      "Failed to convert points to voucher"
    );
  } finally {
    mongoClientSession.endSession();
  }
}

async function queryVouchers(
  filter: Record<string, unknown> = {},
  options: Record<string, unknown> = {}
) {
  const page = Number(options.page ?? 1);
  const limit = Number(options.limit ?? 10);
  const skip = (page - 1) * limit;

  const pipeline: mongoose.PipelineStage[] = [
    { $match: { isDeleted: { $ne: true } } },
    {
      $lookup: {
        from: "users",
        let: { userId: "$userId" },
        pipeline: [
          { $match: { $expr: { $eq: ["$_id", "$$userId"] } } },
          { $project: { _id: 1, email: 1, name: 1 } },
        ],
        as: "user",
      },
    },
    { $unwind: "$user" },
  ];

  if (filter.user) {
    pipeline.push({
      $match: { "user.email": { $regex: filter.user, $options: "i" } },
    });
  }

  if (filter.code) {
    pipeline.push({
      $match: { code: { $regex: filter.code, $options: "i" } },
    });
  }

  if (filter.status) {
    pipeline.push({
      $match: { status: filter.status },
    });
  }

  pipeline.push(
    {
      $addFields: {
        id: "$_id",
        user: {
          id: "$user._id",
          email: "$user.email",
          name: "$user.name",
        },
      },
    },
    {
      $project: {
        userId: 0,
        _id: 0,
        __v: 0,
        user: {
          _id: 0,
        },
      },
    },
    {
      $facet: {
        data: [
          { $sort: { createdAt: -1 } },
          { $skip: skip },
          { $limit: limit },
        ],
        totalDocs: [{ $count: "count" }],
      },
    },
    {
      $addFields: {
        totalDocs: { $ifNull: [{ $arrayElemAt: ["$totalDocs.count", 0] }, 0] },
        page: options.page,
        limit: options.limit,
        totalPages: {
          $ceil: {
            $divide: [
              { $ifNull: [{ $arrayElemAt: ["$totalDocs.count", 0] }, 0] },
              options.limit,
            ],
          },
        },
      },
    }
  );

  const [result] = await voucherModel.aggregate(pipeline);

  return {
    results: result?.data ?? [],
    page: options.page,
    limit: options.limit,
    totalResults: result?.totalDocs ?? 0,
    totalPages: result?.totalPages ?? 0,
  };
}

async function getVoucherById(id: string) {
  return await voucherModel.findById(id);
}

async function getVoucherByCode(code: string) {
  return await voucherModel.findOne({ code });
}

async function changeVoucherStatusById(id: string, status: VoucherStatusEnum) {
  const payload: Record<string, unknown> = {
    status,
  };

  return await voucherModel.findByIdAndUpdate(id, payload, {
    new: true,
  });
}

async function deleteVoucherById(id: string) {
  const doc = await getVoucherById(id);
  if (!doc) {
    throw new ApiError(httpStatus.NOT_FOUND, "Not found");
  }
  doc.isDeleted = true;
  doc.deletedAt = new Date();
  await doc.save();
  return doc;
}

export {
  convertLoyaltyPointsToVoucher,
  queryVouchers,
  getVoucherById,
  getVoucherByCode,
  changeVoucherStatusById,
  deleteVoucherById,
};
