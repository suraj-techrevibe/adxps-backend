import express from "express";

import {
  authenticate,
  optionalAuthenticate,
  validate,
} from "../../middlewares";
import { UserRightEnum } from "../../lib/enums";
import { taxationController } from "../../controllers";
import { taxationValidation } from "../../validations";
import loanInquiryRoute from "./loanInquiry.route";
import { createRateLimiter } from "../../middlewares/rateLimit.middleware";

const router = express.Router();

router
  .route("/filings")
  .get(
    authenticate(UserRightEnum.GET_TAX_FILINGS),
    validate(taxationValidation.getTaxFilings),
    taxationController.getTaxFilings
  )
  .post(
    optionalAuthenticate(),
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
  .route("/filings/:filingId/checkout")
  .post(
    createRateLimiter(10, 15),
    optionalAuthenticate(),
    validate(taxationValidation.createTaxFilingCheckout),
    taxationController.createTaxFilingCheckout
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
  .route("/filings/:taxFilingId")
  .delete(
    authenticate(UserRightEnum.MANAGE_TAX_FILINGS),
    validate(taxationValidation.deleteTaxFilingById),
    taxationController.deleteTaxFiling
  );

router
  .route("/expert-bookings")
  .get(
    authenticate(UserRightEnum.GET_TAX_EXPERT_BOOKINGS),
    validate(taxationValidation.getTaxExpertBookings),
    taxationController.getTaxExpertBookings
  )
  .post(
    optionalAuthenticate(),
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

router
  .route("/expert-bookings/:taxExpertBookingId")
  .delete(
    authenticate(UserRightEnum.MANAGE_TAX_EXPERT_BOOKINGS),
    validate(taxationValidation.deleteTaxExpertBookingById),
    taxationController.deleteTaxExpertBooking
  );

router.use("/loan-inquiries", loanInquiryRoute);

export default router;
