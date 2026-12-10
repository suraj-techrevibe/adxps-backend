import express from "express";

import { validate } from "../../middlewares";
import { authController } from "../../controllers";
import { authValidation } from "../../validations";
import { authenticate } from "../../middlewares/auth.middleware";
import { createRateLimiter, defaultLimiter } from "../../middlewares/rateLimit.middleware";

const router = express.Router();

router.post(
  "/signup",
  createRateLimiter(5, 15),
  validate(authValidation.signupUser),
  authController.signupUser
);

router.post(
  "/send-verification-code",
  createRateLimiter(5, 15),
  validate(authValidation.sendAccountVerificationCode),
  authController.sendAccountVerificationCode
);

router.post(
  "/verify-account",
  createRateLimiter(10, 15),
  validate(authValidation.verifyAccount),
  authController.verifyAccount
);

router.post(
  "/login",
  createRateLimiter(10, 15),
  validate(authValidation.loginUser),
  authController.loginUser
);

router.post(
  "/forgot-password",
  createRateLimiter(5, 15),
  validate(authValidation.forgotPassword),
  authController.forgotPassword
);

router.post(
  "/reset-password",
  createRateLimiter(10, 15),
  validate(authValidation.resetPassword),
  authController.resetPassword
);

router.post(
  "/change-password",
  defaultLimiter,
  authenticate(),
  validate(authValidation.changePassword),
  authController.changePassword
);

router.post(
  "/refresh-token",
  defaultLimiter,
  // validate(authValidation.refreshToken),
  authController.refreshToken
);

router.post(
  "/logout",
  defaultLimiter,
  // validate(authValidation.logoutUser),
  authController.logoutUser
);

router.delete(
  "/delete-account",
  defaultLimiter,
  authenticate(),
  authController.deleteAccount
);

export default router;
