import express from "express";

import { travelController } from "../../controllers";
import { travelValidation } from "../../validations";
import { validate } from "../../middlewares/validate.middleware";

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

export default router;
