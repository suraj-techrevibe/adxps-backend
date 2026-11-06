import express from "express";
import mongoose from "mongoose";

import { getAuthRights } from "../middlewares";
import { HydratedUser, userModel } from "../models";
import { UserRightEnum } from "../lib/enums";

/**
 * `authRights` is only populated when a route passes required rights. Fall
 * back to the permissions passport always attaches so the scope cannot be
 * skipped on a differently-guarded route.
 */
function getRights(req: express.Request): string[] {
  const authRights = getAuthRights(req);
  if (authRights.length) return authRights;

  return (
    (req.user as { authorizedPermissions?: string[] } | undefined)
      ?.authorizedPermissions ?? []
  );
}

/**
 * True when the caller must only see records belonging to their own clients.
 *
 * `VIEW_OWN_CLIENTS` alone is not enough: `assign-super-admin-all-permissions`
 * grants every right (including VIEW_OWN_CLIENTS) to SUPER_ADMIN. Admins are
 * identified by GET_USERS, which agent roles deliberately do not have.
 */
function isClientScoped(req: express.Request): boolean {
  const rights = getRights(req);
  return (
    rights.includes(UserRightEnum.VIEW_OWN_CLIENTS) &&
    !rights.includes(UserRightEnum.GET_USERS)
  );
}

function getActorId(req: express.Request): string | null {
  const actor = req.user as HydratedUser | undefined;
  return actor?.id ? String(actor.id) : null;
}

/**
 * Mongo filter limiting rows to the caller's clients (users.agentId).
 * Returns `null` for unscoped callers (admins/module admins).
 * A scoped caller with no clients gets `$in: []`, i.e. an empty page.
 */
async function clientScopeFilter(
  req: express.Request
): Promise<{ userId: { $in: mongoose.Types.ObjectId[] } } | null> {
  if (!isClientScoped(req)) return null;

  const agentId = getActorId(req);
  if (!agentId) return { userId: { $in: [] } };

  const clientIds = await userModel
    .find({ agentId, isDeleted: { $ne: true } })
    .distinct("_id");

  return { userId: { $in: clientIds } };
}

/** Handles both raw ObjectIds and populated user documents (event bookings). */
function normalizeUserId(value: unknown): string | null {
  if (!value) return null;
  if (typeof value === "string") return value;
  if (
    typeof value === "object" &&
    value !== null &&
    "_id" in (value as Record<string, unknown>)
  ) {
    return String((value as { _id: unknown })._id);
  }
  return String(value);
}

/**
 * By-id guard: admins pass, agents pass only when the record belongs to one of
 * their clients. Controllers turn `false` into a 404 so ids cannot be probed.
 */
async function canAccessClientRecord(
  req: express.Request,
  recordUserId: unknown
): Promise<boolean> {
  if (!isClientScoped(req)) return true;

  const agentId = getActorId(req);
  const userId = normalizeUserId(recordUserId);
  if (!agentId || !userId || !mongoose.isValidObjectId(userId)) return false;

  const exists = await userModel.exists({
    _id: userId,
    agentId,
    isDeleted: { $ne: true },
  });

  return Boolean(exists);
}

export { isClientScoped, clientScopeFilter, canAccessClientRecord };
