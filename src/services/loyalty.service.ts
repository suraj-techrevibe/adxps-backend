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
  const earningPoints = loyaltyPointEarnings[source];
  const userDoc = await userService.getUserById(userId);

  if (!userDoc) {
    throw new ApiError(
      httpStatus.NOT_FOUND,
      "No user associated with provided id"
    );
  }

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

export { queryLoyaltyTransactions, earnLoyaltyPoints };
