import type { RequestHandler } from "express";
import httpStatus from "http-status";
import multer from "multer";

import { ApiError } from "../utils/apiError";

const MAX_FILE_BYTES = 10 * 1024 * 1024;
const PNG_SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const JPEG_SIGNATURE = Buffer.from([0xff, 0xd8, 0xff]);
const PDF_SIGNATURE = Buffer.from("%PDF-");

function fileSignature(mimeType: string, allowPdf = false) {
  if (mimeType === "image/png") return PNG_SIGNATURE;
  if (mimeType === "image/jpeg" || mimeType === "image/jpg") return JPEG_SIGNATURE;
  if (allowPdf && mimeType === "application/pdf") return PDF_SIGNATURE;
  return undefined;
}

function imageParser(files: number, allowPdf = false) {
  return multer({
    storage: multer.memoryStorage(),
    // Busboy signals the limit when it is reached, so allow exactly 2 MiB.
    limits: { fileSize: MAX_FILE_BYTES + 1, files, fields: 0, parts: files + 1 },
    fileFilter: (_req, file, callback) => {
      if (!fileSignature(file.mimetype, allowPdf)) {
        return callback(new ApiError(httpStatus.UNSUPPORTED_MEDIA_TYPE, allowPdf ? "Upload a PNG, JPEG, or PDF file" : "Upload a PNG or JPEG image"));
      }
      callback(null, true);
    },
  });
}

function validateImages(parse: RequestHandler, allowPdf = false): RequestHandler {
  return (req, res, next) => {
    const oversizedImage = () =>
      new ApiError(httpStatus.REQUEST_ENTITY_TOO_LARGE, "Files must be 10 MiB or smaller");
    parse(req, res, (error) => {
      if (error instanceof ApiError) return next(error);
      if (error instanceof multer.MulterError && error.code === "LIMIT_FILE_SIZE") {
        return next(oversizedImage());
      }
      if (error) {
        return next(new ApiError(httpStatus.BAD_REQUEST, "Invalid multipart image upload"));
      }

      const files = req.file ? [req.file] : req.files;
      if (!Array.isArray(files) || files.length === 0) {
        return next(new ApiError(httpStatus.BAD_REQUEST, "No image provided"));
      }
      for (const file of files) {
        if (file.size > MAX_FILE_BYTES) return next(oversizedImage());
        const signature = fileSignature(file.mimetype, allowPdf);
        if (!signature || !file.buffer.subarray(0, signature.length).equals(signature)) {
          return next(new ApiError(httpStatus.UNSUPPORTED_MEDIA_TYPE, "File content does not match its file type"));
        }
      }
      next();
    });
  };
}

const uploadImage = (field: "file" | "avatar") =>
  validateImages(imageParser(1, field === "file").single(field), field === "file");
const uploadImages = validateImages(imageParser(4).array("files", 4));

export { uploadImage, uploadImages };
