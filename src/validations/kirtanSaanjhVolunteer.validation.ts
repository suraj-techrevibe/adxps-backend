import { z } from "zod";
import { isValidObjectId } from "mongoose";
import { isValidPhoneNumber } from "libphonenumber-js";

import { BookingWorkflowStatusEnum } from "../lib/enums";

const createKirtanSaanjhVolunteer = z.object({
  body: z.object({
    firstName: z
      .string({ message: "First name is required" })
      .trim()
      .min(1, { message: "First name must not be empty" }),
    contactNumber: z
      .string({ message: "Contact number is required" })
      .refine((value) => isValidPhoneNumber(value), {
        message: "Phone number is invalid",
      }),
    email: z
      .string({ message: "Email is required" })
      .email({ message: "Email is invalid" }),
    helpArea: z
      .string({ message: "Help area is required" })
      .trim()
      .min(1, { message: "Help area must not be empty" }),
    notes: z.string().trim().optional(),
  }),
});

type CreateKirtanSaanjhVolunteerRequest = z.infer<
  typeof createKirtanSaanjhVolunteer
>;

const getKirtanSaanjhVolunteers = z.object({
  query: z.object({
    limit: z.coerce.number().optional(),
    page: z.coerce.number().optional(),
    sortBy: z.string().optional(),
    search: z.string().optional(),
    helpArea: z.string().optional(),
    workflow_status: z.union([z.string(), z.array(z.string())]).optional(),
    fiscalYear: z.union([z.string(), z.array(z.string())]).optional(),
  }),
});

type GetKirtanSaanjhVolunteersRequest = z.infer<
  typeof getKirtanSaanjhVolunteers
>;

const getKirtanSaanjhVolunteerById = z.object({
  params: z.object({
    volunteerId: z.string().refine(
      (val) => isValidObjectId(val),
      { message: "Volunteer id is invalid" }
    ),
  }),
});

type GetKirtanSaanjhVolunteerByIdRequest = z.infer<
  typeof getKirtanSaanjhVolunteerById
>;

const updateKirtanSaanjhVolunteerWorkflowById = z.object({
  params: z.object({
    volunteerId: z.string().refine(
      (val) => isValidObjectId(val),
      { message: "Volunteer id is invalid" }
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

type UpdateKirtanSaanjhVolunteerWorkflowByIdRequest = z.infer<
  typeof updateKirtanSaanjhVolunteerWorkflowById
>;

const deleteKirtanSaanjhVolunteerById = z.object({
  params: z.object({
    volunteerId: z.string().refine(
      (val) => isValidObjectId(val),
      { message: "Volunteer id is invalid" }
    ),
  }),
});

type DeleteKirtanSaanjhVolunteerByIdRequest = z.infer<
  typeof deleteKirtanSaanjhVolunteerById
>;

export {
  createKirtanSaanjhVolunteer,
  type CreateKirtanSaanjhVolunteerRequest,
  getKirtanSaanjhVolunteers,
  type GetKirtanSaanjhVolunteersRequest,
  getKirtanSaanjhVolunteerById,
  type GetKirtanSaanjhVolunteerByIdRequest,
  updateKirtanSaanjhVolunteerWorkflowById,
  type UpdateKirtanSaanjhVolunteerWorkflowByIdRequest,
  deleteKirtanSaanjhVolunteerById,
  type DeleteKirtanSaanjhVolunteerByIdRequest,
};
