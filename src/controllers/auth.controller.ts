import express from "express";
import httpStatus from "http-status";

import { catchAsync } from "../utils/catchAsync";
import { authService, emailService, tokenService } from "../services";

const signupUser = catchAsync(
  async (req: express.Request, res: express.Response) => {
    await authService.signupUser(req.body);
    res.status(httpStatus.CREATED).send({
      message: "User registered successfully",
    });
  }
);

const sendAccountVerificationCode = catchAsync(
  async (req: express.Request, res: express.Response) => {
    await authService.sendAccountVerificationCode(req.body);
    res.status(httpStatus.OK).send({
      message: "Verification code sent successfully",
    });
  }
);

const verifyAccount = catchAsync(
  async (req: express.Request, res: express.Response) => {
    await authService.verifyAccount(req.body);
    res.status(httpStatus.OK).send({
      message: "Account verified successfully",
    });
  }
);

const loginUser = catchAsync(
  async (req: express.Request, res: express.Response) => {
    const user = await authService.loginUser(req.body);
    const tokens = await tokenService.generateAuthTokens(user.id);
    res.status(httpStatus.OK).send({ tokens, account: user });
  }
);

const forgotPassword = catchAsync(async (req, res) => {
  const result = await authService.forgotPassword(req.body);
  await emailService.sendResetPasswordEmail(result.email, result.code);
  res.status(httpStatus.OK).send({
    message: "OPT code sent successfully",
  });
});

const resetPassword = catchAsync(async (req, res) => {
  await authService.resetPassword(req.body);
  res.status(httpStatus.OK).send({
    message: "Reset password successfully",
  });
});

const refreshToken = catchAsync(
  async (req: express.Request, res: express.Response) => {
    const tokens = await authService.refreshToken(req.body);
    res.status(httpStatus.OK).send(tokens);
  }
);

const logoutUser = catchAsync(
  async (req: express.Request, res: express.Response) => {
    await authService.logoutUser(req.body);
    res.status(httpStatus.OK).send({
      message: "User logged out successfully",
    });
  }
);

export {
  signupUser,
  sendAccountVerificationCode,
  verifyAccount,
  loginUser,
  forgotPassword,
  resetPassword,
  refreshToken,
  logoutUser,
};
