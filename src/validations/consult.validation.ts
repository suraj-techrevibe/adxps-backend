import { z } from "zod";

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

const submitConsultInquiry = z.object({
  body: z.object({
    firstName: z
      .string({
        required_error: "First name is required",
        invalid_type_error: "First name must be string",
      })
      .trim()
      .min(2, {
        message: "First name must be at least 2 characters long",
      }),
    lastName: z
      .string({
        required_error: "Last name is required",
        invalid_type_error: "Last name must be string",
      })
      .trim()
      .min(2, {
        message: "Last name must be at least 2 characters long",
      }),
    phone: z
      .string({
        required_error: "Phone is required",
        invalid_type_error: "Phone must be string",
      })
      .trim()
      .nonempty({
        message: "Phone must not be empty",
      }),
    email: z
      .string({
        required_error: "Email is required",
        invalid_type_error: "Email must be string",
      })
      .email({
        message: "Email is invalid",
      }),
    purpose: z
      .string({
        required_error: "Purpose is required",
        invalid_type_error: "Purpose must be string",
      })
      .trim()
      .nonempty({
        message: "Purpose mustnot be empty",
      }),
    notes: z
      .string({
        required_error: "Notes is required",
        invalid_type_error: "Notes must be string",
      })
      .trim()
      .min(25, {
        message: "Notes must be at least 25 characters long",
      }),
  }),
});

type SubmitConsultInquiryRequest = z.infer<typeof submitConsultInquiry>;

export {
  createConsultAppointmentBooking,
  type CreateConsultAppointmentRequest,
  createConsultInstructorBooking,
  type CreateConsultInstructorRequest,
  submitConsultInquiry,
  type SubmitConsultInquiryRequest,
};
