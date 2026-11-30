import { z } from "zod";

import { ContentScopeEnum } from "../lib/enums";

const scopeSchema = z.nativeEnum(ContentScopeEnum);

const listFaqs = z.object({
  query: z.object({
    scope: scopeSchema.optional(),
    isPublished: z.coerce.boolean().optional(),
    keywords: z.string().optional(),
    sortBy: z.string().optional(),
    limit: z.coerce.number().int().positive().max(100).optional(),
    page: z.coerce.number().int().positive().optional(),
  }),
});

const getFaq = z.object({ params: z.object({ faqId: z.string().min(1) }) });

const upsertFaq = z.object({
  params: z.object({ scope: scopeSchema, legacyId: z.string().min(1) }),
  body: z.object({
    question: z.string().min(1),
    answer: z.string().min(1),
    sortOrder: z.number().int().nonnegative().optional(),
    isPublished: z.boolean().optional(),
  }),
});

const getPublicFaqs = z.object({
  params: z.object({ scope: scopeSchema.optional() }),
});

export { listFaqs, getFaq, upsertFaq, getPublicFaqs };
