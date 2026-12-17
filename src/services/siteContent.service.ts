import httpStatus from "http-status";

import { ApiError } from "../utils/apiError";
import { siteContentModel } from "../models";
import { ContentScopeEnum, SiteContentTypeEnum } from "../lib/enums";

async function getPublishedByScopeAndType(
  scope: ContentScopeEnum,
  type: SiteContentTypeEnum
) {
  const doc = await siteContentModel.findOne({
    scope,
    type,
    isPublished: true,
    isDeleted: { $ne: true },
  });

  if (!doc) {
    throw new ApiError(
      httpStatus.NOT_FOUND,
      "Published content not found for this scope and type"
    );
  }

  return doc;
}

async function getByScopeAndType(
  scope: ContentScopeEnum,
  type: SiteContentTypeEnum
) {
  const doc = await siteContentModel.findOne({
    scope,
    type,
    isDeleted: { $ne: true },
  });

  if (!doc) {
    throw new ApiError(
      httpStatus.NOT_FOUND,
      "Content not found for this scope and type"
    );
  }

  return doc;
}

async function queryContents(
  filter: Record<string, unknown> = {},
  options: Record<string, unknown> = {}
) {
  filter.isDeleted = { $ne: true };
  return await siteContentModel.paginate(filter, options);
}

interface UpsertSiteContentPayload {
  title: string;
  slug: string;
  body: string;
  effectiveDate?: string;
  isPublished?: boolean;
}

async function upsertContent(
  scope: ContentScopeEnum,
  type: SiteContentTypeEnum,
  payload: UpsertSiteContentPayload
) {
  const doc = await siteContentModel.findOneAndUpdate(
    { scope, type, isDeleted: { $ne: true } },
    {
      $set: {
        title: payload.title,
        slug: payload.slug,
        body: payload.body,
        effectiveDate: payload.effectiveDate,
        isPublished: payload.isPublished ?? true,
        scope,
        type,
      },
      $setOnInsert: { isDeleted: false },
    },
    { upsert: true, new: true }
  );

  return doc;
}

async function softDeleteByScopeAndType(
  scope: ContentScopeEnum,
  type: SiteContentTypeEnum
) {
  const doc = await siteContentModel.findOne({
    scope,
    type,
    isDeleted: { $ne: true },
  });

  if (!doc) {
    throw new ApiError(
      httpStatus.NOT_FOUND,
      "Content not found for this scope and type"
    );
  }

  doc.isDeleted = true;
  doc.deletedAt = new Date();
  await doc.save();
  return doc;
}

export {
  getPublishedByScopeAndType,
  getByScopeAndType,
  queryContents,
  upsertContent,
  softDeleteByScopeAndType,
};
