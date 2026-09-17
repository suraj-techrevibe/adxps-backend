import { z } from "zod";

import { ContentScopeEnum, SiteContentTypeEnum } from "../lib/enums";

const scopeSchema = z.nativeEnum(ContentScopeEnum, {
  invalid_type_error: "Invalid scope",
});

const typeSchema = z.nativeEnum(SiteContentTypeEnum, {
  invalid_type_error: "Invalid content type",
});

const getPublicContent = z.object({
  params: z.object({
    scope: scopeSchema,
    type: typeSchema,
  }),
});

type GetPublicContentRequest = z.infer<typeof getPublicContent>;

const getSiteContentByScopeType = z.object({
  params: z.object({
    scope: scopeSchema,
    type: typeSchema,
  }),
});

type GetSiteContentByScopeTypeRequest = z.infer<
  typeof getSiteContentByScopeType
>;

const listSiteContents = z.object({
  query: z.object({
    scope: scopeSchema.optional(),
    type: typeSchema.optional(),
    isPublished: z.coerce.boolean().optional(),
    sortBy: z.string().optional(),
    limit: z.coerce.number().int().positive().max(100).optional(),
    page: z.coerce.number().int().positive().optional(),
  }),
});

type ListSiteContentsRequest = z.infer<typeof listSiteContents>;

const upsertSiteContent = z.object({
  params: z.object({
    scope: scopeSchema,
    type: typeSchema,
  }),
  body: z.object({
    title: z.string().min(1, "Title is required"),
    slug: z.string().min(1, "Slug is required"),
    body: z.string(),
    effectiveDate: z.string().optional(),
    isPublished: z.boolean().optional(),
  }),
});

type UpsertSiteContentRequest = z.infer<typeof upsertSiteContent>;

export {
  getPublicContent,
  type GetPublicContentRequest,
  getSiteContentByScopeType,
  type GetSiteContentByScopeTypeRequest,
  listSiteContents,
  type ListSiteContentsRequest,
  upsertSiteContent,
  type UpsertSiteContentRequest,
};
