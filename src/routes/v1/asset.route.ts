import express from "express";

import { upload } from "../../middlewares";
import { assetController } from "../../controllers";

const router = express.Router();

router
  .route("/upload")
  .post(upload.single("file"), assetController.uploadSingleAsset);

export default router;
