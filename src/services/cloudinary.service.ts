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

export { uploadFile };
