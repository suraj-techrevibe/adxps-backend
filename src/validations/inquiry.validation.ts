import { z } from "zod";

const dispatchGeneralInquiry = z.object({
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
    phone: z.string({ message: "Phone is required" }).trim().nonempty({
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
      .nonempty({
        message: "Purpose must not be empty",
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

type DispatchGeneralInquiryRequest = z.infer<typeof dispatchGeneralInquiry>;

const dispatchMortgageBrokerInquiry = z.object({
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
    phone: z.string({ message: "Phone is required" }).trim().nonempty({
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
      .nonempty({
        message: "Purpose must not be empty",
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

type DispatchMortgageBrokerInquiry = z.infer<
  typeof dispatchMortgageBrokerInquiry
>;

const dispatchTravelInquiry = z.object({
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

type DispatchTravelInquiryRequest = z.infer<typeof dispatchTravelInquiry>;

const dispatchConsultInquiry = z.object({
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

type DispatchConsultInquiryRequest = z.infer<typeof dispatchConsultInquiry>;

export {
  dispatchGeneralInquiry,
  type DispatchGeneralInquiryRequest,
  dispatchMortgageBrokerInquiry,
  type DispatchMortgageBrokerInquiry,
  dispatchTravelInquiry,
  type DispatchTravelInquiryRequest,
  dispatchConsultInquiry,
  type DispatchConsultInquiryRequest,
};
