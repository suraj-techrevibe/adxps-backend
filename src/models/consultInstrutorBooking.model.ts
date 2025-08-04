import mongoose, { HydratedDocument } from "mongoose";

import { paginate, toJSON } from "../plugins";
import { IPaginateOptions, ITimestamps, PaginatedData } from "../lib/types";

interface IConsultInstructorBooking {
  referenceNumber: string;
  firstName: string;
  lastName: string;
  phone: string;
  email: string;
  service: string;
  desiredScore: string;
  goal: string;
  mode: string;
  notes: string | null;
}

interface IConsultInstructorBookingModel
  extends mongoose.Model<IConsultInstructorBooking & ITimestamps> {
  paginate: (
    filter: any,
    options: IPaginateOptions
  ) => Promise<
    PaginatedData<IConsultInstructorBooking & ITimestamps & { id: string }>
  >;
  toJSON: (
    schema: any
  ) => Promise<IConsultInstructorBooking & ITimestamps & { id: string }>;
}

const consultInstructorBookingSchema =
  new mongoose.Schema<IConsultInstructorBooking>(
    {
      referenceNumber: {
        type: String,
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
      phone: {
        type: String,
        required: true,
      },
      email: {
        type: String,
        required: true,
      },
      service: {
        type: String,
        required: true,
      },
      desiredScore: {
        type: String,
        required: true,
      },
      goal: {
        type: String,
        required: true,
      },
      mode: {
        type: String,
        required: true,
      },
      notes: {
        type: String,
        default: null,
      },
    },
    {
      timestamps: true,
      collection: "consultInstructorBookings",
    }
  );

consultInstructorBookingSchema.plugin(toJSON);
consultInstructorBookingSchema.plugin(paginate);

const consultInstructorBookingModel = mongoose.model<
  IConsultInstructorBooking,
  IConsultInstructorBookingModel
>("ConsultInstructorBooking", consultInstructorBookingSchema);

type HydratedConsultInstructorBooking = HydratedDocument<
  IConsultInstructorBooking & ITimestamps
>;

export { consultInstructorBookingModel, type HydratedConsultInstructorBooking };
