import express from "express";

import { validate } from "../../middlewares";
import { authController } from "../../controllers";
import { authValidation } from "../../validations";
import { authenticate } from "../../middlewares/auth.middleware";

const router = express.Router();

router.post(
  "/signup",
  validate(authValidation.signupUser),
  authController.signupUser
);

router.post(
  "/send-verification-code",
  validate(authValidation.sendAccountVerificationCode),
  authController.sendAccountVerificationCode
);

router.post(
  "/verify-account",
  validate(authValidation.verifyAccount),
  authController.verifyAccount
);

router.post(
  "/login",
  validate(authValidation.loginUser),
  authController.loginUser
);

router.post(
  "/forgot-password",
  validate(authValidation.forgotPassword),
  authController.forgotPassword
);

router.post(
  "/reset-password",
  validate(authValidation.resetPassword),
  authController.resetPassword
);

router.post(
  "/change-password",
  authenticate(),
  validate(authValidation.changePassword),
  authController.changePassword
);

router.post(
  "/refresh-token",
  // validate(authValidation.refreshToken),
  authController.refreshToken
);

router.post(
  "/logout",
  // validate(authValidation.logoutUser),
  authController.logoutUser
);

router.delete(
  "/delete-account",
  authenticate(),
  authController.deleteAccount
);

export default router;
