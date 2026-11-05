import express from "express";
import passport from "passport";
import httpStatus from "http-status";

import { HydratedUser, roleModel } from "../models";
import { ApiError } from "../utils/apiError";

const verifyCallback =
  (
    req: express.Request,
    resolve: (value?: unknown) => void,
    reject: (reason: any) => void,
    requiredRights: string[],
    requireAll = true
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
      // The `roles` collection is the single source of truth for permissions.
      // constants/roles.ts only feeds the seed script; a missing or soft-deleted
      // role means the account has no rights (rather than silently falling back).
      const dbRole = await roleModel.findOne({ name: user.role, isDeleted: { $ne: true } });
      const userRights: string[] = dbRole?.permissions ?? [];

      const hasRequiredRights = requireAll
        ? requiredRights.every((requiredRight) =>
            userRights.includes(requiredRight)
          )
        : requiredRights.some((requiredRight) =>
            userRights.includes(requiredRight)
          );

      if (!hasRequiredRights) {
        return reject(new ApiError(httpStatus.FORBIDDEN, "Access denied"));
      }

      // Expose the caller's rights so controllers can scope rows they return
      // (e.g. an agent holding only VIEW_OWN_CLIENTS sees just their clients).
      (req as express.Request & { authRights?: string[] }).authRights = userRights;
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

const authenticateAny =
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
        verifyCallback(req, resolve, reject, requiredRights, false)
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

/** Rights the authenticated caller holds (populated by authenticate/authenticateAny). */
function getAuthRights(req: express.Request): string[] {
  return (req as express.Request & { authRights?: string[] }).authRights ?? [];
}

function hasAuthRight(req: express.Request, right: string): boolean {
  return getAuthRights(req).includes(right);
}

export { authenticate, authenticateAny, optionalAuthenticate, getAuthRights, hasAuthRight };
