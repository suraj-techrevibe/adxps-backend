import express from "express";
import passport from "passport";
import httpStatus from "http-status";

import { HydratedUser, roleModel } from "../models";
import { ApiError } from "../utils/apiError";
import { roleRights } from "../constants/roles";

const verifyCallback =
  (
    req: express.Request,
    resolve: (value?: unknown) => void,
    reject: (reason: any) => void,
    requiredRights: string[]
  ) =>
  async (
    err: any,
    user: HydratedUser | null,
    info: object | string | Array<string | undefined>
  ) => {
    if (err || info || !user) {
      let isTokenExpired = false;

      if (
        typeof info === "object" &&
        !Array.isArray(info) &&
        info !== null &&
        "name" in info
      ) {
        isTokenExpired =
          (info as { name?: string }).name === "TokenExpiredError";
      }

      const message = isTokenExpired ? "Token expired" : "Please authenticate";
      const statusCode = httpStatus.UNAUTHORIZED;

      return reject(new ApiError(statusCode, message));
    }

    if (requiredRights.length) {
      let userRights: string[] = [];
      const dbRole = await roleModel.findOne({ name: user.role, isDeleted: { $ne: true } });
      
      if (dbRole) {
        userRights = dbRole.permissions;
      } else {
        userRights = roleRights.get(user.role) ?? [];
      }

      const hasRequiredRights = requiredRights.every((requiredRight) =>
        userRights.includes(requiredRight)
      );

      if (!hasRequiredRights) {
        return reject(new ApiError(httpStatus.FORBIDDEN, "Access denied"));
      }
    }

    req.user = user;

    resolve();
  };

const verifyCallbackOptional =
  (
    req: express.Request,
    resolve: (value?: unknown) => void,
    _reject: (reason: any) => void
  ) =>
  (
    err: any,
    user: HydratedUser | null,
    info: object | string | Array<string | undefined>
  ) => {
    if (err || info || !user) {
      return resolve();
    }

    req.user = user;
    resolve();
  };

const authenticate =
  (...requiredRights: string[]) =>
  async (
    req: express.Request,
    res: express.Response,
    next: express.NextFunction
  ) => {
    return new Promise((resolve, reject) => {
      passport.authenticate(
        "jwt",
        { session: false },
        verifyCallback(req, resolve, reject, requiredRights)
      )(req, res, next);
    })
      .then(() => next())
      .catch((err: unknown) => next(err));
  };

const optionalAuthenticate =
  () =>
  async (
    req: express.Request,
    res: express.Response,
    next: express.NextFunction
  ) => {
    return new Promise((resolve, reject) => {
      passport.authenticate(
        "jwt",
        { session: false },
        verifyCallbackOptional(req, resolve, reject)
      )(req, res, next);
    })
      .then(() => next())
      .catch((err: unknown) => next(err));
  };

export { authenticate, optionalAuthenticate };
