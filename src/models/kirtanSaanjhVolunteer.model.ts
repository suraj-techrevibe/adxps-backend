import mongoose, { HydratedDocument } from "mongoose";

import { paginate, toJSON } from "../plugins";
import { BookingWorkflowStatusEnum } from "../lib/enums";
import {
  IPaginateOptions,
  ITimestamps,
  IBookingWorkflow,
  PaginatedData,
} from "../lib/types";

interface IKirtanSaanjhVolunteer {
  firstName: string;
  contactNumber: string;
  email: string;
  helpArea: string;
  notes: string;
  workflow: IBookingWorkflow;
  userId: mongoose.Types.ObjectId | null;
  isDeleted?: boolean;
  deletedAt?: Date;
}

interface IKirtanSaanjhVolunteerModel
  extends mongoose.Model<IKirtanSaanjhVolunteer & ITimestamps> {
  paginate: (
    filter: any,
    options: IPaginateOptions
  ) => Promise<
    PaginatedData<IKirtanSaanjhVolunteer & ITimestamps & { id: string }>
  >;
  toJSON: (
    schema: any
  ) => Promise<IKirtanSaanjhVolunteer & ITimestamps & { id: string }>;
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

const kirtanSaanjhVolunteerSchema = new mongoose.Schema<IKirtanSaanjhVolunteer>(
  {
    firstName: { type: String, required: true, trim: true },
    contactNumber: { type: String, required: true },
    email: { type: String, required: true, trim: true },
    helpArea: { type: String, required: true, trim: true },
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
  { timestamps: true, collection: "kirtanSaanjhVolunteers" }
);

kirtanSaanjhVolunteerSchema.plugin(toJSON);
kirtanSaanjhVolunteerSchema.plugin(paginate);
kirtanSaanjhVolunteerSchema.index({ createdAt: -1 });
kirtanSaanjhVolunteerSchema.index({ userId: 1, createdAt: -1 });
kirtanSaanjhVolunteerSchema.index({ "workflow.status": 1, createdAt: -1 });

const kirtanSaanjhVolunteerModel = mongoose.model<
  IKirtanSaanjhVolunteer,
  IKirtanSaanjhVolunteerModel
>("KirtanSaanjhVolunteer", kirtanSaanjhVolunteerSchema);

type HydratedKirtanSaanjhVolunteer = HydratedDocument<
  IKirtanSaanjhVolunteer & ITimestamps
>;

export {
  kirtanSaanjhVolunteerModel,
  type HydratedKirtanSaanjhVolunteer,
  type IKirtanSaanjhVolunteer,
};
