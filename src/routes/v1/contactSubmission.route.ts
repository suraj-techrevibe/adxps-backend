import express from "express";

import {
  authenticate,
  optionalAuthenticate,
  validate,
} from "../../middlewares";
import { UserRightEnum } from "../../lib/enums";
import { contactSubmissionController } from "../../controllers";
import { contactSubmissionValidation } from "../../validations";

const router = express.Router();

router
  .route("/")
  .get(
    authenticate(UserRightEnum.GET_CONTACT_SUBMISSIONS),
    validate(contactSubmissionValidation.getContactSubmissions),
    contactSubmissionController.getContactSubmissions
  )
  .post(
    optionalAuthenticate(),
    validate(contactSubmissionValidation.createContactSubmission),
    contactSubmissionController.createContactSubmission
  );

router
  .route("/:contactSubmissionId")
  .get(
    authenticate(UserRightEnum.GET_CONTACT_SUBMISSIONS),
    validate(contactSubmissionValidation.getContactSubmissionById),
    contactSubmissionController.getContactSubmissionById
  )
  .delete(
    authenticate(UserRightEnum.MANAGE_CONTACT_SUBMISSIONS),
    validate(contactSubmissionValidation.deleteContactSubmissionById),
    contactSubmissionController.deleteContactSubmissionById
  );

router
  .route("/:contactSubmissionId/workflow")
  .patch(
    authenticate(UserRightEnum.MANAGE_CONTACT_SUBMISSIONS),
    validate(contactSubmissionValidation.updateContactSubmissionWorkflowById),
    contactSubmissionController.updateContactSubmissionWorkflowById
  );

export default router;
