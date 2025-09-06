import mongoose, { HydratedDocument } from "mongoose";

import { paginate, toJSON } from "../plugins";
import { IPaginateOptions, ITimestamps, PaginatedData } from "../lib/types";

interface IConsultInstructorBooking {
  referenceNumber: string;
  appointmentType: string;
  scheduledAt: string;
  firstName: string;
  lastName: string;
  phone: string;
  email: string;
  address: string;
  service: string;
  desiredScore: string;
  goal: string;
  classMode: string;
  notes: string | null;
  hasAgreed: boolean;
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
        unique: true,
        trim: true,
        required: true,
      },
      appointmentType: {
        type: String,
        required: true,
        trim: true,
      },
      scheduledAt: {
        type: String,
        required: true,
        trim: true,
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
      address: {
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
      classMode: {
        type: String,
        required: true,
      },
      notes: {
        type: String,
        default: null,
      },
      hasAgreed: {
        type: Boolean,
        required: true,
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
