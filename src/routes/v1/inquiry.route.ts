import express from "express";

import { validate } from "../../middlewares";
import { inquiryController } from "../../controllers";
import { inquiryValidation } from "../../validations";

const router = express.Router();

router
  .route("/")
  .post(
    validate(inquiryValidation.dispatchInquiry),
    inquiryController.dispatchInquiry
  );

export default router;
