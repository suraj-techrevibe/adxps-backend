import httpStatus from "http-status";

import { eventGalleryImageModel } from "../../models";
import { ApiError } from "../../utils/apiError";
import { eventValidation } from "../../validations";

async function addEventGalleryImage(
  payload: eventValidation.AddEventGalleryImageRequest["body"]
) {
  const isActive = payload.isActive ?? true;
  const existingCount = await eventGalleryImageModel.countDocuments({
    isActive,
    isDeleted: { $ne: true },
  });

  let targetRank: number;

  if (payload.rank !== undefined) {
    // Clamp to valid insertion range [1, existingCount+1]
    targetRank = Math.max(1, Math.min(payload.rank, existingCount + 1));
    // Push every image of the same visibility group at targetRank and beyond one slot down
    await eventGalleryImageModel.updateMany(
      { isActive, isDeleted: { $ne: true }, rank: { $gte: targetRank } },
      { $inc: { rank: 1 } }
    );
  } else {
    targetRank = existingCount + 1;
  }

  return await eventGalleryImageModel.create({
    url: payload.url,
    rank: targetRank,
    isActive,
  });
}

/**
 * Re-ranks the non-deleted gallery images so that each visibility group
 * (visible / hidden) keeps a contiguous 1-based rank sequence.
 */
async function compactEventGalleryImageRanks() {
  for (const isActive of [true, false]) {
    const images = await eventGalleryImageModel
      .find({ isActive, isDeleted: { $ne: true } })
      .sort({ rank: 1, createdAt: 1 });

    for (let i = 0; i < images.length; i++) {
      if (images[i].rank !== i + 1) {
        await eventGalleryImageModel.findByIdAndUpdate(images[i]._id, {
          rank: i + 1,
        });
      }
    }
  }
}

async function queryEventGalleryImages(
  filter: Record<string, unknown> = {},
  options: Record<string, unknown> = {}
) {
  filter.isDeleted = { $ne: true };
  return await eventGalleryImageModel.paginate(filter, options);
}

async function getPublicEventGalleryImages() {
  return await eventGalleryImageModel
    .find({ isActive: true, isDeleted: { $ne: true } })
    .select("-eventId -caption")
    .sort({ rank: 1, createdAt: 1 });
}

/**
 * Updates non-positional fields (url, caption, isActive) only.
 * Use reorderEventGalleryImageById to change an image's rank.
 */
async function updateEventGalleryImageById(
  imageId: string,
  payload: eventValidation.UpdateEventGalleryImageByIdRequest["body"]
) {
  const imageDoc = await eventGalleryImageModel.findById(imageId);

  if (!imageDoc) {
    throw new ApiError(httpStatus.NOT_FOUND, "Gallery image not found");
  }

  const setFields: Record<string, unknown> = {};
  if (payload.url !== undefined) setFields.url = payload.url;
  if (payload.isActive !== undefined) setFields.isActive = payload.isActive;

  await eventGalleryImageModel.findByIdAndUpdate(
    imageId,
    { $set: setFields, $unset: { eventId: "", caption: "" } },
    { new: true }
  );

  // Re-rank after visibility change so each visibility group stays contiguous
  if (payload.isActive === false) {
    await compactEventGalleryImageRanks();
  } else if (payload.isActive === true) {
    // Append the newly visible image at the end of visible images
    const activeCount = await eventGalleryImageModel.countDocuments({
      isActive: true,
      isDeleted: { $ne: true },
    });
    await eventGalleryImageModel.findByIdAndUpdate(imageId, {
      rank: activeCount,
    });
    await compactEventGalleryImageRanks();
  }

  return await eventGalleryImageModel.findById(imageId);
}

/**
 * Moves an image to newRank, shifting the images of the same visibility group
 * between the old and new positions in the appropriate direction to keep ranks
 * contiguous.
 *
 * Moving up   (newRank < currentRank): images in [newRank, currentRank-1] shift +1
 * Moving down (newRank > currentRank): images in [currentRank+1, newRank]  shift -1
 */
async function reorderEventGalleryImageById(imageId: string, newRank: number) {
  const imageDoc = await eventGalleryImageModel.findById(imageId);

  if (!imageDoc) {
    throw new ApiError(httpStatus.NOT_FOUND, "Gallery image not found");
  }

  const currentRank = imageDoc.rank;
  const groupCount = await eventGalleryImageModel.countDocuments({
    isActive: imageDoc.isActive,
    isDeleted: { $ne: true },
  });
  const clampedRank = Math.max(1, Math.min(newRank, groupCount));

  if (clampedRank === currentRank) {
    return imageDoc;
  }

  if (clampedRank < currentRank) {
    // Moving up: shift the images between [clampedRank, currentRank-1] down by 1
    await eventGalleryImageModel.updateMany(
      {
        isActive: imageDoc.isActive,
        isDeleted: { $ne: true },
        rank: { $gte: clampedRank, $lt: currentRank },
      },
      { $inc: { rank: 1 } }
    );
  } else {
    // Moving down: shift the images between [currentRank+1, clampedRank] up by 1
    await eventGalleryImageModel.updateMany(
      {
        isActive: imageDoc.isActive,
        isDeleted: { $ne: true },
        rank: { $gt: currentRank, $lte: clampedRank },
      },
      { $inc: { rank: -1 } }
    );
  }

  return await eventGalleryImageModel.findByIdAndUpdate(
    imageId,
    { rank: clampedRank },
    { new: true }
  );
}

/**
 * Persists the full display order of the visible gallery images in a single
 * bulk write: the first id becomes rank 1, the second rank 2, and so on.
 */
async function reorderEventGalleryImages(ids: string[]) {
  const images = await eventGalleryImageModel
    .find({ _id: { $in: ids }, isDeleted: { $ne: true } })
    .select("_id isActive");

  if (images.length !== ids.length) {
    throw new ApiError(
      httpStatus.BAD_REQUEST,
      "One or more gallery images were not found"
    );
  }

  const notVisible = images.filter((image) => !image.isActive);
  if (notVisible.length > 0) {
    throw new ApiError(
      httpStatus.BAD_REQUEST,
      "Only visible gallery images can be reordered"
    );
  }

  const bulkOperations = ids.map((id, index) => ({
    updateOne: {
      filter: { _id: id },
      update: { $set: { rank: index + 1 } },
    },
  }));

  await eventGalleryImageModel.bulkWrite(bulkOperations);

  return await eventGalleryImageModel
    .find({ isActive: true, isDeleted: { $ne: true } })
    .select("-eventId -caption")
    .sort({ rank: 1, createdAt: 1 });
}

/**
 * Deletes an image and closes the rank gap so remaining images stay
 * in a contiguous 1-based sequence.
 */
async function deleteEventGalleryImageById(imageId: string) {
  const imageDoc = await eventGalleryImageModel.findById(imageId);

  if (!imageDoc) {
    throw new ApiError(httpStatus.NOT_FOUND, "Gallery image not found");
  }

  imageDoc.isDeleted = true;
  imageDoc.deletedAt = new Date();
  imageDoc.rank = 0;
  await imageDoc.save();

  // Close the rank gap so the remaining images stay contiguous
  await compactEventGalleryImageRanks();
}


export {
  addEventGalleryImage,
  queryEventGalleryImages,
  getPublicEventGalleryImages,
  updateEventGalleryImageById,
  reorderEventGalleryImageById,
  reorderEventGalleryImages,
  deleteEventGalleryImageById,
};
