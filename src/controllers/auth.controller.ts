import express from "express";
import httpStatus from "http-status";

import { catchAsync } from "../utils/catchAsync";
import { cookieOptions } from "../constants/cookieOptions";
import { dispatchAuthEmail } from "../queues/queues";
import { authService, tokenService, userService } from "../services";
import { ApiError } from "../utils/apiError";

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

    res.cookie("access_token", tokens.access.token, cookieOptions);
    res.cookie("refresh_token", tokens.refresh.token, cookieOptions);
    res.status(httpStatus.OK).send(user);
  }
);

const forgotPassword = catchAsync(async (req, res) => {
  const result = await authService.forgotPassword(req.body);
  dispatchAuthEmail("reset-password", { email: result.email, code: result.code });
  res.status(httpStatus.OK).send({
    message: "OTP code sent successfully",
  });
});

const resetPassword = catchAsync(async (req, res) => {
  await authService.resetPassword(req.body);
  res.status(httpStatus.OK).send({
    message: "Reset password successfully",
  });
});

const changePassword = catchAsync(async (req, res) => {
  if (!req.user) {
    throw new ApiError(httpStatus.UNAUTHORIZED, "User not authenticated");
  }
  await authService.changePassword(req.body, (req.user as any)._id.toString());
  res.status(httpStatus.OK).send({
    message: "Password changed successfully",
  });
});

const refreshToken = catchAsync(
  async (req: express.Request, res: express.Response) => {
    const token: string | undefined = req.cookies.refresh_token;

    if (!token) {
      throw new ApiError(httpStatus.BAD_REQUEST, "Token not found");
    }

    const tokens = await authService.refreshToken(token);

    res.cookie("access_token", tokens.access.token, cookieOptions);
    res.cookie("refresh_token", tokens.refresh.token, cookieOptions);
    res.status(httpStatus.OK).send({
      message: "Refresh token successfully",
    });
  }
);

const logoutUser = catchAsync(
  async (req: express.Request, res: express.Response) => {
    const token: string | undefined = req.cookies.refresh_token;

    if (token) {
      try {
        await authService.logoutUser(token);
      } catch {
        // Logout must also clear cookies when the refresh token is expired
        // or already invalidated.
      }
    }

    res.clearCookie("access_token", cookieOptions);
    res.clearCookie("refresh_token", cookieOptions);
    res.status(httpStatus.OK).send({
      message: "User logged out successfully",
    });
  }
);

const deleteAccount = catchAsync(
  async (req: express.Request, res: express.Response) => {
    if (!req.user) {
      throw new ApiError(httpStatus.UNAUTHORIZED, "User not authenticated");
    }

    await userService.deleteUserById((req.user as any)._id.toString());
    res.status(httpStatus.OK).send({
      message: "Account deleted successfully",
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
  changePassword,
  refreshToken,
  logoutUser,
  deleteAccount,
};
