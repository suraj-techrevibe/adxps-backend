import express from "express";

import { upload } from "../../middlewares";
import { documentController } from "../../controllers";

const router = express.Router();

router
  .route("/upload")
  .post(upload.single("file"), documentController.uploadSingleDocument);

export default router;
