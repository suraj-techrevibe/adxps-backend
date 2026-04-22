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

async function uploadMultipleAssets(files: Express.Multer.File[] | undefined) {
  if (!files || files.length === 0) {
    throw new ApiError(
      httpStatus.BAD_REQUEST,
      "No files provided"
    );
  }

  if (files.length > 4) {
    throw new ApiError(
      httpStatus.BAD_REQUEST,
      "Maximum 4 files allowed"
    );
  }

  const assets = await Promise.all(
    files.map(async (file) => {
      const uploadedFile = await cloudinaryService.uploadFile(file);
      return assetModel.create({
        publicId: uploadedFile.public_id,
        bytes: uploadedFile.bytes,
        format: uploadedFile.format,
        resourceType: uploadedFile.resource_type,
        url: uploadedFile.secure_url,
        originalFilename: file.originalname,
      });
    })
  );

  return assets;
}

export { uploadSingleAsset, uploadMultipleAssets };
