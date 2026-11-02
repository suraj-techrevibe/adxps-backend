import express from "express";

import { UserRightEnum } from "../../lib/enums";
import { testimonialValidation } from "../../validations";
import { testimonialController } from "../../controllers";
import { authenticate, validate } from "../../middlewares";

const router = express.Router();

router
  .route("/")
  .get(
    authenticate(UserRightEnum.GET_TESTIMONIALS),
    validate(testimonialValidation.getTestimonials),
    testimonialController.getTestimonials
  )
  .post(
    authenticate(UserRightEnum.MANAGE_TESTIMONIALS),
    validate(testimonialValidation.createTestimonial),
    testimonialController.createTestimonial
  );

router
  .route("/public")
  .get(
    validate(testimonialValidation.getPublicTestimonials),
    testimonialController.getPublicTestimonials
  );

router
  .route("/public/:testimonialId")
  .get(
    validate(testimonialValidation.getPublicTestimonial),
    testimonialController.getPublicTestimonial
  );

router
  .route("/:testimonialId")
  .get(
    authenticate(UserRightEnum.GET_TESTIMONIALS),
    validate(testimonialValidation.getTestimonial),
    testimonialController.getTestimonial
  )
  .patch(
    authenticate(UserRightEnum.MANAGE_TESTIMONIALS),
    validate(testimonialValidation.updateTestimonial),
    testimonialController.updateTestimonial
  )
  .delete(
    authenticate(UserRightEnum.MANAGE_TESTIMONIALS),
    validate(testimonialValidation.deleteTestimonialById),
    testimonialController.deleteTestimonial
  );

router
  .route("/:testimonialId/status")
  .patch(
    authenticate(UserRightEnum.MANAGE_TESTIMONIALS),
    validate(testimonialValidation.changeTestimonialStatus),
    testimonialController.changeTestimonialStatus
  );

export default router;
