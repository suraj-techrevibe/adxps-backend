import express from "express";
import httpStatus from "http-status";

import { catchAsync } from "../utils/catchAsync";
import {
  authService,
  emailService,
  tokenService,
  userService,
} from "../services";

const signupUser = catchAsync(
  async (req: express.Request, res: express.Response) => {
    await userService.createUser(req.body);
    res.status(httpStatus.CREATED).send({
      message: "User registered successfully",
    });
  }
);

const sendAccountVerificationCode = catchAsync(
  async (req: express.Request, res: express.Response) => {
    const result = await authService.sendAccountVerificationCode(req.body);
    await emailService.sendAccountVerificationEmail(result.email, result.code);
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

const refreshToken = catchAsync(
  async (req: express.Request, res: express.Response) => {
    const tokens = await authService.refreshToken(req.body);
    res.status(httpStatus.OK).send(tokens);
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

export {
  signupUser,
  sendAccountVerificationCode,
  verifyAccount,
  loginUser,
  refreshToken,
  forgotPassword,
  resetPassword,
};
