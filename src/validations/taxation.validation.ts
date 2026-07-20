import { z } from "zod";
import { isValidObjectId } from "mongoose";

import {
  BookingPaymentStatusEnum,
  BookingWorkflowStatusEnum,
  GenderEnum,
  SalutationEnum,
  VisaStatusEnum,
} from "../lib/enums";

const createTaxFiling = z.object({
  body: z.object(
    {
      title: z.nativeEnum(SalutationEnum, {
        message: "Title is invalid",
      }),
      firstName: z.string({ message: "First name is required" }).trim().min(2, {
        message: "First name must be at least 2 characters long",
      }),
      middleName: z
        .string({
          message: "Middle name is required",
        })
        .trim()
        .optional(),
      lastName: z
        .string({
          message: "Last name is required",
        })
        .trim()
        .min(2, {
          message: "Last name must be at least 2 characters long",
        }),
      dateOfBirth: z
        .string({
          message: "Date of birth is required",
        })
        .trim()
        .nonempty({
          message: "Date of birth must not be empty",
        }),
      gender: z.nativeEnum(GenderEnum, {
        message: "Gender is invalid.",
      }),
      address: z.object(
        {
          streetAddress: z
            .string({
              message: "Street address is required",
            })
            .trim()
            .min(2, {
              message: "Street address must be at least 2 characters long",
            }),
          city: z
            .string({
              message: "City is required",
            })
            .trim()
            .min(2, {
              message: "City must be at least 2 characters long",
            }),
          state: z
            .string({
              message: "State is required",
            })
            .trim()
            .nonempty({
              message: "State must not be empty",
            }),
          postalCode: z
            .string({
              message: "Postal code is required",
            })
            .trim()
            .length(4, {
              message: "Postal code is invalid",
            }),
        },
        {
          message: "Address is required",
        }
      ),
      phone: z
        .string({ message: "Phone is required" })
        .regex(/^(?:\+?61|0)4\d{8}$/, {
          message: "Phone number is invalid",
        }),
      email: z
        .string({
          message: "Email is required",
        })
        .email({
          message: "Email is invalid",
        }),
      visaStatus: z.nativeEnum(VisaStatusEnum, {
        message: "Visa status is invalid",
      }),
      hasMedicare: z
        .boolean({
          message: "Has medicare must be boolean",
        })
        .optional(),
      workPosition: z
        .string({
          message: "Work position is required",
        })
        .min(2, {
          message: "Work position must be at least 2 characters long",
        }),
      taxFileNumber: z
        .string({
          message: "Tax file number is required",
        })
        .trim()
        .length(9, {
          message: "Tax file number is invalid",
        }),
      numberOfJobsOnTax: z.number({
        message: "Number of jobs is required",
      }),
      abn: z.object(
        {
          hasIncomeOnABN: z.boolean({
            message: "Has income on abn is required",
          }),
          abnNumber: z
            .string({
              message: "ABN number must be string",
            })
            .trim()
            .length(11, {
              message: "ABN number is invalid",
            })
            .optional(),
          incomeOnABN: z
            .number({
              message: "Income on ABN must be number",
            })
            .optional(),
          totalClaimableExpenses: z
            .number({
              message: "Total claimable expenses must be number",
            })
            .optional(),
        },
        {
          message: "ABN is required",
        }
      ),
      shareMarket: z.object(
        {
          hasShareMarketTrade: z.boolean({
            message: "Has share market trade is required",
          }),
          incomeOnShareMarket: z
            .number({
              message: "Income on share market must be boolean",
            })
            .optional(),
        },
        {
          message: "Share market is required",
        }
      ),
      spouse: z.object(
        {
          hasSpouseForFullYear: z.boolean({
            message: "Has spouse for full year is required",
          }),
          firstName: z
            .string({
              message: "Spouse's first name must be string",
            })
            .optional(),
          lastName: z
            .string({
              message: "Spouse's last name must be string",
            })
            .optional(),
          dateOfBirth: z
            .string({
              message: "Spouse's date of birth name must be string",
            })
            .optional(),
          numberOfChildren: z
            .number({
              message: "Number of children must be number",
            })
            .optional(),
          taxFileNumber: z
            .string({
              message: "Spouse's tfn must be string",
            })
            .trim()
            .length(9, {
              message: "Spouse's tfn is invalid",
            })
            .optional(),
          hasResidency: z
            .boolean({
              message: "Spouse's has residency must be boolean",
            })
            .optional(),
          taxableIncome: z
            .number({
              message: "Spouse's taxable number must be number",
            })
            .optional(),
        },
        {
          message: "Spouse is required",
        }
      ),
      bank: z.object(
        {
          accountHolderName: z
            .string({
              message: "Account holder name is required",
            })
            .min(2, {
              message: "Account holder name must be at least 2 characters long",
            }),
          bsbNumber: z
            .string({
              message: "BSB number is required",
            })
            .trim(),
          accountNumber: z
            .string({
              message: "Account number is required",
            })
            .trim(),
          bankName: z
            .string({
              message: "Bank name is required",
            })
            .min(2, {
              message: "Bank name must be at least 2 characters long",
            }),
        },
        {
          message: "Bank is required",
        }
      ),
      identificationDoc: z
        .string({
          message: "Identification Doc is required",
        })
        .url({
          message: "Identification Doc must be url",
        }),
      notes: z
        .string({
          message: "Notes must be string",
        })
        .optional(),
      hasAgreed: z
        .boolean({
          message: "Has agreed is required",
        })
        .refine((value) => value, {
          message: "User must agree to the terms",
        }),
    },
    {
      message: "Body is required",
    }
  ),
});

type CreateTaxFilingRequest = z.infer<typeof createTaxFiling>;

const getTaxFilings = z.object({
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

type GetTaxFilingsRequest = z.infer<typeof getTaxFilings>;

const getTaxFilingById = z.object({
  params: z.object({
    filingId: z.string().refine(
      (val) => {
        return isValidObjectId(val);
      },
      {
        message: "Booking id is invalid",
      }
    ),
  }),
});

type GetTaxFilingByIdRequest = z.infer<typeof getTaxFilingById>;

const updateTaxFilingWorkflowById = z.object({
  params: z.object({
    filingId: z.string().refine(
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

type UpdateTaxFilingWorkflowByIdRequest = z.infer<
  typeof updateTaxFilingWorkflowById
>;

const updateTaxFilingPaymentById = z.object({
  params: z.object({
    filingId: z.string().refine(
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

type UpdateTaxFilingPaymentByIdRequest = z.infer<
  typeof updateTaxFilingPaymentById
>;

const createTaxExpertBooking = z.object({
  body: z.object(
    {
      firstName: z.string({ message: "First name is required" }).trim().min(2, {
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

      phone: z
        .string({ message: "Phone is required" })
        .regex(/^(?:\+?61|0)4\d{8}$/, {
          message: "Phone number is invalid",
        }),
      email: z
        .string({
          message: "Email is required",
        })
        .email({
          message: "Email is invalid",
        }),
      city: z
        .string({
          message: "City is required",
        })
        .trim()
        .min(2, {
          message: "City must be at least 2 characters long",
        }),
      state: z
        .string({
          message: "State is required",
        })
        .trim()
        .nonempty({
          message: "State must not be empty",
        }),
      notes: z
        .string({
          message: "Notes must be string",
        })
        .optional(),
      hasAgreed: z
        .boolean({
          message: "Has agreed is required",
        })
        .refine((value) => value, {
          message: "User must agree to the terms",
        }),
    },
    {
      message: "Body is required",
    }
  ),
});

type CreateTaxExpertBookingRequest = z.infer<typeof createTaxExpertBooking>;

const createTaxFilingCheckout = z.object({
  params: z.object({
    filingId: z.string().refine(
      (val) => {
        return isValidObjectId(val);
      },
      {
        message: "Filing id is invalid",
      }
    ),
  }),
  body: z.object({
    successUrl: z.string({
      message: "Success url is required",
    }),
    cancelUrl: z.string({
      message: "Cancel url is required",
    }),
  }),
});

type CreateTaxFilingCheckoutRequest = z.infer<typeof createTaxFilingCheckout>;

const getTaxExpertBookings = z.object({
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
    search: z.string().optional(),
    workflow_status: z.union([z.string(), z.array(z.string())]).optional(),
    payment_status: z.union([z.string(), z.array(z.string())]).optional(),
    fiscalYear: z.union([z.string(), z.array(z.string())]).optional(),
  }),
});

type GetTaxExpertBookingsRequest = z.infer<typeof getTaxExpertBookings>;

const getTaxExpertBookingById = z.object({
  params: z.object({
    expertBookingId: z.string().refine(
      (val) => {
        return isValidObjectId(val);
      },
      {
        message: "Booking id is invalid",
      }
    ),
  }),
});

type GetTaxExpertBookingByIdRequest = z.infer<typeof getTaxExpertBookingById>;

const updateTaxExpertBookingWorkflowById = z.object({
  params: z.object({
    expertBookingId: z.string().refine(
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

type UpdateTaxExpertBookingWorkflowByIdRequest = z.infer<
  typeof updateTaxExpertBookingWorkflowById
>;

const updateTaxExpertBookingPaymentById = z.object({
  params: z.object({
    expertBookingId: z.string().refine(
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

type UpdateTaxExpertBookingPaymentByIdRequest = z.infer<
  typeof updateTaxExpertBookingPaymentById
>;

const deleteTaxFilingById = z.object({
  params: z.object({
    taxFilingId: z.string().refine((val) => isValidObjectId(val), {
      message: "TaxFilingId is invalid",
    }),
  }),
});

type DeleteTaxFilingByIdRequest = z.infer<typeof deleteTaxFilingById>;

const deleteTaxExpertBookingById = z.object({
  params: z.object({
    taxExpertBookingId: z.string().refine((val) => isValidObjectId(val), {
      message: "TaxExpertBookingId is invalid",
    }),
  }),
});

type DeleteTaxExpertBookingByIdRequest = z.infer<typeof deleteTaxExpertBookingById>;

export {
  createTaxFiling,
  type CreateTaxFilingRequest,
  getTaxFilings,
  type GetTaxFilingsRequest,
  getTaxFilingById,
  type GetTaxFilingByIdRequest,
  updateTaxFilingWorkflowById,
  type UpdateTaxFilingWorkflowByIdRequest,
  updateTaxFilingPaymentById,
  type UpdateTaxFilingPaymentByIdRequest,
  createTaxExpertBooking,
  type CreateTaxExpertBookingRequest,
  createTaxFilingCheckout,
  type CreateTaxFilingCheckoutRequest,
  getTaxExpertBookings,
  type GetTaxExpertBookingsRequest,
  getTaxExpertBookingById,
  type GetTaxExpertBookingByIdRequest,
  updateTaxExpertBookingWorkflowById,
  type UpdateTaxExpertBookingWorkflowByIdRequest,
  updateTaxExpertBookingPaymentById,
  type UpdateTaxExpertBookingPaymentByIdRequest,
  deleteTaxFilingById,
  type DeleteTaxFilingByIdRequest,
  deleteTaxExpertBookingById,
  type DeleteTaxExpertBookingByIdRequest,
};
