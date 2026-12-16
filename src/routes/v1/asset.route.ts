import express from "express";

import { uploadImage, uploadImages, validate } from "../../middlewares";
import { assetController } from "../../controllers";
import { assetValidation } from "../../validations";
import { createRateLimiter, defaultLimiter } from "../../middlewares/rateLimit.middleware";
import { authenticate } from "../../middlewares";
import { UserRightEnum } from "../../lib/enums";

const router = express.Router();

router
  .route("/upload")
  .post(authenticate(UserRightEnum.MANAGE_SITE_CONTENT), createRateLimiter(20, 15), uploadImage("file"), assetController.uploadSingleAsset);

router
  .route("/upload-multiple")
  .post(authenticate(UserRightEnum.MANAGE_SITE_CONTENT), createRateLimiter(10, 15), uploadImages, assetController.uploadMultipleAssets);

router
  .route("/delete")
  .post(authenticate(UserRightEnum.MANAGE_SITE_CONTENT), defaultLimiter, validate(assetValidation.deleteAsset), assetController.deleteAsset);

export default router;
