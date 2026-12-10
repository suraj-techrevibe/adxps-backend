import mongoose, { HydratedDocument } from "mongoose";

import {
  LoyaltyTransactionSourceEnum,
  LoyaltyTransactionTypeEnum,
} from "../lib/enums";
import { paginate, toJSON } from "../plugins";
import { IPaginateOptions, ITimestamps, PaginatedData } from "../lib/types";

interface ILoyaltyTransaction {
  userId: mongoose.Types.ObjectId;
  transactionType: LoyaltyTransactionTypeEnum;
  points: number;
  source: LoyaltyTransactionSourceEnum;
  referenceId: string;
  expiresAt: Date;
  isDeleted?: boolean;
  deletedAt?: Date;
}

interface ILoyaltyTransactionModel
  extends mongoose.Model<ILoyaltyTransaction & ITimestamps> {
  paginate: (
    filter: any,
    options: IPaginateOptions
  ) => Promise<
    PaginatedData<ILoyaltyTransaction & ITimestamps & { id: string }>
  >;
  toJSON: (schema: any) => Promise<void>;
}

const loyaltyTransactionSchema = new mongoose.Schema<ILoyaltyTransaction>(
  {
    userId: {
      type: mongoose.SchemaTypes.ObjectId,
      ref: "User",
      required: true,
    },
    transactionType: {
      type: String,
      enum: Object.values(LoyaltyTransactionTypeEnum),
      required: true,
    },
    points: {
      type: Number,
      required: true,
    },
    source: {
      type: String,
      enum: Object.values(LoyaltyTransactionSourceEnum),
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
    isDeleted: { type: Boolean, default: false },
    deletedAt: { type: Date, default: null },
  },
  {
    timestamps: true,
    collection: "loyaltyTransactions",
  }
);

// loyaltyTransactionSchema.index(
//   {
//     userId: 1,
//     transactionType: 1,
//     source: 1,
//     referenceId: 1,
//   },
//   {
//     unique: true,
//   }
// );

loyaltyTransactionSchema.index({ createdAt: -1 });
loyaltyTransactionSchema.index({ userId: 1, createdAt: -1 });
loyaltyTransactionSchema.index({ source: 1, createdAt: -1 });
loyaltyTransactionSchema.plugin(toJSON);
loyaltyTransactionSchema.plugin(paginate);

const loyaltyTransactionModel = mongoose.model<
  ILoyaltyTransaction,
  ILoyaltyTransactionModel
>("LoyaltyTransaction", loyaltyTransactionSchema);

type HydratedLoyaltyTransaction = HydratedDocument<
  ILoyaltyTransaction & ITimestamps
>;

export { loyaltyTransactionModel, type HydratedLoyaltyTransaction };
