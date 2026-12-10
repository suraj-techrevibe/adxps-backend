import mongoose, { HydratedDocument } from "mongoose";

import { paginate, toJSON } from "../plugins";
import { BookingWorkflowStatusEnum } from "../lib/enums";
import {
  IPaginateOptions,
  ITimestamps,
  IBookingWorkflow,
  PaginatedData,
} from "../lib/types";

interface IKirtanSaanjhPartner {
  firstName: string;
  organisationName: string;
  email: string;
  organisationDetails: string;
  website: string;
  partnerType: string;
  interestMessage: string;
  notes: string;
  workflow: IBookingWorkflow;
  userId: mongoose.Types.ObjectId | null;
  isDeleted?: boolean;
  deletedAt?: Date;
}

interface IKirtanSaanjhPartnerModel
  extends mongoose.Model<IKirtanSaanjhPartner & ITimestamps> {
  paginate: (
    filter: any,
    options: IPaginateOptions
  ) => Promise<
    PaginatedData<IKirtanSaanjhPartner & ITimestamps & { id: string }>
  >;
  toJSON: (
    schema: any
  ) => Promise<IKirtanSaanjhPartner & ITimestamps & { id: string }>;
}

const bookingWorkflowSchema = new mongoose.Schema<IBookingWorkflow>(
  {
    status: {
      type: String,
      enum: Object.values(BookingWorkflowStatusEnum),
      default: BookingWorkflowStatusEnum.SUBMITTED,
    },
    completedAt: { type: Date, default: null },
    cancelledAt: { type: Date, default: null },
    adminNotes: { type: String, trim: true, default: null },
  },
  { _id: false }
);

const kirtanSaanjhPartnerSchema = new mongoose.Schema<IKirtanSaanjhPartner>(
  {
    firstName: { type: String, required: true, trim: true },
    organisationName: { type: String, required: true, trim: true },
    email: { type: String, required: true, trim: true },
    organisationDetails: { type: String, required: true, trim: true },
    website: { type: String, trim: true, default: "" },
    partnerType: { type: String, required: true, trim: true },
    interestMessage: { type: String, required: true, trim: true },
    notes: { type: String, trim: true, default: "" },
    workflow: { type: bookingWorkflowSchema, default: () => ({}) },
    userId: {
      type: mongoose.SchemaTypes.ObjectId,
      ref: "User",
      default: null,
    },
    isDeleted: { type: Boolean, default: false },
    deletedAt: { type: Date, default: null },
  },
  { timestamps: true, collection: "kirtanSaanjhPartners" }
);

kirtanSaanjhPartnerSchema.plugin(toJSON);
kirtanSaanjhPartnerSchema.plugin(paginate);
kirtanSaanjhPartnerSchema.index({ createdAt: -1 });
kirtanSaanjhPartnerSchema.index({ userId: 1, createdAt: -1 });
kirtanSaanjhPartnerSchema.index({ "workflow.status": 1, createdAt: -1 });

const kirtanSaanjhPartnerModel = mongoose.model<
  IKirtanSaanjhPartner,
  IKirtanSaanjhPartnerModel
>("KirtanSaanjhPartner", kirtanSaanjhPartnerSchema);

type HydratedKirtanSaanjhPartner = HydratedDocument<
  IKirtanSaanjhPartner & ITimestamps
>;

export {
  kirtanSaanjhPartnerModel,
  type HydratedKirtanSaanjhPartner,
  type IKirtanSaanjhPartner,
};
