import httpStatus from "http-status";

import { assetModel } from "../models";
import { ApiError } from "../utils/apiError";
import * as cloudinaryService from "./cloudinary.service";

async function uploadSingleAsset(file: Express.Multer.File | undefined) {
  if (!file) {
    throw new ApiError(
      httpStatus.INTERNAL_SERVER_ERROR,
      "Failed to upload file"
    );
  }

  const uploadedFile = await cloudinaryService.uploadFile(file);

  const asset = await assetModel.create({
    publicId: uploadedFile.public_id,
    bytes: uploadedFile.bytes,
    format: uploadedFile.format,
    resourceType: uploadedFile.resource_type,
    url: uploadedFile.secure_url,
    originalFilename: file.originalname,
  });
  return asset;
}

export { uploadSingleAsset };
