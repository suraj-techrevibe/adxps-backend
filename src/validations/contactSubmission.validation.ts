import { z } from "zod";
import { isValidObjectId } from "mongoose";

import { BookingWorkflowStatusEnum } from "../lib/enums";

const createContactSubmission = z.object({
  body: z.object({
    module: z.enum(["CORE", "TRAVEL", "TAXATION", "CONSULT", "EVENT"], {
      message: "Module is invalid",
    }),
    firstName: z
      .string({ message: "First name is required" })
      .trim()
      .min(2, { message: "First name must be at least 2 characters" }),
    lastName: z
      .string({ message: "Last name is required" })
      .trim()
      .min(2, { message: "Last name must be at least 2 characters" }),
    email: z
      .string({ message: "Email is required" })
      .email({ message: "Email is invalid" }),
    phone: z
      .string({ message: "Phone is required" })
      .min(6, { message: "Phone must be at least 6 characters" }),
    purpose: z
      .string({ message: "Purpose is required" })
      .trim()
      .min(1, { message: "Purpose must not be empty" }),
    notes: z
      .string({ message: "Notes is required" })
      .trim()
      .min(1, { message: "Notes must not be empty" }),
  }),
});

type CreateContactSubmissionRequest = z.infer<typeof createContactSubmission>;

const getContactSubmissions = z.object({
  query: z.object({
    limit: z.coerce.number().optional(),
    page: z.coerce.number().optional(),
    sortBy: z.string().optional(),
    search: z.string().optional(),
    module: z.union([z.string(), z.array(z.string())]).optional(),
    workflow_status: z.union([z.string(), z.array(z.string())]).optional(),
    fiscalYear: z.union([z.string(), z.array(z.string())]).optional(),
  }),
});

type GetContactSubmissionsRequest = z.infer<typeof getContactSubmissions>;

const getContactSubmissionById = z.object({
  params: z.object({
    contactSubmissionId: z.string().refine(
      (val) => {
        return isValidObjectId(val);
      },
      { message: "Contact submission id is invalid" }
    ),
  }),
});

type GetContactSubmissionByIdRequest = z.infer<
  typeof getContactSubmissionById
>;

const updateContactSubmissionWorkflowById = z.object({
  params: z.object({
    contactSubmissionId: z.string().refine(
      (val) => {
        return isValidObjectId(val);
      },
      { message: "Contact submission id is invalid" }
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

type UpdateContactSubmissionWorkflowByIdRequest = z.infer<
  typeof updateContactSubmissionWorkflowById
>;

const deleteContactSubmissionById = z.object({
  params: z.object({
    contactSubmissionId: z.string().refine(
      (val) => {
        return isValidObjectId(val);
      },
      { message: "Contact submission id is invalid" }
    ),
  }),
});

type DeleteContactSubmissionByIdRequest = z.infer<
  typeof deleteContactSubmissionById
>;

export {
  createContactSubmission,
  type CreateContactSubmissionRequest,
  getContactSubmissions,
  type GetContactSubmissionsRequest,
  getContactSubmissionById,
  type GetContactSubmissionByIdRequest,
  updateContactSubmissionWorkflowById,
  type UpdateContactSubmissionWorkflowByIdRequest,
  deleteContactSubmissionById,
  type DeleteContactSubmissionByIdRequest,
};
