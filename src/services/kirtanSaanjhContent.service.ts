import httpStatus from "http-status";

import { ApiError } from "../utils/apiError";
import { kirtanSaanjhContentModel } from "../models";
import { KirtanSaanjhContentSectionEnum } from "../lib/enums";

async function getContentBySection(sectionId: string) {
  const doc = await kirtanSaanjhContentModel.findOne({
    section: sectionId,
    isDeleted: { $ne: true },
  });

  if (!doc) {
    throw new ApiError(httpStatus.NOT_FOUND, "Content not found for this section");
  }

  return doc;
}

async function upsertContent(
  sectionId: string,
  data: Record<string, unknown>
) {
  const doc = await kirtanSaanjhContentModel.findOneAndUpdate(
    { section: sectionId },
    {
      $set: {
        data,
        section: sectionId,
        isDeleted: false,
        deletedAt: null,
      },
      $setOnInsert: { isDeleted: false },
    },
    { upsert: true, new: true }
  );

  return doc;
}

async function queryContents(
  filter: Record<string, any> = {},
  options: Record<string, any> = {}
) {
  filter.isDeleted = { $ne: true };
  return await kirtanSaanjhContentModel.paginate(filter, options);
}

async function deleteContentBySection(sectionId: string) {
  const doc = await kirtanSaanjhContentModel.findOne({
    section: sectionId,
    isDeleted: { $ne: true },
  });

  if (!doc) {
    throw new ApiError(httpStatus.NOT_FOUND, "Content not found for this section");
  }

  doc.isDeleted = true;
  doc.deletedAt = new Date();
  await doc.save();
  return doc;
}

export {
  getContentBySection,
  upsertContent,
  queryContents,
  deleteContentBySection,
};
