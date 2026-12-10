import mongoose, { HydratedDocument } from "mongoose";

import { paginate, toJSON } from "../plugins";
import { BookingWorkflowStatusEnum } from "../lib/enums";
import {
  IPaginateOptions,
  ITimestamps,
  IBookingWorkflow,
  PaginatedData,
} from "../lib/types";

export enum ContactModuleEnum {
  CORE = "CORE",
  TRAVEL = "TRAVEL",
  TAXATION = "TAXATION",
  CONSULT = "CONSULT",
  EVENT = "EVENT",
}

interface IContactSubmission {
  module: ContactModuleEnum;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  purpose: string;
  notes: string;
  workflow: IBookingWorkflow;
  userId: mongoose.Types.ObjectId | null;
  isDeleted?: boolean;
  deletedAt?: Date;
}

interface IContactSubmissionModel
  extends mongoose.Model<IContactSubmission & ITimestamps> {
  paginate: (
    filter: any,
    options: IPaginateOptions
  ) => Promise<
    PaginatedData<IContactSubmission & ITimestamps & { id: string }>
  >;
  toJSON: (
    schema: any
  ) => Promise<IContactSubmission & ITimestamps & { id: string }>;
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

const contactSubmissionSchema = new mongoose.Schema<IContactSubmission>(
  {
    module: {
      type: String,
      enum: Object.values(ContactModuleEnum),
      required: true,
    },
    firstName: {
      type: String,
      required: true,
      trim: true,
    },
    lastName: {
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
    purpose: {
      type: String,
      required: true,
      trim: true,
    },
    notes: {
      type: String,
      required: true,
      trim: true,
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
    collection: "contactSubmissions",
  }
);

contactSubmissionSchema.plugin(toJSON);
contactSubmissionSchema.plugin(paginate);
contactSubmissionSchema.index({ createdAt: -1 });
contactSubmissionSchema.index({ userId: 1, createdAt: -1 });
contactSubmissionSchema.index({ "workflow.status": 1, createdAt: -1 });

const contactSubmissionModel = mongoose.model<
  IContactSubmission,
  IContactSubmissionModel
>("ContactSubmission", contactSubmissionSchema);

type HydratedContactSubmission = HydratedDocument<
  IContactSubmission & ITimestamps
>;

export {
  contactSubmissionModel,
  type HydratedContactSubmission,
  type IContactSubmission,
};
