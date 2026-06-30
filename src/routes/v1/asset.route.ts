import express from "express";

import { upload, uploadImages, validate } from "../../middlewares";
import { assetController } from "../../controllers";
import { assetValidation } from "../../validations";

const router = express.Router();

router
  .route("/upload")
  .post(upload.single("file"), assetController.uploadSingleAsset);

router
  .route("/upload-multiple")
  .post(uploadImages, assetController.uploadMultipleAssets);

router
  .route("/delete")
  .post(validate(assetValidation.deleteAsset), assetController.deleteAsset);

export default router;
