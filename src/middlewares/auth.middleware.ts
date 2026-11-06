import express from "express";
import passport from "passport";
import httpStatus from "http-status";

import { HydratedUser, roleModel } from "../models";
import { ApiError } from "../utils/apiError";
import { isAgentRole, isAgentLocked } from "../services/agent.service";
import { roleRights } from "../constants/roles";
import { eventModel } from "../models/event.model";
import {
  eventRoleHasPermission,
  EventPermission,
  normalizeEventPermissions,
} from "../constants/eventRbac";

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
      // Upstream's normalizeEventPermissions still runs so legacy permission
      // names stored in the DB resolve to their current values.
      const dbRole = await roleModel.findOne({ name: user.role, isDeleted: { $ne: true } });
      // Non-ACTIVE agents (PENDING / INACTIVE / TERMINATED) are stripped of
      // every right here — the single point where route guards read rights —
      // so they are locked out of the agent portal regardless of role.
      const userRights: string[] = isAgentLocked(user.role, user.agentStatus)
        ? []
        : dbRole
          ? normalizeEventPermissions(dbRole.permissions)
          : [];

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

const requireAgent = (
  req: express.Request,
  _res: express.Response,
  next: express.NextFunction
) => {
  const actor = req.user as HydratedUser | undefined;
  // Agents are identified by their role (AGENT / legacy *_AGENT slugs); the
  // stored `isAgent` flag is kept for accounts granted agent access without
  // a role change.
  if (!actor?.isAgent && !isAgentRole(actor?.role)) {
    return next(new ApiError(httpStatus.FORBIDDEN, "Agent access required"));
  }
  // Non-ACTIVE agents (PENDING / INACTIVE / TERMINATED) are locked out of
  // the agent portal even on routes that are gated by this check alone
  // rather than by a permission.
  if (isAgentLocked(actor?.role, actor?.agentStatus ?? null)) {
    return next(
      new ApiError(httpStatus.FORBIDDEN, "Agent account is not active")
    );
  }
  next();
};

const authenticateEvent =
  (
    permission: EventPermission,
    globalRight?: string,
    organiserOnlyWithoutEvent = false,
    allowEventMembersWithoutEvent = false
  ) =>
  async (
    req: express.Request,
    res: express.Response,
    next: express.NextFunction
  ) => {
    return new Promise<void>((resolve, reject) => {
      passport.authenticate(
        "jwt",
        { session: false },
        async (err: any, user: HydratedUser | null, info: any) => {
          if (err || info || !user)
            return reject(
              new ApiError(httpStatus.UNAUTHORIZED, "Please authenticate")
            );

          // Non-ACTIVE agents (PENDING / INACTIVE / TERMINATED) hold no
          // rights at all — reject before any event scoping work.
          if (isAgentLocked(user.role, user.agentStatus)) {
            return reject(
              new ApiError(httpStatus.FORBIDDEN, "Agent account is not active")
            );
          }

          const dbRole = await roleModel.findOne({
            name: user.role,
            isDeleted: { $ne: true },
          });
          const userRights = normalizeEventPermissions(
            dbRole?.permissions ?? roleRights.get(user.role) ?? []
          );
          if (globalRight && userRights.includes(globalRight)) {
            req.user = user;
            return resolve();
          }

          const eventId = (req.params.eventId ?? req.query.eventId) as
            string | undefined;
          if (!eventId) {
            if (organiserOnlyWithoutEvent && user.role !== "ORGANISER")
              return reject(
                new ApiError(httpStatus.FORBIDDEN, "Organiser access required")
              );
            if (allowEventMembersWithoutEvent && user.role !== "ORGANISER") {
              // `req.user` is the toJSON() payload, which exposes `id`
              // (the plugin replaces `_id` with `id`), never `_id`.
              const userId = user.id;
              const eventDocs = await eventModel
                .find({
                $or: [
                  { createdBy: userId },
                  { "managementUsers.userId": userId },
                ],
                })
                .select("createdBy managementUsers");
              const accessibleEventIds = eventDocs
                .filter((event) => {
                  if (event.createdBy?.toString() === userId) return true;
                  const membership = event.managementUsers.find(
                    (member) => member.userId.toString() === userId,
                  );
                  return Boolean(membership && eventRoleHasPermission(membership.role, permission));
                })
                .map((event) => event._id);
              if (!accessibleEventIds.length)
                return reject(
                  new ApiError(httpStatus.FORBIDDEN, "Event access denied")
                );
              (req as any).eventAccessibleIds = accessibleEventIds;
            }
            if (!allowEventMembersWithoutEvent && user.role !== "ORGANISER") {
              return reject(
                new ApiError(httpStatus.FORBIDDEN, "Event access denied")
              );
            }
            req.user = user;
            return resolve();
          }

          const event = await eventModel
            .findById(eventId)
            .select("createdBy managementUsers");
          if (!event)
            return reject(
              new ApiError(httpStatus.NOT_FOUND, "Event not found")
            );
          // `req.user` is the toJSON() payload: use `id`, not `_id`.
          const userId = user.id;
          const isOwner = event.createdBy?.toString() === userId;
          const membership = event.managementUsers.find(
            (member) => member.userId.toString() === userId
          );
          if (!isOwner && !membership)
            return reject(
              new ApiError(httpStatus.FORBIDDEN, "Event access denied")
            );
          if (
            !isOwner &&
            !eventRoleHasPermission(membership!.role, permission)
          ) {
            return reject(
              new ApiError(httpStatus.FORBIDDEN, "Event permission denied")
            );
          }

          req.user = user;
          resolve();
        }
      )(req, res, next);
    })
      .then(() => next())
      .catch((err: unknown) => next(err));
  };

export {
  authenticate,
  authenticateAny,
  optionalAuthenticate,
  getAuthRights,
  hasAuthRight,
  authenticateEvent,
  requireAgent,
};
