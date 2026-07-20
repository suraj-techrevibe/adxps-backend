import { z } from "zod";
import { isValidObjectId } from "mongoose";

import {
  BookingPaymentStatusEnum,
  BookingWorkflowStatusEnum,
} from "../lib/enums";

const createLoanInquiry = z.object({
  body: z.object({
    source: z.enum(["consultation", "loan_category"], {
      message: "Source must be either 'consultation' or 'loan_category'",
    }),
    loanType: z
      .string({
        message: "Loan type must be string",
      })
      .optional(),
    loanAmount: z
      .number({
        message: "Loan amount must be number",
      })
      .optional(),
    name: z
      .string({ message: "Name is required" })
      .trim()
      .min(2, { message: "Name must be at least 2 characters long" }),
    email: z
      .string({ message: "Email is required" })
      .email({ message: "Email is invalid" }),
    phone: z
      .string({ message: "Phone is required" })
      .min(6, { message: "Phone number must be at least 6 characters" }),
  }),
});

type CreateLoanInquiryRequest = z.infer<typeof createLoanInquiry>;

const getLoanInquiries = z.object({
  query: z.object({
    limit: z.coerce.number().optional(),
    page: z.coerce.number().optional(),
    sortBy: z.string().optional(),
    search: z.string().optional(),
    name: z.string().optional(),
    source: z.union([z.string(), z.array(z.string())]).optional(),
    loanType: z.union([z.string(), z.array(z.string())]).optional(),
    workflow_status: z.union([z.string(), z.array(z.string())]).optional(),
    fiscalYear: z.union([z.string(), z.array(z.string())]).optional(),
  }),
});

type GetLoanInquiriesRequest = z.infer<typeof getLoanInquiries>;

const getLoanInquiryById = z.object({
  params: z.object({
    loanInquiryId: z.string().refine(
      (val) => {
        return isValidObjectId(val);
      },
      { message: "Loan inquiry id is invalid" }
    ),
  }),
});

type GetLoanInquiryByIdRequest = z.infer<typeof getLoanInquiryById>;

const updateLoanInquiryWorkflowById = z.object({
  params: z.object({
    loanInquiryId: z.string().refine(
      (val) => {
        return isValidObjectId(val);
      },
      { message: "Loan inquiry id is invalid" }
    ),
  }),
  body: z.object({
    status: z
      .nativeEnum(BookingWorkflowStatusEnum, {
        invalid_type_error: "Status is invalid",
      })
      .optional(),
    adminNotes: z
      .string({ invalid_type_error: "Admin notes must be string" })
      .nullable()
      .optional(),
  }),
});

type UpdateLoanInquiryWorkflowByIdRequest = z.infer<
  typeof updateLoanInquiryWorkflowById
>;

const deleteLoanInquiryById = z.object({
  params: z.object({
    loanInquiryId: z.string().refine((val) => isValidObjectId(val), {
      message: "LoanInquiryId is invalid",
    }),
  }),
});

type DeleteLoanInquiryByIdRequest = z.infer<typeof deleteLoanInquiryById>;

export {
  createLoanInquiry,
  type CreateLoanInquiryRequest,
  getLoanInquiries,
  type GetLoanInquiriesRequest,
  getLoanInquiryById,
  type GetLoanInquiryByIdRequest,
  updateLoanInquiryWorkflowById,
  type UpdateLoanInquiryWorkflowByIdRequest,
  deleteLoanInquiryById,
  type DeleteLoanInquiryByIdRequest,
};
