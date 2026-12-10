import mongoose, { HydratedDocument } from "mongoose";

import { paginate, toJSON } from "../plugins";
import { BookingWorkflowStatusEnum } from "../lib/enums";
import {
  IPaginateOptions,
  ITimestamps,
  IBookingWorkflow,
  PaginatedData,
} from "../lib/types";

export enum LoanInquirySourceEnum {
  CONSULTATION = "consultation",
  LOAN_CATEGORY = "loan_category",
}

interface ILoanInquiry {
  source: LoanInquirySourceEnum;
  loanType: string | null;
  loanAmount: number | null;
  name: string;
  email: string;
  phone: string;
  workflow: IBookingWorkflow;
  userId: mongoose.Types.ObjectId | null;
  isDeleted?: boolean;
  deletedAt?: Date;
}

interface ILoanInquiryModel
  extends mongoose.Model<ILoanInquiry & ITimestamps> {
  paginate: (
    filter: any,
    options: IPaginateOptions
  ) => Promise<PaginatedData<ILoanInquiry & ITimestamps & { id: string }>>;
  toJSON: (
    schema: any
  ) => Promise<ILoanInquiry & ITimestamps & { id: string }>;
}

const bookingWorkflowSchema = new mongoose.Schema<IBookingWorkflow>(
  {
    status: {
      type: String,
      enum: Object.values(BookingWorkflowStatusEnum),
      default: BookingWorkflowStatusEnum.SUBMITTED,
    },
    completedAt: {
      type: Date,
      default: null,
    },
    cancelledAt: {
      type: Date,
      default: null,
    },
    adminNotes: {
      type: String,
      trim: true,
      default: null,
    },
  },
  {
    _id: false,
  }
);

const loanInquirySchema = new mongoose.Schema<ILoanInquiry>(
  {
    source: {
      type: String,
      enum: Object.values(LoanInquirySourceEnum),
      required: true,
    },
    loanType: {
      type: String,
      default: null,
    },
    loanAmount: {
      type: Number,
      default: null,
    },
    name: {
      type: String,
      required: true,
      trim: true,
    },
    email: {
      type: String,
      required: true,
      trim: true,
    },
    phone: {
      type: String,
      required: true,
    },
    workflow: {
      type: bookingWorkflowSchema,
      default: () => ({}),
    },
    userId: {
      type: mongoose.SchemaTypes.ObjectId,
      ref: "User",
      default: null,
    },
    isDeleted: { type: Boolean, default: false },
    deletedAt: { type: Date, default: null },
  },
  {
    timestamps: true,
    collection: "loanInquiries",
  }
);

loanInquirySchema.plugin(toJSON);
loanInquirySchema.plugin(paginate);
loanInquirySchema.index({ createdAt: -1 });
loanInquirySchema.index({ userId: 1, createdAt: -1 });
loanInquirySchema.index({ "workflow.status": 1, createdAt: -1 });

const loanInquiryModel = mongoose.model<ILoanInquiry, ILoanInquiryModel>(
  "LoanInquiry",
  loanInquirySchema
);

type HydratedLoanInquiry = HydratedDocument<ILoanInquiry & ITimestamps>;

export {
  loanInquiryModel,
  type HydratedLoanInquiry,
  type ILoanInquiry,
};
