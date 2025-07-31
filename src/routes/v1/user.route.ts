import express from "express";

import { userController } from "../../controllers";
import { userValidation } from "../../validations";
import { authenticate, validate } from "../../middlewares";

const router = express.Router();

router
  .route("/")
  .get(
    authenticate("getUsers"),
    validate(userValidation.getUsers),
    userController.getUsers
  );

router.route("/me").get(authenticate(), userController.getMyProfile);

export default router;
