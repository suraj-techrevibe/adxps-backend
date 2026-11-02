import { z } from "zod";
import { isValidObjectId } from "mongoose";

import { BookingWorkflowStatusEnum } from "../lib/enums";

const createKirtanSaanjhPartner = z.object({
  body: z.object({
    firstName: z
      .string({ message: "First name is required" })
      .trim()
      .min(1, { message: "First name must not be empty" }),
    organisationName: z
      .string({ message: "Organisation name is required" })
      .trim()
      .min(1, { message: "Organisation name must not be empty" }),
    email: z
      .string({ message: "Email is required" })
      .email({ message: "Email is invalid" }),
    organisationDetails: z
      .string({ message: "Organisation details are required" })
      .trim()
      .min(1, { message: "Organisation details must not be empty" }),
    website: z.string().url({ message: "Website must be a valid URL" }).optional().or(z.literal("")),
    partnerType: z
      .string({ message: "Partner type is required" })
      .trim()
      .min(1, { message: "Partner type must not be empty" }),
    interestMessage: z
      .string({ message: "Interest message is required" })
      .trim()
      .min(1, { message: "Interest message must not be empty" }),
    notes: z.string().trim().optional(),
  }),
});

type CreateKirtanSaanjhPartnerRequest = z.infer<
  typeof createKirtanSaanjhPartner
>;

const getKirtanSaanjhPartners = z.object({
  query: z.object({
    limit: z.coerce.number().optional(),
    page: z.coerce.number().optional(),
    sortBy: z.string().optional(),
    search: z.string().optional(),
    partnerType: z.string().optional(),
    workflow_status: z.union([z.string(), z.array(z.string())]).optional(),
    fiscalYear: z.union([z.string(), z.array(z.string())]).optional(),
  }),
});

type GetKirtanSaanjhPartnersRequest = z.infer<
  typeof getKirtanSaanjhPartners
>;

const getKirtanSaanjhPartnerById = z.object({
  params: z.object({
    partnerId: z.string().refine(
      (val) => isValidObjectId(val),
      { message: "Partner id is invalid" }
    ),
  }),
});

type GetKirtanSaanjhPartnerByIdRequest = z.infer<
  typeof getKirtanSaanjhPartnerById
>;

const updateKirtanSaanjhPartnerWorkflowById = z.object({
  params: z.object({
    partnerId: z.string().refine(
      (val) => isValidObjectId(val),
      { message: "Partner id is invalid" }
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

type UpdateKirtanSaanjhPartnerWorkflowByIdRequest = z.infer<
  typeof updateKirtanSaanjhPartnerWorkflowById
>;

const deleteKirtanSaanjhPartnerById = z.object({
  params: z.object({
    partnerId: z.string().refine(
      (val) => isValidObjectId(val),
      { message: "Partner id is invalid" }
    ),
  }),
});

type DeleteKirtanSaanjhPartnerByIdRequest = z.infer<
  typeof deleteKirtanSaanjhPartnerById
>;

export {
  createKirtanSaanjhPartner,
  type CreateKirtanSaanjhPartnerRequest,
  getKirtanSaanjhPartners,
  type GetKirtanSaanjhPartnersRequest,
  getKirtanSaanjhPartnerById,
  type GetKirtanSaanjhPartnerByIdRequest,
  updateKirtanSaanjhPartnerWorkflowById,
  type UpdateKirtanSaanjhPartnerWorkflowByIdRequest,
  deleteKirtanSaanjhPartnerById,
  type DeleteKirtanSaanjhPartnerByIdRequest,
};
