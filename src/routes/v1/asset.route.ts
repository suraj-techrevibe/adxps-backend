import express from "express";

import { uploadImage, uploadImages, validate } from "../../middlewares";
import { assetController } from "../../controllers";
import { assetValidation } from "../../validations";
import { createRateLimiter, defaultLimiter } from "../../middlewares/rateLimit.middleware";

const router = express.Router();

router
  .route("/upload")
  .post(createRateLimiter(20, 15), uploadImage("file"), assetController.uploadSingleAsset);

router
  .route("/upload-multiple")
  .post(createRateLimiter(10, 15), uploadImages, assetController.uploadMultipleAssets);

router
  .route("/delete")
  .post(defaultLimiter, validate(assetValidation.deleteAsset), assetController.deleteAsset);

export default router;
