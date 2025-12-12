import express from "express";

import { validate } from "../../middlewares";
import { consultValidation } from "../../validations";
import { consultController } from "../../controllers";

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

router
  .route("/inquiry")
  .post(
    validate(consultValidation.submitConsultInquiry),
    consultController.submitConsultInquiry
  );

export default router;
