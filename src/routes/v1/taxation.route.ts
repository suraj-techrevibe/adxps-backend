import express from "express";

import { UserRightEnum } from "../../lib/enums";
import { taxationController } from "../../controllers";
import { taxationValidation } from "../../validations";
import { authenticate, validate } from "../../middlewares";

const router = express.Router();

router
  .route("/filings")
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
  .route("/filings/:filingId")
  .get(
    authenticate(UserRightEnum.GET_TAX_FILINGS),
    validate(taxationValidation.getTaxFilingById),
    taxationController.getTaxFilingById
  );

router
  .route("/filings/:filingId/workflow")
  .patch(
    authenticate(UserRightEnum.MANAGE_TAX_FILINGS),
    validate(taxationValidation.updateTaxFilingWorkflowById),
    taxationController.updateTaxFilingWorkflowById
  );

router
  .route("/filings/:filingId/payment")
  .patch(
    authenticate(UserRightEnum.MANAGE_TAX_FILINGS),
    validate(taxationValidation.updateTaxFilingPaymentById),
    taxationController.updateTaxFilingPaymentById
  );

router
  .route("/expert-bookings")
  .get(
    authenticate(UserRightEnum.GET_TAX_EXPERT_BOOKINGS),
    validate(taxationValidation.getTaxExpertBookings),
    taxationController.getTaxExpertBookings
  )
  .post(
    validate(taxationValidation.createTaxExpertBooking),
    taxationController.createTaxExpertBooking
  );

router
  .route("/expert-bookings/:expertBookingId")
  .get(
    authenticate(UserRightEnum.GET_TAX_EXPERT_BOOKINGS),
    validate(taxationValidation.getTaxExpertBookingById),
    taxationController.getTaxExpertBookingById
  );

router
  .route("/expert-bookings/:expertBookingId/workflow")
  .patch(
    authenticate(UserRightEnum.MANAGE_TAX_EXPERT_BOOKINGS),
    validate(taxationValidation.updateTaxExpertBookingWorkflowById),
    taxationController.updateTaxExpertBookingWorkflowById
  );

router
  .route("/expert-bookings/:expertBookingId/payment")
  .patch(
    authenticate(UserRightEnum.MANAGE_TAX_EXPERT_BOOKINGS),
    validate(taxationValidation.updateTaxExpertBookingPaymentById),
    taxationController.updateTaxExpertBookingPaymentById
  );

export default router;
