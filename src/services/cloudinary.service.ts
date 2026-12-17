import streamifier from "streamifier";
import { UploadApiResponse } from "cloudinary";

import { cloudinary } from "../utils/cloudinary";

async function uploadFile(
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

async function uploadBase64Image(
  base64DataUrl: string,
  publicId: string
): Promise<UploadApiResponse> {
  return new Promise((resolve, reject) => {
    const uploadStream = cloudinary.uploader.upload_stream(
      {
        folder: "event-tickets",
        public_id: publicId,
        overwrite: true,
        resource_type: "image",
        format: "png",
      },
      (error, result) => {
        if (result) {
          resolve(result);
        } else {
          reject(error);
        }
      }
    );

    const base64Data = base64DataUrl.replace(/^data:image\/\w+;base64,/, "");

    const buffer = Buffer.from(base64Data, "base64");
    streamifier.createReadStream(buffer).pipe(uploadStream);
  });
}

async function deleteFile(publicId: string): Promise<unknown> {
  return new Promise((resolve, reject) => {
    cloudinary.uploader.destroy(publicId, (error, result) => {
      if (result) {
        resolve(result);
      } else {
        reject(error);
      }
    });
  });
}

export { uploadFile, uploadBase64Image, deleteFile };
