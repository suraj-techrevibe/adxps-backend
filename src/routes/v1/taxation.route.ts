import express from "express";

import { taxationController } from "../../controllers";
import { taxationValidation } from "../../validations";
import { validate } from "../../middlewares/validate.middleware";

const router = express.Router();

router
  .route("/")
  .post(
    validate(taxationValidation.createTaxation),
    taxationController.createTaxation
  );

export default router;
