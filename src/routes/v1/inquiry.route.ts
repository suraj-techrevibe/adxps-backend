import express from "express";

import { validate } from "../../middlewares";
import { inquiryController } from "../../controllers";
import { inquiryValidation } from "../../validations";

const router = express.Router();

router
  .route("/")
  .post(
    validate(inquiryValidation.dispatchGeneralInquiry),
    inquiryController.dispatchGeneralInquiry
  );

router
  .route("/mortgage-broker")
  .post(
    validate(inquiryValidation.dispatchMortgageBrokerInquiry),
    inquiryController.dispatchMortgageBrokerInquiry
  );

export default router;
