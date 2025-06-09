import express from "express";

import { taxationController } from "../../controllers";
import { taxationValidation } from "../../validations";
import { validate } from "../../middlewares/validate.middleware";

const router = express.Router();

router
  .route("/tax-filing")
  .post(
    validate(taxationValidation.createTaxFiling),
    taxationController.createTaxFiling
  );

router
  .route("/expert-booking")
  .post(
    validate(taxationValidation.createTaxExpertBooking),
    taxationController.createTaxExpertBooking
  );

export default router;
