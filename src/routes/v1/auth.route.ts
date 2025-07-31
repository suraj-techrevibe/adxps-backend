import express from "express";

import { validate } from "../../middlewares";
import { authController } from "../../controllers";
import { authValidation } from "../../validations";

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
  "/refresh-token",
  validate(authValidation.refreshToken),
  authController.refreshToken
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

export default router;
