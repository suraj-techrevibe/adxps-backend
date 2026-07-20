import { z } from "zod";
import { isValidObjectId } from "mongoose";

import {
  BookingPaymentStatusEnum,
  BookingWorkflowStatusEnum,
} from "../lib/enums";

const createConsultAppointmentBooking = z.object({
  body: z.object({
    appointmentType: z
      .string({
        message: "Appointment type is required",
      })
      .nonempty({
        message: "Appointment type must not be empty",
      }),
    scheduledAt: z
      .string({
        message: "Schedule date is required",
      })
      .nonempty({
        message: "Schedule date must not be empty",
      }),
    firstName: z
      .string({
        message: "First name is required",
      })
      .trim()
      .min(2, {
        message: "First name must be at least 2 characters long",
      }),
    lastName: z
      .string({
        message: "Last name is required",
      })
      .trim()
      .min(2, {
        message: "Last name must be at least 2 characters long",
      }),
    phone: z.string({ message: "Phone is required" }).trim().nonempty({
      message: "Phone must not be empty",
    }),
    email: z
      .string({
        message: "Email is required",
      })
      .email({
        message: "Email is invalid",
      }),
    address: z
      .string({
        message: "Address is required",
      })
      .trim()
      .min(2, {
        message: "Address must be at least 2 characters long",
      }),
    service: z
      .string({
        message: "Service is required",
      })
      .nonempty({
        message: "Service must not be empty",
      }),
    notes: z
      .string({
        message: "Notes is required",
      })
      .trim()
      .min(25, {
        message: "Notes must be at least 25 characters long",
      }),
    hasAgreed: z
      .boolean({
        message: "Has agreed is required",
      })
      .refine((value) => value, {
        message: "User must agree to the terms",
      }),
  }),
});

type CreateConsultAppointmentRequest = z.infer<
  typeof createConsultAppointmentBooking
>;

const getConsultAppointmentBookings = z.object({
  query: z.object({
    limit: z.coerce
      .number({
        message: "Limit must be number",
      })
      .optional(),
    page: z.coerce
      .number({
        message: "Page must be number",
      })
      .optional(),
    sortBy: z.string().optional(),
    referenceNumber: z.string().optional(),
    fiscalYear: z.union([z.string(), z.array(z.string())]).optional(),
  }),
});

type GetConsultAppointmentBookingsRequest = z.infer<
  typeof getConsultAppointmentBookings
>;

const getConsultAppointmentBookingById = z.object({
  params: z.object({
    appointmentBookingId: z.string().refine(
      (val) => {
        return isValidObjectId(val);
      },
      {
        message: "Booking id is invalid",
      }
    ),
  }),
});

type GetConsultAppointmentBookingByIdRequest = z.infer<
  typeof getConsultAppointmentBookingById
>;

const updateConsultAppointmentBookingWorkflowById = z.object({
  params: z.object({
    appointmentBookingId: z.string().refine(
      (val) => {
        return isValidObjectId(val);
      },
      {
        message: "Booking id is invalid",
      }
    ),
  }),
  body: z.object({
    status: z
      .nativeEnum(BookingWorkflowStatusEnum, {
        invalid_type_error: "Status is invalid",
      })
      .optional(),
    adminNotes: z
      .string({
        invalid_type_error: "Admin notes must be string",
      })
      .nullable()
      .optional(),
  }),
});

type UpdateConsultAppointmentBookingWorkflowByIdRequest = z.infer<
  typeof updateConsultAppointmentBookingWorkflowById
>;

const updateConsultAppointmentBookingPaymentById = z.object({
  params: z.object({
    appointmentBookingId: z.string().refine(
      (val) => {
        return isValidObjectId(val);
      },
      {
        message: "Booking id is invalid",
      }
    ),
  }),
  body: z
    .object({
      status: z
        .nativeEnum(BookingPaymentStatusEnum, {
          invalid_type_error: "Status is invalid",
        })
        .optional(),
      amount: z
        .number({
          invalid_type_error: "Amount must number",
        })
        .gte(0, {
          message: "Amount must not be less than 0",
        })
        .nullable()
        .optional(),
      currency: z
        .string({
          invalid_type_error: "Currency must be string",
        })
        .length(3, {
          message: "Currency must be 3 characters long",
        })
        .nullable()
        .optional(),
    })
    .superRefine((values, ctx) => {
      if (
        [
          BookingPaymentStatusEnum.PAID,
          BookingPaymentStatusEnum.REFUNDED,
        ].includes(values.status as BookingPaymentStatusEnum)
      ) {
        if (!values.amount) {
          ctx.addIssue({
            code: "custom",
            path: ["amount"],
            message: "Amount is required",
          });
        }

        if (!values.currency) {
          ctx.addIssue({
            code: "custom",
            path: ["currency"],
            message: "Currency is required",
          });
        }
      }
    }),
});

type UpdateConsultAppointmentBookingPaymentByIdRequest = z.infer<
  typeof updateConsultAppointmentBookingPaymentById
>;

const createConsultInstructorBooking = z.object({
  body: z.object({
    appointmentType: z
      .string({
        message: "Appointment type is required",
      })
      .nonempty({
        message: "Appointment type must not be empty",
      }),
    scheduledAt: z
      .string({
        message: "Schedule date is required",
      })
      .nonempty({
        message: "Schedule date must not be empty",
      }),
    firstName: z
      .string({
        message: "First name is required",
      })
      .trim()
      .min(2, {
        message: "First name must be at least 2 characters long",
      }),
    lastName: z
      .string({
        message: "Last name is required",
      })
      .trim()
      .min(2, {
        message: "Last name must be at least 2 characters long",
      }),
    phone: z.string({ message: "Phone is required" }).trim().nonempty({
      message: "Phone must not be empty",
    }),
    email: z
      .string({
        message: "Email is required",
      })
      .email({
        message: "Email is invalid",
      }),
    address: z
      .string({
        message: "Address is required",
      })
      .trim()
      .min(2, {
        message: "Address must be at least 2 characters long",
      }),
    service: z
      .string({
        message: "Service is required",
      })
      .nonempty({
        message: "Service must not be empty",
      }),
    desiredScore: z
      .string({
        message: "Desired score is required",
      })
      .nonempty({
        message: "Desired score must not be empty",
      }),
    goal: z
      .string({
        message: "Goal is required",
      })
      .nonempty({
        message: "Goal must not be empty",
      }),
    classMode: z
      .string({
        message: "Class mode is required",
      })
      .nonempty({
        message: "Class mode must not be empty",
      }),
    notes: z
      .string({
        message: "Notes must be string",
      })
      .trim()
      .optional(),
    hasAgreed: z
      .boolean({
        message: "Has agreed is required",
      })
      .refine((value) => value, {
        message: "User must agree to the terms",
      }),
  }),
});

type CreateConsultInstructorRequest = z.infer<
  typeof createConsultInstructorBooking
>;

const getConsultInstructorBookings = z.object({
  query: z.object({
    limit: z.coerce
      .number({
        message: "Limit must be number",
      })
      .optional(),
    page: z.coerce
      .number({
        message: "Page must be number",
      })
      .optional(),
    sortBy: z.string().optional(),
    referenceNumber: z.string().optional(),
    fiscalYear: z.union([z.string(), z.array(z.string())]).optional(),
  }),
});

type GetConsultInstructorBookingsRequest = z.infer<
  typeof getConsultInstructorBookings
>;

const getConsultInstructorBookingById = z.object({
  params: z.object({
    instructorBookingId: z.string().refine(
      (val) => {
        return isValidObjectId(val);
      },
      {
        message: "Booking id is invalid",
      }
    ),
  }),
});

type GetConsultInstructorBookingByIdRequest = z.infer<
  typeof getConsultInstructorBookingById
>;

const updateConsultInstructorBookingWorkflowById = z.object({
  params: z.object({
    instructorBookingId: z.string().refine(
      (val) => {
        return isValidObjectId(val);
      },
      {
        message: "Booking id is invalid",
      }
    ),
  }),
  body: z.object({
    status: z
      .nativeEnum(BookingWorkflowStatusEnum, {
        invalid_type_error: "Status is invalid",
      })
      .optional(),
    adminNotes: z
      .string({
        invalid_type_error: "Admin notes must be string",
      })
      .nullable()
      .optional(),
  }),
});

type UpdateConsultInstructorBookingWorkflowByIdRequest = z.infer<
  typeof updateConsultInstructorBookingWorkflowById
>;

const updateConsultInstructorBookingPaymentById = z.object({
  params: z.object({
    instructorBookingId: z.string().refine(
      (val) => {
        return isValidObjectId(val);
      },
      {
        message: "Booking id is invalid",
      }
    ),
  }),
  body: z
    .object({
      status: z
        .nativeEnum(BookingPaymentStatusEnum, {
          invalid_type_error: "Status is invalid",
        })
        .optional(),
      amount: z
        .number({
          invalid_type_error: "Amount must number",
        })
        .gte(0, {
          message: "Amount must not be less than 0",
        })
        .nullable()
        .optional(),
      currency: z
        .string({
          invalid_type_error: "Currency must be string",
        })
        .length(3, {
          message: "Currency must be 3 characters long",
        })
        .nullable()
        .optional(),
    })
    .superRefine((values, ctx) => {
      if (
        [
          BookingPaymentStatusEnum.PAID,
          BookingPaymentStatusEnum.REFUNDED,
        ].includes(values.status as BookingPaymentStatusEnum)
      ) {
        if (!values.amount) {
          ctx.addIssue({
            code: "custom",
            path: ["amount"],
            message: "Amount is required",
          });
        }

        if (!values.currency) {
          ctx.addIssue({
            code: "custom",
            path: ["currency"],
            message: "Currency is required",
          });
        }
      }
    }),
});

type UpdateConsultInstructorBookingPaymentByIdRequest = z.infer<
  typeof updateConsultInstructorBookingPaymentById
>;

const deleteConsultAppointmentBookingById = z.object({
  params: z.object({
    appointmentBookingId: z.string().refine((val) => isValidObjectId(val), {
      message: "AppointmentBookingId is invalid",
    }),
  }),
});

type DeleteConsultAppointmentBookingByIdRequest = z.infer<typeof deleteConsultAppointmentBookingById>;

const deleteConsultInstructorBookingById = z.object({
  params: z.object({
    instructorBookingId: z.string().refine((val) => isValidObjectId(val), {
      message: "InstructorBookingId is invalid",
    }),
  }),
});

type DeleteConsultInstructorBookingByIdRequest = z.infer<typeof deleteConsultInstructorBookingById>;

export {
  createConsultAppointmentBooking,
  type CreateConsultAppointmentRequest,
  getConsultAppointmentBookings,
  type GetConsultAppointmentBookingsRequest,
  getConsultAppointmentBookingById,
  type GetConsultAppointmentBookingByIdRequest,
  updateConsultAppointmentBookingWorkflowById,
  type UpdateConsultAppointmentBookingWorkflowByIdRequest,
  updateConsultAppointmentBookingPaymentById,
  type UpdateConsultAppointmentBookingPaymentByIdRequest,
  createConsultInstructorBooking,
  type CreateConsultInstructorRequest,
  getConsultInstructorBookings,
  type GetConsultInstructorBookingsRequest,
  getConsultInstructorBookingById,
  type GetConsultInstructorBookingByIdRequest,
  updateConsultInstructorBookingWorkflowById,
  type UpdateConsultInstructorBookingWorkflowByIdRequest,
  updateConsultInstructorBookingPaymentById,
  type UpdateConsultInstructorBookingPaymentByIdRequest,
  deleteConsultAppointmentBookingById,
  type DeleteConsultAppointmentBookingByIdRequest,
  deleteConsultInstructorBookingById,
  type DeleteConsultInstructorBookingByIdRequest,
};
