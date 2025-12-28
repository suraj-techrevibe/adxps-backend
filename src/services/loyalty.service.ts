import mongoose from "mongoose";
import httpStatus from "http-status";
import { addMonths } from "date-fns";

import {
  LoyaltyTransactionSourceEnum,
  LoyaltyTransactionTypeEnum,
} from "../lib/enums";
import { ApiError } from "../utils/apiError";
import * as userService from "./user.service";
import { loyaltyTransactionModel, userModel } from "../models";
import { loyaltyPointEarnings } from "../constants/loyaltyPointEarnings";

async function queryLoyaltyTransactions(
  filter: Record<string, any> = {},
  options: Record<string, any> = {}
) {
  const transactions = await loyaltyTransactionModel.paginate(filter, options);
  return transactions;
}

async function earnLoyaltyPoints(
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

  const alreadyCreated = await loyaltyTransactionModel.findOne({
    userId,
    source,
    referenceId,
    transactionType: LoyaltyTransactionTypeEnum.EARN,
  });

  if (alreadyCreated) {
    throw new ApiError(httpStatus.BAD_REQUEST, "Transaction already created");
  }

  const earningPoints = loyaltyPointEarnings[source];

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
    {
      session: mongoClientSession,
    }
  );

  await userModel.findByIdAndUpdate(
    userId,
    {
      $inc: {
        "loyaltyPoints.available": earningPoints,
        "loyaltyPoints.total": earningPoints,
      },
    },
    {
      session: mongoClientSession,
    }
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
    throw new ApiError(
      httpStatus.NOT_FOUND,
      "No loyalty transaction found to cancel"
    );
  }

  const alreadyCanceled = await loyaltyTransactionModel.findOne({
    userId,
    source,
    referenceId,
    transactionType: LoyaltyTransactionTypeEnum.CANCEL,
  });

  if (alreadyCanceled) {
    throw new ApiError(httpStatus.BAD_REQUEST, "Transaction already canceled");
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

export { queryLoyaltyTransactions, earnLoyaltyPoints, cancelLoyaltyPoints };
