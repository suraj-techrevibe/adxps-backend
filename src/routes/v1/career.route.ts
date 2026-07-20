import express from "express";

import { UserRightEnum } from "../../lib/enums";
import { careerValidation } from "../../validations";
import { careerController } from "../../controllers";
import { authenticate, validate } from "../../middlewares";

const router = express.Router();

router
  .route("/")
  .get(
    authenticate(UserRightEnum.GET_CAREERS),
    validate(careerValidation.getCareers),
    careerController.getCareers
  )
  .post(
    authenticate(UserRightEnum.MANAGE_CAREERS),
    validate(careerValidation.createCareer),
    careerController.createCareer
  );

router
  .route("/public")
  .get(
    validate(careerValidation.getPublicCareers),
    careerController.getPublicCareers
  );

router
  .route("/public/:careerSlug")
  .get(
    validate(careerValidation.getPublicCareerBySlug),
    careerController.getPublicCareerBySlug
  );

router
  .route("/:careerId")
  .get(
    authenticate(UserRightEnum.GET_CAREERS),
    validate(careerValidation.getCareerById),
    careerController.getCareerById
  )
  .patch(
    authenticate(UserRightEnum.GET_CAREERS),
    validate(careerValidation.updateCareerById),
    careerController.updateCareerById
  )
  .delete(
    authenticate(UserRightEnum.MANAGE_CAREERS),
    validate(careerValidation.deleteCareerById),
    careerController.deleteCareer
  );

router
  .route("/:careerId/status")
  .patch(
    authenticate(UserRightEnum.MANAGE_CAREERS),
    validate(careerValidation.changeCareerStatusById),
    careerController.changeCareerStatusById
  );

export default router;
