import mongoose from "mongoose";
import httpStatus from "http-status";
import { addMonths } from "date-fns";

import {
  LoyaltyTransactionSourceEnum,
  LoyaltyTransactionTypeEnum,
} from "../lib/enums";
import { logger } from "../utils/logger";
import { ApiError } from "../utils/apiError";
import * as userService from "./user.service";
import { loyaltyPointConfig } from "../constants/loyaltyPointConfig";
import { HydratedUser, loyaltyTransactionModel, userModel } from "../models";

async function queryLoyaltyTransactions(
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
        page: page,
        limit: limit,
        totalPages: {
          $ceil: {
            $divide: [
              { $ifNull: [{ $arrayElemAt: ["$totalDocs.count", 0] }, 0] },
              limit,
            ],
          },
        },
      },
    }
  );

  const [result] = await loyaltyTransactionModel.aggregate(pipeline);

  return {
    results: result?.data ?? [],
    page,
    limit,
    totalResults: result?.totalDocs ?? 0,
    totalPages: result?.totalPages ?? 0,
  };
}

async function createLoyaltyTransactions(
  userId: string,
  transactionType: LoyaltyTransactionTypeEnum,
  source: LoyaltyTransactionSourceEnum,
  referenceId: string
) {
  return await loyaltyTransactionModel.create([
    {
      userId,
      transactionType,
      source,
      referenceId,
      points: loyaltyPointConfig[source],
      expiresAt: addMonths(new Date(), 12),
    },
  ]);
}

async function earnLoyaltyPoints(
  userId: string,
  source: LoyaltyTransactionSourceEnum,
  referenceId: string,
  mongoClientSession?: mongoose.mongo.ClientSession
) {
  const userDoc = await userService.getUserById(userId);

  if (!userDoc) {
    throw new ApiError(
      httpStatus.NOT_FOUND,
      "No user associated with provided id"
    );
  }

  const alreadyCreated = await loyaltyTransactionModel.findOne({
    userId,
    source,
    referenceId,
    transactionType: LoyaltyTransactionTypeEnum.EARN,
  });

  if (alreadyCreated) {
    logger.error("Transaction already created");
    return;
  }

  const earningPoints = loyaltyPointConfig[source];

  const createOptions = mongoClientSession ? { session: mongoClientSession } : undefined;
  const updateOptions = mongoClientSession ? { session: mongoClientSession } : undefined;

  await loyaltyTransactionModel.create(
    [
      {
        userId,
        transactionType: LoyaltyTransactionTypeEnum.EARN,
        source,
        referenceId,
        points: earningPoints,
        expiresAt: addMonths(new Date(), 12),
      },
    ],
    createOptions
  );

  await userModel.findByIdAndUpdate(
    userId,
    {
      $inc: {
        "loyaltyPoints.available": earningPoints,
        "loyaltyPoints.total": earningPoints,
      },
    },
    updateOptions
  );
}

async function cancelLoyaltyPoints(
  userId: string,
  source: LoyaltyTransactionSourceEnum,
  referenceId: string,
  mongoClientSession: mongoose.mongo.ClientSession
) {
  const userDoc = await userService.getUserById(userId);

  if (!userDoc) {
    logger.error("No user associated with provided id");
    return;
  }

  const originalTransaction = await loyaltyTransactionModel.findOne({
    userId,
    transactionType: LoyaltyTransactionTypeEnum.EARN,
    source,
    referenceId,
  });

  if (!originalTransaction) {
    logger.error("No loyalty transaction found to cancel");
    return;
  }

  const alreadyDeduced = await loyaltyTransactionModel.findOne({
    userId,
    source,
    referenceId,
    transactionType: {
      $in: [
        LoyaltyTransactionTypeEnum.CANCEL,
        LoyaltyTransactionTypeEnum.REFUND,
      ],
    },
  });

  if (alreadyDeduced) {
    logger.error(
      `Loyalty points already deduced via ${alreadyDeduced.transactionType}`
    );
    return;
  }

  const pointsToCancel = originalTransaction.points;

  await loyaltyTransactionModel.create(
    [
      {
        userId,
        transactionType: LoyaltyTransactionTypeEnum.CANCEL,
        source,
        referenceId,
        points: -pointsToCancel,
        expiresAt: new Date(),
      },
    ],
    {
      session: mongoClientSession,
    }
  );

  await userModel.findByIdAndUpdate(
    userId,
    {
      $inc: {
        "loyaltyPoints.available": -pointsToCancel,
        "loyaltyPoints.total": -pointsToCancel,
      },
    },
    {
      session: mongoClientSession,
    }
  );
}

async function refundLoyaltyPoints(
  userId: string,
  source: LoyaltyTransactionSourceEnum,
  referenceId: string,
  mongoClientSession: mongoose.mongo.ClientSession
) {
  const userDoc = await userService.getUserById(userId);

  if (!userDoc) {
    throw new ApiError(
      httpStatus.NOT_FOUND,
      "No user associated with provided id"
    );
  }

  const originalTransaction = await loyaltyTransactionModel.findOne({
    userId,
    transactionType: LoyaltyTransactionTypeEnum.EARN,
    source,
    referenceId,
  });

  if (!originalTransaction) {
    logger.error("No loyalty transaction found to refund");
    return;
  }

  const alreadyDeduced = await loyaltyTransactionModel.findOne({
    userId,
    source,
    referenceId,
    transactionType: {
      $in: [
        LoyaltyTransactionTypeEnum.CANCEL,
        LoyaltyTransactionTypeEnum.REFUND,
      ],
    },
  });

  if (alreadyDeduced) {
    logger.error(
      `Loyalty points already deduced via ${alreadyDeduced.transactionType}`
    );
    return;
  }

  const pointsToRefund = originalTransaction.points;

  await loyaltyTransactionModel.create(
    [
      {
        userId,
        transactionType: LoyaltyTransactionTypeEnum.REFUND,
        source,
        referenceId,
        points: -pointsToRefund,
        expiresAt: new Date(),
      },
    ],
    {
      session: mongoClientSession,
    }
  );

  await userModel.findByIdAndUpdate(
    userId,
    {
      $inc: {
        "loyaltyPoints.available": -pointsToRefund,
        "loyaltyPoints.total": -pointsToRefund,
      },
    },
    {
      session: mongoClientSession,
    }
  );
}

async function redeemLoyaltyPoints(
  userDoc: HydratedUser,
  source: LoyaltyTransactionSourceEnum,
  referenceId: string,
  pointsToRedeem: number,
  mongoClientSession: mongoose.mongo.ClientSession
) {
  if (userDoc.loyaltyPoints.available < pointsToRedeem) {
    throw new ApiError(httpStatus.BAD_REQUEST, "Insufficient points");
  }

  await loyaltyTransactionModel.create(
    [
      {
        userId: userDoc.id,
        transactionType: LoyaltyTransactionTypeEnum.REDEEM,
        source,
        referenceId,
        points: -pointsToRedeem,
        expiresAt: new Date(),
      },
    ],
    {
      session: mongoClientSession,
    }
  );

  await userModel.findByIdAndUpdate(
    userDoc.id,
    {
      $inc: {
        "loyaltyPoints.available": -pointsToRedeem,
      },
    },
    {
      session: mongoClientSession,
    }
  );
}

async function deleteLoyaltyTransactionById(id: string) {
  const doc = await loyaltyTransactionModel.findById(id);
  if (!doc) {
    throw new ApiError(httpStatus.NOT_FOUND, "Not found");
  }
  doc.isDeleted = true;
  doc.deletedAt = new Date();
  await doc.save();
  return doc;
}

export {
  queryLoyaltyTransactions,
  createLoyaltyTransactions,
  earnLoyaltyPoints,
  cancelLoyaltyPoints,
  refundLoyaltyPoints,
  redeemLoyaltyPoints,
  deleteLoyaltyTransactionById,
};
