import mongoose, { HydratedDocument } from "mongoose";

import { paginate, toJSON } from "../plugins";
import { IPaginateOptions, ITimestamps, PaginatedData } from "../lib/types";
import { OrganizerRequestStatusEnum } from "../lib/enums/organizerRequestStatus.enum";

interface IOrganizerRequest {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  organizationName: string;
  organizationType: string;
  eventsDescription: string;
  eventsPerYear: string;
  website?: string | null;
  additionalInfo?: string | null;
  rejectionReason?: string | null;
  status: OrganizerRequestStatusEnum;
  isDeleted?: boolean;
  deletedAt?: Date;
}

interface IOrganizerRequestModel extends mongoose.Model<IOrganizerRequest & ITimestamps> {
  paginate: (
    filter: any,
    options: IPaginateOptions
  ) => Promise<PaginatedData<IOrganizerRequest & ITimestamps & { id: string }>>;
  toJSON: (schema: any) => void;
}

const organizerRequestSchema = new mongoose.Schema<IOrganizerRequest>(
  {
    firstName: { type: String, required: true, trim: true },
    lastName: { type: String, required: true, trim: true },
    email: { type: String, required: true, trim: true, lowercase: true },
    phone: { type: String, required: true, trim: true },
    organizationName: { type: String, required: true, trim: true },
    organizationType: { type: String, required: true, trim: true },
    eventsDescription: { type: String, required: true, trim: true },
    eventsPerYear: { type: String, required: true, trim: true },
    website: { type: String, default: null, trim: true },
    additionalInfo: { type: String, default: null, trim: true },
    rejectionReason: { type: String, default: null, trim: true },
    status: {
      type: String,
      enum: Object.values(OrganizerRequestStatusEnum),
      default: OrganizerRequestStatusEnum.PENDING,
    },
    isDeleted: { type: Boolean, default: false },
    deletedAt: { type: Date, default: null },
  },
  {
    timestamps: true,
    collection: "organizer_requests",
  }
);

organizerRequestSchema.index({ createdAt: -1 });
organizerRequestSchema.index({ status: 1, createdAt: -1 });
organizerRequestSchema.plugin(toJSON);
organizerRequestSchema.plugin(paginate);

const organizerRequestModel = mongoose.model<IOrganizerRequest, IOrganizerRequestModel>(
  "OrganizerRequest",
  organizerRequestSchema
);

type HydratedOrganizerRequest = HydratedDocument<IOrganizerRequest & ITimestamps>;

export { organizerRequestModel, type HydratedOrganizerRequest };
