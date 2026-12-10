import mongoose, { HydratedDocument } from "mongoose";

import { paginate, toJSON } from "../plugins";
import { VoucherStatusEnum } from "../lib/enums";
import { IPaginateOptions, ITimestamps, PaginatedData } from "../lib/types";

interface IVoucher {
  code: string;
  userId: mongoose.Types.ObjectId;
  amount: number;
  currency: string;
  pointsUsed: number;
  status: VoucherStatusEnum;
  expiresAt: Date;
  isDeleted?: boolean;
  deletedAt?: Date;
}

interface IVoucherModel extends mongoose.Model<IVoucher & ITimestamps> {
  paginate: (
    filter: any,
    options: IPaginateOptions
  ) => Promise<PaginatedData<IVoucher & ITimestamps & { id: string }>>;
  toJSON: (
    schema: any
  ) => Promise<PaginatedData<IVoucher & ITimestamps & { id: string }>>;
}

const voucherSchema = new mongoose.Schema<IVoucher>(
  {
    code: {
      type: String,
      unique: true,
      required: true,
    },
    userId: {
      type: mongoose.SchemaTypes.ObjectId,
      ref: "User",
      required: true,
    },
    amount: {
      type: Number,
      required: true,
    },
    currency: {
      type: String,
      required: true,
    },
    pointsUsed: {
      type: Number,
      required: true,
    },
    status: {
      type: String,
      enum: Object.values(VoucherStatusEnum),
      default: VoucherStatusEnum.ACTIVE,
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
    collection: "vouchers",
  }
);

voucherSchema.index({ createdAt: -1 });
voucherSchema.index({ userId: 1, status: 1, createdAt: -1 });
voucherSchema.index({ status: 1, createdAt: -1 });
voucherSchema.plugin(toJSON);
voucherSchema.plugin(paginate);

const voucherModel = mongoose.model<IVoucher, IVoucherModel>(
  "Voucher",
  voucherSchema
);

type HydratedVoucher = HydratedDocument<IVoucher & ITimestamps>;

export { voucherModel, type HydratedVoucher };
