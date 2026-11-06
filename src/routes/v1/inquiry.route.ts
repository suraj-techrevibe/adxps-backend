import express from "express";

import { optionalAuthenticate, validate } from "../../middlewares";
import { inquiryController } from "../../controllers";
import { inquiryValidation } from "../../validations";

const router = express.Router();

router
  .route("/")
  .post(
    // Optional: a logged-in client's inquiry is attributed to their agent.
    optionalAuthenticate(),
    validate(inquiryValidation.dispatchGeneralInquiry),
    inquiryController.dispatchGeneralInquiry
  );

router
  .route("/mortgage-broker")
  .post(
    validate(inquiryValidation.dispatchMortgageBrokerInquiry),
    inquiryController.dispatchMortgageBrokerInquiry
  );

router
  .route("/travel")
  .post(
    validate(inquiryValidation.dispatchTravelInquiry),
    inquiryController.dispatchTravelInquiry
  );

router
  .route("/consult")
  .post(
    validate(inquiryValidation.dispatchConsultInquiry),
    inquiryController.dispatchConsultInquiry
  );

export default router;
