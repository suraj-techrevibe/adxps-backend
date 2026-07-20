import { z } from "zod";
import { isValidObjectId } from "mongoose";
import { KirtanSaanjhUpdateStatusEnum } from "../models/kirtanSaanjhUpdate.model";

const createKirtanSaanjhUpdate = z.object({
  body: z.object({
    title: z.string({ message: "Title is required" }).trim().min(1),
    body: z.string({ message: "Body is required" }).trim().min(1),
    tag: z.string().trim().optional().default(""),
    image: z.string().trim().optional().nullable().default(null),
    externalUrl: z.string().trim().optional().nullable().default(null),
    status: z
      .nativeEnum(KirtanSaanjhUpdateStatusEnum)
      .optional()
      .default(KirtanSaanjhUpdateStatusEnum.DRAFT),
    order: z.coerce.number().optional().default(0),
  }),
});
type CreateKirtanSaanjhUpdateRequest = z.infer<
  typeof createKirtanSaanjhUpdate
>;

const updateKirtanSaanjhUpdate = z.object({
  body: z.object({
    title: z.string().trim().min(1).optional(),
    body: z.string().trim().min(1).optional(),
    tag: z.string().trim().optional(),
    image: z.string().trim().optional().nullable(),
    externalUrl: z.string().trim().optional().nullable(),
    status: z.nativeEnum(KirtanSaanjhUpdateStatusEnum).optional(),
    order: z.coerce.number().optional(),
  }),
  params: z.object({
    updateId: z
      .string()
      .refine((val) => isValidObjectId(val), { message: "Update id is invalid" }),
  }),
});
type UpdateKirtanSaanjhUpdateRequest = z.infer<
  typeof updateKirtanSaanjhUpdate
>;

const getKirtanSaanjhUpdates = z.object({
  query: z.object({
    limit: z.coerce.number().optional(),
    page: z.coerce.number().optional(),
    sortBy: z.string().optional(),
    status: z.string().optional(),
  }),
});
type GetKirtanSaanjhUpdatesRequest = z.infer<
  typeof getKirtanSaanjhUpdates
>;

const getKirtanSaanjhUpdateById = z.object({
  params: z.object({
    updateId: z
      .string()
      .refine((val) => isValidObjectId(val), { message: "Update id is invalid" }),
  }),
});
type GetKirtanSaanjhUpdateByIdRequest = z.infer<
  typeof getKirtanSaanjhUpdateById
>;

const deleteKirtanSaanjhUpdateById = z.object({
  params: z.object({
    updateId: z
      .string()
      .refine((val) => isValidObjectId(val), { message: "Update id is invalid" }),
  }),
});
type DeleteKirtanSaanjhUpdateByIdRequest = z.infer<
  typeof deleteKirtanSaanjhUpdateById
>;

export {
  createKirtanSaanjhUpdate,
  type CreateKirtanSaanjhUpdateRequest,
  updateKirtanSaanjhUpdate,
  type UpdateKirtanSaanjhUpdateRequest,
  getKirtanSaanjhUpdates,
  type GetKirtanSaanjhUpdatesRequest,
  getKirtanSaanjhUpdateById,
  type GetKirtanSaanjhUpdateByIdRequest,
  deleteKirtanSaanjhUpdateById,
  type DeleteKirtanSaanjhUpdateByIdRequest,
};
