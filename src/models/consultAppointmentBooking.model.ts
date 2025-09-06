import mongoose, { HydratedDocument } from "mongoose";

import { paginate, toJSON } from "../plugins";
import { IPaginateOptions, ITimestamps, PaginatedData } from "../lib/types";

interface IConsultAppointmentBooking {
  referenceNumber: string;
  appointmentType: string;
  scheduledAt: string;
  firstName: string;
  lastName: string;
  phone: string;
  email: string;
  address: string;
  service: string;
  notes: string;
  hasAgreed: boolean;
}

interface IConsultAppointmentBookingModel
  extends mongoose.Model<IConsultAppointmentBooking & ITimestamps> {
  paginate: (
    filter: any,
    options: IPaginateOptions
  ) => Promise<
    PaginatedData<IConsultAppointmentBooking & ITimestamps & { id: string }>
  >;
  toJSON: (
    schema: any
  ) => Promise<IConsultAppointmentBooking & ITimestamps & { id: string }>;
}

const consultAppointmentBookingSchema =
  new mongoose.Schema<IConsultAppointmentBooking>(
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
      notes: {
        type: String,
        required: true,
      },
      hasAgreed: {
        type: Boolean,
        required: true,
      },
    },
    {
      timestamps: true,
      collection: "consultAppointmentBookings",
    }
  );

consultAppointmentBookingSchema.plugin(toJSON);
consultAppointmentBookingSchema.plugin(paginate);

const consultAppointmentBookingModel = mongoose.model<
  IConsultAppointmentBooking,
  IConsultAppointmentBookingModel
>("ConsultAppointmentBooking", consultAppointmentBookingSchema);

type HydratedConsultAppointmentBooking = HydratedDocument<
  IConsultAppointmentBooking & ITimestamps
>;

export {
  consultAppointmentBookingModel,
  type HydratedConsultAppointmentBooking,
};
