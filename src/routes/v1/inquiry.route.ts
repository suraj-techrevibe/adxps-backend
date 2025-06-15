import express from "express";

import { inquiryController } from "../../controllers";
import { inquiryValidation } from "../../validations";
import { validate } from "../../middlewares/validate.middleware";

const router = express.Router();

router
  .route("/")
  .post(
    validate(inquiryValidation.dispatchInquiry),
    inquiryController.dispatchInquiry
  );

export default router;
