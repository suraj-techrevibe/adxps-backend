import httpStatus from "http-status";

import { faqModel } from "../models";
import { ContentScopeEnum } from "../lib/enums";
import { ApiError } from "../utils/apiError";

async function queryFaqs(
  filter: Record<string, unknown> = {},
  options: Record<string, unknown> = {}
) {
  return faqModel.paginate({ ...filter, isDeleted: { $ne: true } }, options);
}

async function getPublishedFaqs(scope?: ContentScopeEnum) {
  const faqs = await faqModel
    .find({
      ...(scope ? { scope } : {}),
      isPublished: true,
      isDeleted: { $ne: true },
    })
    .sort({ sortOrder: 1, createdAt: 1 })
    .lean();
  return faqs.map((faq) => ({
    ...faq,
    id: faq._id.toString(),
    _id: undefined,
  }));
}

async function getFaqById(id: string) {
  const faq = await faqModel.findOne({ _id: id, isDeleted: { $ne: true } });
  if (!faq) throw new ApiError(httpStatus.NOT_FOUND, "FAQ not found");
  return faq;
}

async function upsertFaq(
  scope: ContentScopeEnum,
  legacyId: string,
  payload: {
    question: string;
    answer: string;
    sortOrder?: number;
    isPublished?: boolean;
  }
) {
  return faqModel.findOneAndUpdate(
    { scope, legacyId, isDeleted: { $ne: true } },
    {
      $set: { scope, legacyId, ...payload, isDeleted: false },
      $setOnInsert: { sortOrder: payload.sortOrder ?? 0 },
    },
    { upsert: true, new: true }
  );
}

async function deleteFaq(id: string) {
  const faq = await getFaqById(id);
  faq.isDeleted = true;
  faq.deletedAt = new Date();
  await faq.save();
  return faq;
}

export { queryFaqs, getPublishedFaqs, getFaqById, upsertFaq, deleteFaq };
