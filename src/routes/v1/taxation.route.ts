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

export default router;
