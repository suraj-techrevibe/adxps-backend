import multer from "multer";
import express from "express";

const storage = multer.memoryStorage();

function fileFilter(
  req: express.Request,
  file: Express.Multer.File,
  cb: multer.FileFilterCallback
) {
  const acceptableExtensions = ["image/png", "image/jpg", "image/jpeg"];
  const maxFileSize = 2 * 1024 * 1024;

  if (!acceptableExtensions.includes(file.mimetype)) {
    return cb(new Error("Invalid Format!"));
  }

  const fileSize = parseInt(req.headers["content-length"] as string);
  if (fileSize > maxFileSize) {
    return cb(new Error("File size is large!"));
  }

  return cb(null, true);
}

const upload = multer({
  storage,
  fileFilter,
});

const uploadImages = upload.array("files", 4);

export { upload, uploadImages };
