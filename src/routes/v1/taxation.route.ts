import express from "express";

import { validate } from "../../middlewares";
import { taxationController } from "../../controllers";
import { taxationValidation } from "../../validations";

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
