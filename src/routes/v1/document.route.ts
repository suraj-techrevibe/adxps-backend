import express from "express";

import { documentController } from "../../controllers";
import { upload } from "../../middlewares";

const router = express.Router();

router
  .route("/upload")
  .post(upload.single("file"), documentController.uploadSingleDocument);

export default router;
