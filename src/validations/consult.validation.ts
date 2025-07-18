import { z } from "zod";

const createConsultAppointmentBooking = z.object({
  body: z.object({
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
  }),
});

type CreateConsultAppointmentRequest = z.infer<
  typeof createConsultAppointmentBooking
>;

const createConsultInstructorBooking = z.object({
  body: z.object({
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
    mode: z
      .string({
        message: "Mode is required",
      })
      .nonempty({
        message: "Mode must not be empty",
      }),
    notes: z
      .string({
        message: "Notes must be string",
      })
      .trim()
      .optional(),
  }),
});

type CreateConsultInstructorRequest = z.infer<
  typeof createConsultInstructorBooking
>;

export {
  createConsultAppointmentBooking,
  type CreateConsultAppointmentRequest,
  createConsultInstructorBooking,
  type CreateConsultInstructorRequest,
};
