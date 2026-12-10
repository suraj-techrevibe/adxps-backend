import mongoose, { HydratedDocument } from "mongoose";

import { paginate, toJSON } from "../plugins";
import { BookingPaymentStatusEnum } from "../lib/enums";
import {
  IPaginateOptions,
  ITimestamps,
  IBookingPayment,
  PaginatedData,
} from "../lib/types";

interface IKirtanSaanjhDonation {
  amount: number;
  currency: string;
  donorName: string;
  donorEmail: string;
  horacShare: number;
  payment: IBookingPayment;
  stripeSessionId: string | null;
  stripePaymentIntentId: string | null;
  userId: mongoose.Types.ObjectId | null;
  expiresAt?: Date | null;
  isDeleted?: boolean;
  deletedAt?: Date;
}

interface IKirtanSaanjhDonationModel
  extends mongoose.Model<IKirtanSaanjhDonation & ITimestamps> {
  paginate: (
    filter: any,
    options: IPaginateOptions
  ) => Promise<
    PaginatedData<IKirtanSaanjhDonation & ITimestamps & { id: string }>
  >;
  toJSON: (
    schema: any
  ) => Promise<IKirtanSaanjhDonation & ITimestamps & { id: string }>;
}

const bookingPaymentSchema = new mongoose.Schema<IBookingPayment>(
  {
    status: {
      type: String,
      enum: Object.values(BookingPaymentStatusEnum),
      default: BookingPaymentStatusEnum.PENDING,
    },
    amount: { type: Number, default: null },
    currency: { type: String, trim: true, default: null },
    paidAt: { type: Date, default: null },
    refundedAt: { type: Date, default: null },
  },
  { _id: false }
);

const kirtanSaanjhDonationSchema = new mongoose.Schema<IKirtanSaanjhDonation>(
  {
    amount: { type: Number, required: true },
    currency: { type: String, required: true, trim: true, default: "AUD" },
    donorName: { type: String, trim: true, default: "" },
    donorEmail: { type: String, trim: true, default: "" },
    horacShare: { type: Number, required: true },
    payment: { type: bookingPaymentSchema, default: () => ({}) },
    stripeSessionId: { type: String, trim: true, default: null },
    stripePaymentIntentId: { type: String, trim: true, default: null },
    userId: {
      type: mongoose.SchemaTypes.ObjectId,
      ref: "User",
      default: null,
    },
    expiresAt: {
      type: Date,
      default: () => new Date(Date.now() + 15 * 60 * 1000), // 15 mins expiry
    },
    isDeleted: { type: Boolean, default: false },
    deletedAt: { type: Date, default: null },
  },
  { timestamps: true, collection: "kirtanSaanjhDonations" }
);

kirtanSaanjhDonationSchema.plugin(toJSON);
kirtanSaanjhDonationSchema.plugin(paginate);
kirtanSaanjhDonationSchema.index({ createdAt: -1 });
kirtanSaanjhDonationSchema.index({ userId: 1, createdAt: -1 });
kirtanSaanjhDonationSchema.index({ "payment.status": 1, createdAt: -1 });
kirtanSaanjhDonationSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

const kirtanSaanjhDonationModel = mongoose.model<
  IKirtanSaanjhDonation,
  IKirtanSaanjhDonationModel
>("KirtanSaanjhDonation", kirtanSaanjhDonationSchema);

type HydratedKirtanSaanjhDonation = HydratedDocument<
  IKirtanSaanjhDonation & ITimestamps
>;

export {
  kirtanSaanjhDonationModel,
  type HydratedKirtanSaanjhDonation,
  type IKirtanSaanjhDonation,
};
