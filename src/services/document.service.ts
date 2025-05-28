import httpStatus from "http-status";
import streamifier from "streamifier";
import { UploadApiResponse } from "cloudinary";

import { ApiError } from "../utils/apiError";
import { cloudinary } from "../utils/cloudinary";
import { documentModel } from "../models";

async function uploadDocumentToSpace(
  file: Express.Multer.File
): Promise<UploadApiResponse> {
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream((error, result) => {
      if (result) {
        resolve(result);
      } else {
        reject(error);
      }
    });
    streamifier.createReadStream(file.buffer).pipe(stream);
  });
}

async function saveFileToDb(
  file: Express.Multer.File,
  uploadedFile: UploadApiResponse
) {
  return await documentModel.create({
    publicId: uploadedFile.public_id,
    bytes: uploadedFile.bytes,
    format: uploadedFile.format,
    resourceType: uploadedFile.resource_type,
    url: uploadedFile.secure_url,
    originalFilename: file.originalname,
  });
}

async function uploadSingleDocument(file: Express.Multer.File | undefined) {
  if (!file) {
    throw new ApiError(
      httpStatus.INTERNAL_SERVER_ERROR,
      "Failed to upload file"
    );
  }

  const uploadedFile = await uploadDocumentToSpace(file);
  const savedFile = await saveFileToDb(file, uploadedFile);
  return savedFile;
}

export { uploadSingleDocument };
