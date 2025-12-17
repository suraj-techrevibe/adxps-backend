import express from "express";

import { UserRightEnum } from "../../lib/enums";
import { taxationController } from "../../controllers";
import { taxationValidation } from "../../validations";
import { authenticate, validate } from "../../middlewares";

const router = express.Router();

router
  .route("/tax-filings")
  .get(
    authenticate(UserRightEnum.GET_TAX_FILINGS),
    validate(taxationValidation.getTaxFilings),
    taxationController.getTaxFilings
  )
  .post(
    validate(taxationValidation.createTaxFiling),
    taxationController.createTaxFiling
  );

router
  .route("/tax-filings/:taxFilingId")
  .get(
    authenticate(UserRightEnum.GET_TAX_FILINGS),
    validate(taxationValidation.getTaxFilingById),
    taxationController.getTaxFilingById
  );

router
  .route("/tax-filings/:taxFilingId/workflow")
  .patch(
    authenticate(UserRightEnum.MANAGE_TAX_FILINGS),
    validate(taxationValidation.updateTaxFilingWorkflowById),
    taxationController.updateTaxFilingWorkflowById
  );

router
  .route("/tax-filings/:taxFilingId/payment")
  .patch(
    authenticate(UserRightEnum.MANAGE_TAX_FILINGS),
    validate(taxationValidation.updateTaxFilingPaymentById),
    taxationController.updateTaxFilingPaymentById
  );

router
  .route("/expert-booking")
  .post(
    validate(taxationValidation.createTaxExpertBooking),
    taxationController.createTaxExpertBooking
  );

export default router;
