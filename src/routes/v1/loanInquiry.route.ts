import express from "express";

import {
  authenticate,
  optionalAuthenticate,
  validate,
} from "../../middlewares";
import { UserRightEnum } from "../../lib/enums";
import { loanInquiryController } from "../../controllers";
import { loanInquiryValidation } from "../../validations";

const router = express.Router();

router
  .route("/")
  .get(
    authenticate(UserRightEnum.GET_LOAN_INQUIRIES),
    validate(loanInquiryValidation.getLoanInquiries),
    loanInquiryController.getLoanInquiries
  )
  .post(
    optionalAuthenticate(),
    validate(loanInquiryValidation.createLoanInquiry),
    loanInquiryController.createLoanInquiry
  );

router
  .route("/:loanInquiryId")
  .get(
    authenticate(UserRightEnum.GET_LOAN_INQUIRIES),
    validate(loanInquiryValidation.getLoanInquiryById),
    loanInquiryController.getLoanInquiryById
  )
  .delete(
    authenticate(UserRightEnum.MANAGE_LOAN_INQUIRIES),
    validate(loanInquiryValidation.deleteLoanInquiryById),
    loanInquiryController.deleteLoanInquiry
  );

router
  .route("/:loanInquiryId/workflow")
  .patch(
    authenticate(UserRightEnum.MANAGE_LOAN_INQUIRIES),
    validate(loanInquiryValidation.updateLoanInquiryWorkflowById),
    loanInquiryController.updateLoanInquiryWorkflowById
  );

export default router;
