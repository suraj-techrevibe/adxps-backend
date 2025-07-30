import express from "express";

import { validate } from "../../middlewares";
import { travelController } from "../../controllers";
import { travelValidation } from "../../validations";

const router = express.Router();

router
  .route("/flight-booking")
  .post(
    validate(travelValidation.createTravelFlightBooking),
    travelController.createTravelFlightBooking
  );

router
  .route("/package-booking")
  .post(
    validate(travelValidation.createTravelPackageBooking),
    travelController.createTravelPackageBooking
  );

router
  .route("/contact")
  .post(
    validate(travelValidation.submitTravelContact),
    travelController.submitTravelContact
  );

export default router;
