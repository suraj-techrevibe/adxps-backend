import express from "express";

import {
  authenticate,
  optionalAuthenticate,
  validate,
} from "../../middlewares";
import { UserRightEnum } from "../../lib/enums";
import {
  kirtanSaanjhVolunteerController,
  kirtanSaanjhPartnerController,
  kirtanSaanjhDonationController,
  kirtanSaanjhContentController,
  kirtanSaanjhUpdateController,
} from "../../controllers";
import {
  kirtanSaanjhVolunteerValidation,
  kirtanSaanjhPartnerValidation,
  kirtanSaanjhDonationValidation,
  kirtanSaanjhContentValidation,
  kirtanSaanjhUpdateValidation,
} from "../../validations";
import { createRateLimiter } from "../../middlewares/rateLimit.middleware";

const router = express.Router();

// Volunteer routes
router
  .route("/volunteers")
  .get(
    authenticate(UserRightEnum.GET_KIRTAN_SAANJH_VOLUNTEERS),
    validate(kirtanSaanjhVolunteerValidation.getKirtanSaanjhVolunteers),
    kirtanSaanjhVolunteerController.getKirtanSaanjhVolunteers
  )
  .post(
    optionalAuthenticate(),
    validate(kirtanSaanjhVolunteerValidation.createKirtanSaanjhVolunteer),
    kirtanSaanjhVolunteerController.createKirtanSaanjhVolunteer
  );

router
  .route("/volunteers/:volunteerId")
  .get(
    authenticate(UserRightEnum.GET_KIRTAN_SAANJH_VOLUNTEERS),
    validate(kirtanSaanjhVolunteerValidation.getKirtanSaanjhVolunteerById),
    kirtanSaanjhVolunteerController.getKirtanSaanjhVolunteerById
  )
  .delete(
    authenticate(UserRightEnum.MANAGE_KIRTAN_SAANJH_VOLUNTEERS),
    validate(kirtanSaanjhVolunteerValidation.deleteKirtanSaanjhVolunteerById),
    kirtanSaanjhVolunteerController.deleteKirtanSaanjhVolunteerById
  );

router
  .route("/volunteers/:volunteerId/workflow")
  .patch(
    authenticate(UserRightEnum.MANAGE_KIRTAN_SAANJH_VOLUNTEERS),
    validate(
      kirtanSaanjhVolunteerValidation.updateKirtanSaanjhVolunteerWorkflowById
    ),
    kirtanSaanjhVolunteerController.updateKirtanSaanjhVolunteerWorkflowById
  );

// Partner routes
router
  .route("/partners")
  .get(
    authenticate(UserRightEnum.GET_KIRTAN_SAANJH_PARTNERS),
    validate(kirtanSaanjhPartnerValidation.getKirtanSaanjhPartners),
    kirtanSaanjhPartnerController.getKirtanSaanjhPartners
  )
  .post(
    optionalAuthenticate(),
    validate(kirtanSaanjhPartnerValidation.createKirtanSaanjhPartner),
    kirtanSaanjhPartnerController.createKirtanSaanjhPartner
  );

router
  .route("/partners/:partnerId")
  .get(
    authenticate(UserRightEnum.GET_KIRTAN_SAANJH_PARTNERS),
    validate(kirtanSaanjhPartnerValidation.getKirtanSaanjhPartnerById),
    kirtanSaanjhPartnerController.getKirtanSaanjhPartnerById
  )
  .delete(
    authenticate(UserRightEnum.MANAGE_KIRTAN_SAANJH_PARTNERS),
    validate(kirtanSaanjhPartnerValidation.deleteKirtanSaanjhPartnerById),
    kirtanSaanjhPartnerController.deleteKirtanSaanjhPartnerById
  );

router
  .route("/partners/:partnerId/workflow")
  .patch(
    authenticate(UserRightEnum.MANAGE_KIRTAN_SAANJH_PARTNERS),
    validate(
      kirtanSaanjhPartnerValidation.updateKirtanSaanjhPartnerWorkflowById
    ),
    kirtanSaanjhPartnerController.updateKirtanSaanjhPartnerWorkflowById
  );

// Contribution routes
router
  .route("/donations/callback/success")
  .get(kirtanSaanjhDonationController.donationCallbackSuccess);

router
  .route("/donations/callback/cancel")
  .get(kirtanSaanjhDonationController.donationCallbackCancel);

router
  .route("/donations/checkout")
  .post(
    createRateLimiter(10, 15),
    optionalAuthenticate(),
    validate(
      kirtanSaanjhDonationValidation.createKirtanSaanjhDonationCheckout
    ),
    kirtanSaanjhDonationController.createKirtanSaanjhDonationCheckout
  );

router
  .route("/donations")
  .get(
    authenticate(UserRightEnum.GET_KIRTAN_SAANJH_DONATIONS),
    validate(kirtanSaanjhDonationValidation.getKirtanSaanjhDonations),
    kirtanSaanjhDonationController.getKirtanSaanjhDonations
  );

router
  .route("/donations/raised")
  .get(kirtanSaanjhDonationController.getKirtanSaanjhTotalRaised);

router
  .route("/donations/:donationId")
  .get(
    authenticate(UserRightEnum.GET_KIRTAN_SAANJH_DONATIONS),
    validate(kirtanSaanjhDonationValidation.getKirtanSaanjhDonationById),
    kirtanSaanjhDonationController.getKirtanSaanjhDonationById
  )
  .delete(
    authenticate(UserRightEnum.MANAGE_KIRTAN_SAANJH_DONATIONS),
    validate(kirtanSaanjhDonationValidation.deleteKirtanSaanjhDonationById),
    kirtanSaanjhDonationController.deleteKirtanSaanjhDonationById
  );

// Community update routes
router
  .route("/community-updates")
  .get(
    validate(kirtanSaanjhUpdateValidation.getKirtanSaanjhUpdates),
    kirtanSaanjhUpdateController.getPublicUpdates
  )
  .post(
    authenticate(UserRightEnum.MANAGE_KIRTAN_SAANJH_COMMUNITY_UPDATES),
    validate(kirtanSaanjhUpdateValidation.createKirtanSaanjhUpdate),
    kirtanSaanjhUpdateController.createKirtanSaanjhUpdate
  );

router
  .route("/community-updates/:updateId")
  .get(
    authenticate(UserRightEnum.GET_KIRTAN_SAANJH_COMMUNITY_UPDATES),
    validate(kirtanSaanjhUpdateValidation.getKirtanSaanjhUpdateById),
    kirtanSaanjhUpdateController.getKirtanSaanjhUpdateById
  )
  .patch(
    authenticate(UserRightEnum.MANAGE_KIRTAN_SAANJH_COMMUNITY_UPDATES),
    validate(kirtanSaanjhUpdateValidation.updateKirtanSaanjhUpdate),
    kirtanSaanjhUpdateController.updateKirtanSaanjhUpdate
  )
  .delete(
    authenticate(UserRightEnum.MANAGE_KIRTAN_SAANJH_COMMUNITY_UPDATES),
    validate(kirtanSaanjhUpdateValidation.deleteKirtanSaanjhUpdateById),
    kirtanSaanjhUpdateController.deleteKirtanSaanjhUpdateById
  );

// Content routes
router
  .route("/sections")
  .get(
    authenticate(UserRightEnum.GET_KIRTAN_SAANJH_CONTENT),
    validate(kirtanSaanjhContentValidation.getKirtanSaanjhContents),
    kirtanSaanjhContentController.getKirtanSaanjhContents
  );

router
  .route("/sections/:sectionId")
  .get(
    validate(kirtanSaanjhContentValidation.getKirtanSaanjhContentBySection),
    kirtanSaanjhContentController.getKirtanSaanjhContentBySection
  )
  .patch(
    authenticate(UserRightEnum.MANAGE_KIRTAN_SAANJH_CONTENT),
    validate(kirtanSaanjhContentValidation.updateKirtanSaanjhContent),
    kirtanSaanjhContentController.updateKirtanSaanjhContent
  )
  .delete(
    authenticate(UserRightEnum.MANAGE_KIRTAN_SAANJH_CONTENT),
    validate(kirtanSaanjhContentValidation.getKirtanSaanjhContentBySection),
    kirtanSaanjhContentController.deleteKirtanSaanjhContentBySection
  );

export default router;
