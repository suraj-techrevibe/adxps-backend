import { z } from "zod";
import { isValidObjectId } from "mongoose";

import { KirtanSaanjhUpdateStatusEnum } from "../lib/enums";

const createKirtanSaanjhUpdate = z.object({
  body: z.object({
    title: z.string().trim().min(1, { message: "Title is required" }),
    body: z.string().trim().min(1, { message: "Body is required" }),
    tag: z.string().trim().min(1, { message: "Tag is required" }),
    image: z.string().nullable().optional(),
    externalUrl: z.string().nullable().optional(),
    status: z.nativeEnum(KirtanSaanjhUpdateStatusEnum).optional(),
    order: z.number().optional(),
  }),
});

type CreateKirtanSaanjhUpdateRequest = z.infer<
  typeof createKirtanSaanjhUpdate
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
    updateId: z.string().refine(
      (val) => isValidObjectId(val),
      { message: "Update id is invalid" }
    ),
  }),
});

type GetKirtanSaanjhUpdateByIdRequest = z.infer<
  typeof getKirtanSaanjhUpdateById
>;

const updateKirtanSaanjhUpdate = z.object({
  params: z.object({
    updateId: z.string().refine(
      (val) => isValidObjectId(val),
      { message: "Update id is invalid" }
    ),
  }),
  body: z.object({
    title: z.string().trim().optional(),
    body: z.string().trim().optional(),
    tag: z.string().trim().optional(),
    image: z.string().nullable().optional(),
    externalUrl: z.string().nullable().optional(),
    status: z.nativeEnum(KirtanSaanjhUpdateStatusEnum).optional(),
    order: z.number().optional(),
  }),
});

type UpdateKirtanSaanjhUpdateRequest = z.infer<
  typeof updateKirtanSaanjhUpdate
>;

const deleteKirtanSaanjhUpdateById = z.object({
  params: z.object({
    updateId: z.string().refine(
      (val) => isValidObjectId(val),
      { message: "Update id is invalid" }
    ),
  }),
});

type DeleteKirtanSaanjhUpdateByIdRequest = z.infer<
  typeof deleteKirtanSaanjhUpdateById
>;

export {
  createKirtanSaanjhUpdate,
  type CreateKirtanSaanjhUpdateRequest,
  getKirtanSaanjhUpdates,
  type GetKirtanSaanjhUpdatesRequest,
  getKirtanSaanjhUpdateById,
  type GetKirtanSaanjhUpdateByIdRequest,
  updateKirtanSaanjhUpdate,
  type UpdateKirtanSaanjhUpdateRequest,
  deleteKirtanSaanjhUpdateById,
  type DeleteKirtanSaanjhUpdateByIdRequest,
};
