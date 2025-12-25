import mongoose, { HydratedDocument } from "mongoose";

import {
  LoyaltyPointTransactionSourceEnum,
  LoyaltyPointTransactionTypeEnum,
} from "../lib/enums";
import { IPaginateOptions, ITimestamps } from "../lib/types";

interface ILoyaltyPointTransaction {
  userId: mongoose.Types.ObjectId;
  transactionType: LoyaltyPointTransactionTypeEnum;
  points: number;
  source: LoyaltyPointTransactionSourceEnum;
  referenceId: string;
  expiresAt: Date;
}

interface ILoyaltyPointTransactionModel
  extends mongoose.Model<ILoyaltyPointTransaction & ITimestamps> {
  paginate: (filter: any, options: IPaginateOptions) => Promise<void>;
  toJSON: (schema: any) => Promise<void>;
}

const loyaltyPointTransactionSchema =
  new mongoose.Schema<ILoyaltyPointTransaction>(
    {
      userId: {
        type: mongoose.SchemaTypes.ObjectId,
        ref: "User",
        required: true,
      },
      transactionType: {
        type: String,
        enum: Object.values(LoyaltyPointTransactionTypeEnum),
        required: true,
      },
      points: {
        type: Number,
        required: true,
      },
      source: {
        type: String,
        enum: Object.values(LoyaltyPointTransactionSourceEnum),
        required: true,
      },
      referenceId: {
        type: String,
        required: true,
      },
      expiresAt: {
        type: Date,
        required: true,
      },
    },
    {
      timestamps: true,
      collection: "loyaltyPointTransactions",
    }
  );

const loyaltypointtransactionModel = mongoose.model<
  ILoyaltyPointTransaction,
  ILoyaltyPointTransactionModel
>("LoyaltyPointTransaction", loyaltyPointTransactionSchema);

type HydratedLoyaltyPointTransaction = HydratedDocument<
  ILoyaltyPointTransaction & ITimestamps
>;

export { loyaltypointtransactionModel, type HydratedLoyaltyPointTransaction };
