import express from "express";

import {
  authenticate,
  optionalAuthenticate,
  validate,
} from "../../middlewares";
import { UserRightEnum } from "../../lib/enums";
import { consultValidation } from "../../validations";
import { consultController } from "../../controllers";

const router = express.Router();

router
  .route("/appointment-bookings")
  .get(
    authenticate(UserRightEnum.GET_CONSULT_APPOINTMENT_BOOKINGS),
    validate(consultValidation.getConsultAppointmentBookings),
    consultController.getConsultAppointmentBookings
  )
  .post(
    optionalAuthenticate(),
    validate(consultValidation.createConsultAppointmentBooking),
    consultController.createConsultAppointmentBooking
  );

router
  .route("/appointment-bookings/:appointmentBookingId")
  .get(
    authenticate(UserRightEnum.GET_CONSULT_APPOINTMENT_BOOKINGS),
    validate(consultValidation.getConsultAppointmentBookingById),
    consultController.getConsultAppointmentBookingById
  )
  .delete(
    authenticate(UserRightEnum.MANAGE_CONSULT_APPOINTMENT_BOOKINGS),
    validate(consultValidation.deleteConsultAppointmentBookingById),
    consultController.deleteConsultAppointmentBooking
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
  .route("/instructor-bookings")
  .get(
    authenticate(UserRightEnum.GET_CONSULT_INSTRUCTOR_BOOKINGS),
    validate(consultValidation.getConsultInstructorBookings),
    consultController.getConsultInstructorBookings
  )
  .post(
    optionalAuthenticate(),
    validate(consultValidation.createConsultInstructorBooking),
    consultController.createConsultInstructorBooking
  );

router
  .route("/instructor-bookings/:instructorBookingId")
  .get(
    authenticate(UserRightEnum.GET_CONSULT_INSTRUCTOR_BOOKINGS),
    validate(consultValidation.getConsultInstructorBookingById),
    consultController.getConsultInstructorBookingById
  )
  .delete(
    authenticate(UserRightEnum.MANAGE_CONSULT_INSTRUCTOR_BOOKINGS),
    validate(consultValidation.deleteConsultInstructorBookingById),
    consultController.deleteConsultInstructorBooking
  );

router
  .route("/instructor-bookings/:instructorBookingId/workflow")
  .patch(
    authenticate(UserRightEnum.MANAGE_CONSULT_INSTRUCTOR_BOOKINGS),
    validate(consultValidation.updateConsultInstructorBookingWorkflowById),
    consultController.updateConsultInstructorBookingWorkflowById
  );

router
  .route("/instructor-bookings/:instructorBookingId/payment")
  .patch(
    authenticate(UserRightEnum.MANAGE_CONSULT_INSTRUCTOR_BOOKINGS),
    validate(consultValidation.updateConsultInstructorBookingPaymentById),
    consultController.updateConsultInstructorBookingPaymentById
  );

export default router;
