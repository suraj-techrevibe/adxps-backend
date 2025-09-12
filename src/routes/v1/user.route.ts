import express from "express";

import { UserRightEnum } from "../../lib/enums";
import { userController } from "../../controllers";
import { userValidation } from "../../validations";
import { authenticate, validate } from "../../middlewares";

const router = express.Router();

router
  .route("/")
  .get(
    authenticate(UserRightEnum.GET_USERS),
    validate(userValidation.getUsers),
    userController.getUsers
  );

router.route("/me").get(authenticate(), userController.getMyProfile);

router
  .route("/:userId")
  .get(
    authenticate(UserRightEnum.GET_USERS),
    validate(userValidation.getUser),
    userController.getUser
  )
  .patch(
    authenticate(UserRightEnum.MANAGE_USERS),
    validate(userValidation.updateUser),
    userController.updateUser
  );

export default router;
