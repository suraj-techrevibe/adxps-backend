import mongoose, { HydratedDocument } from "mongoose";

import { paginate, toJSON } from "../plugins";
import { IPaginateOptions, ITimestamps, PaginatedData } from "../lib/types";

interface IConsultAppointmentBooking {
  firstName: string;
  lastName: string;
  phone: string;
  email: string;
  service: string;
  notes: string;
  referenceNumber: string;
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
      notes: {
        type: String,
        required: true,
      },
      referenceNumber: {
        type: String,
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
