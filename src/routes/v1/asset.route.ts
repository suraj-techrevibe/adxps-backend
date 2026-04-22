import express from "express";

import { upload, uploadImages } from "../../middlewares";
import { assetController } from "../../controllers";

const router = express.Router();

router
  .route("/upload")
  .post(upload.single("file"), assetController.uploadSingleAsset);

router
  .route("/upload-multiple")
  .post(uploadImages, assetController.uploadMultipleAssets);

export default router;
