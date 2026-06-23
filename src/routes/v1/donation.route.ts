import express from "express";

import { authenticate, validate } from "../../middlewares";
import { UserRightEnum } from "../../lib/enums";
import { donationController } from "../../controllers";
import { donationValidation } from "../../validations";

const router = express.Router();

router
  .route("/callback/success")
  .get(donationController.donationCallbackSuccess);

router
  .route("/callback/cancel")
  .get(donationController.donationCallbackCancel);

router
  .route("/")
  .get(
    authenticate(UserRightEnum.GET_EVENT_BOOKINGS),
    validate(donationValidation.getDonations),
    donationController.getDonations
  );

router
  .route("/:donationId")
  .get(
    authenticate(UserRightEnum.GET_EVENT_BOOKINGS),
    donationController.getDonationById
  );

export default router;
