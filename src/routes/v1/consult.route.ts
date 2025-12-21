import express from "express";

import { UserRightEnum } from "../../lib/enums";
import { consultValidation } from "../../validations";
import { consultController } from "../../controllers";
import { authenticate, validate } from "../../middlewares";

const router = express.Router();

router
  .route("/appointment-bookings")
  .get(
    authenticate(UserRightEnum.GET_CONSULT_APPOINTMENT_BOOKINGS),
    validate(consultValidation.getConsultAppointmentBookings),
    consultController.getConsultAppointmentBookings
  )
  .post(
    validate(consultValidation.createConsultAppointmentBooking),
    consultController.createConsultAppointmentBooking
  );

router
  .route("/appointment-bookings/:appointmentBookingId")
  .get(
    authenticate(UserRightEnum.GET_CONSULT_APPOINTMENT_BOOKINGS),
    validate(consultValidation.getConsultAppointmentBookingById),
    consultController.getConsultAppointmentBookingById
  );

router
  .route("/appointment-bookings/:appointmentBookingId/workflow")
  .patch(
    authenticate(UserRightEnum.MANAGE_CONSULT_APPOINTMENT_BOOKINGS),
    validate(consultValidation.updateConsultAppointmentBookingWorkflowById),
    consultController.updateConsultAppointmentBookingWorkflowById
  );

router
  .route("/appointment-bookings/:appointmentBookingId/payment")
  .patch(
    authenticate(UserRightEnum.MANAGE_CONSULT_APPOINTMENT_BOOKINGS),
    validate(consultValidation.updateConsultAppointmentBookingPaymentById),
    consultController.updateConsultAppointmentBookingPaymentById
  );

router
  .route("/instructor-booking")
  .post(
    validate(consultValidation.createConsultInstructorBooking),
    consultController.createConsultInstructorBooking
  );

export default router;
