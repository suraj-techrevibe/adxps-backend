import express from "express";

import { consultValidation } from "../../validations";
import { consultController } from "../../controllers";
import { validate } from "../../middlewares/validate.middleware";

const router = express.Router();

router
  .route("/appointment-booking")
  .post(
    validate(consultValidation.createConsultAppointmentBooking),
    consultController.createConsultAppointmentBooking
  );

router
  .route("/instructor-booking")
  .post(
    validate(consultValidation.createConsultInstructorBooking),
    consultController.createConsultInstructorBooking
  );

export default router;
