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
  kirtanSaanjhUpdateController,
} from "../../controllers";
import {
  kirtanSaanjhVolunteerValidation,
  kirtanSaanjhPartnerValidation,
  kirtanSaanjhDonationValidation,
  kirtanSaanjhUpdateValidation,
} from "../../validations";

const router = express.Router();

// Volunteer routes
router
  .route("/volunteers")
  .get(
    authenticate(UserRightEnum.GET_KIRTAN_SAA_NJH_VOLUNTEERS),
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
    authenticate(UserRightEnum.GET_KIRTAN_SAA_NJH_VOLUNTEERS),
    validate(kirtanSaanjhVolunteerValidation.getKirtanSaanjhVolunteerById),
    kirtanSaanjhVolunteerController.getKirtanSaanjhVolunteerById
  )
  .delete(
    authenticate(UserRightEnum.MANAGE_KIRTAN_SAA_NJH_VOLUNTEERS),
    validate(kirtanSaanjhVolunteerValidation.deleteKirtanSaanjhVolunteerById),
    kirtanSaanjhVolunteerController.deleteKirtanSaanjhVolunteerById
  );

router
  .route("/volunteers/:volunteerId/workflow")
  .patch(
    authenticate(UserRightEnum.MANAGE_KIRTAN_SAA_NJH_VOLUNTEERS),
    validate(
      kirtanSaanjhVolunteerValidation.updateKirtanSaanjhVolunteerWorkflowById
    ),
    kirtanSaanjhVolunteerController.updateKirtanSaanjhVolunteerWorkflowById
  );

// Partner routes
router
  .route("/partners")
  .get(
    authenticate(UserRightEnum.GET_KIRTAN_SAA_NJH_PARTNERS),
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
    authenticate(UserRightEnum.GET_KIRTAN_SAA_NJH_PARTNERS),
    validate(kirtanSaanjhPartnerValidation.getKirtanSaanjhPartnerById),
    kirtanSaanjhPartnerController.getKirtanSaanjhPartnerById
  )
  .delete(
    authenticate(UserRightEnum.MANAGE_KIRTAN_SAA_NJH_PARTNERS),
    validate(kirtanSaanjhPartnerValidation.deleteKirtanSaanjhPartnerById),
    kirtanSaanjhPartnerController.deleteKirtanSaanjhPartnerById
  );

router
  .route("/partners/:partnerId/workflow")
  .patch(
    authenticate(UserRightEnum.MANAGE_KIRTAN_SAA_NJH_PARTNERS),
    validate(
      kirtanSaanjhPartnerValidation.updateKirtanSaanjhPartnerWorkflowById
    ),
    kirtanSaanjhPartnerController.updateKirtanSaanjhPartnerWorkflowById
  );

// Donation routes
router
  .route("/donations/callback/success")
  .get(kirtanSaanjhDonationController.donationCallbackSuccess);

router
  .route("/donations/callback/cancel")
  .get(kirtanSaanjhDonationController.donationCallbackCancel);

router
  .route("/donations/checkout")
  .post(
    optionalAuthenticate(),
    validate(
      kirtanSaanjhDonationValidation.createKirtanSaanjhDonationCheckout
    ),
    kirtanSaanjhDonationController.createKirtanSaanjhDonationCheckout
  );

router
  .route("/donations")
  .get(
    authenticate(UserRightEnum.GET_KIRTAN_SAA_NJH_DONATIONS),
    validate(kirtanSaanjhDonationValidation.getKirtanSaanjhDonations),
    kirtanSaanjhDonationController.getKirtanSaanjhDonations
  );

router
  .route("/donations/:donationId")
  .get(
    authenticate(UserRightEnum.GET_KIRTAN_SAA_NJH_DONATIONS),
    validate(kirtanSaanjhDonationValidation.getKirtanSaanjhDonationById),
    kirtanSaanjhDonationController.getKirtanSaanjhDonationById
  )
  .delete(
    authenticate(UserRightEnum.MANAGE_KIRTAN_SAA_NJH_DONATIONS),
    validate(kirtanSaanjhDonationValidation.deleteKirtanSaanjhDonationById),
    kirtanSaanjhDonationController.deleteKirtanSaanjhDonationById
  );

// Community update routes (public)
router
  .route("/community-updates")
  .get(kirtanSaanjhUpdateController.getPublicUpdates);

// Community update routes (admin)
router
  .route("/updates")
  .get(
    authenticate(UserRightEnum.GET_KIRTAN_SAA_NJH_COMMUNITY_UPDATES),
    validate(kirtanSaanjhUpdateValidation.getKirtanSaanjhUpdates),
    kirtanSaanjhUpdateController.getUpdates
  )
  .post(
    authenticate(UserRightEnum.MANAGE_KIRTAN_SAA_NJH_COMMUNITY_UPDATES),
    validate(kirtanSaanjhUpdateValidation.createKirtanSaanjhUpdate),
    kirtanSaanjhUpdateController.createUpdate
  );

router
  .route("/updates/:updateId")
  .get(
    authenticate(UserRightEnum.GET_KIRTAN_SAA_NJH_COMMUNITY_UPDATES),
    validate(kirtanSaanjhUpdateValidation.getKirtanSaanjhUpdateById),
    kirtanSaanjhUpdateController.getUpdateById
  )
  .patch(
    authenticate(UserRightEnum.MANAGE_KIRTAN_SAA_NJH_COMMUNITY_UPDATES),
    validate(kirtanSaanjhUpdateValidation.updateKirtanSaanjhUpdate),
    kirtanSaanjhUpdateController.updateUpdate
  )
  .delete(
    authenticate(UserRightEnum.MANAGE_KIRTAN_SAA_NJH_COMMUNITY_UPDATES),
    validate(kirtanSaanjhUpdateValidation.deleteKirtanSaanjhUpdateById),
    kirtanSaanjhUpdateController.deleteUpdate
  );

export default router;
