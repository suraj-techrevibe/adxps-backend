/**
 * Collapses the four module agent roles (EVENT_AGENT, TRAVEL_AGENT,
 * CONSULT_AGENT, TAXATION_AGENT) into the single generic AGENT role.
 *
 * Rights are resolved at runtime from the `roles` collection by name, so the
 * order here matters: move the users first, drop the old role docs, then
 * re-seed from `constants/roles.ts` so the AGENT role exists with the shared
 * agent permission set. FINALLY the SUPER_ADMIN role is refreshed with every
 * permission so the platform owner never loses access.
 *
 * Run: npx ts-node src/scripts/migrate-generic-agent-role.ts
 */
import mongoose from "mongoose";

import { config } from "../constants/config";
import { roleRights } from "../constants/roles";
import { roleModel, userModel, ModuleEnum } from "../models";
import { UserRightEnum } from "../lib/enums";

const LEGACY_AGENT_ROLES = [
  "EVENT_AGENT",
  "TRAVEL_AGENT",
  "CONSULT_AGENT",
  "TAXATION_AGENT",
] as const;

const GENERIC_AGENT_ROLE = "AGENT";

/** Mirrors scripts/seed-roles.ts: which modules a permission set unlocks. */
const inferModules = (permissions: string[]): ModuleEnum[] => {
  const modules = new Set<ModuleEnum>();
  permissions.forEach((p) => {
    if (p.includes("TRAVEL")) modules.add(ModuleEnum.TRAVEL);
    if (p.includes("EVENT")) modules.add(ModuleEnum.EVENTS);
    if (p.includes("CONSULT")) modules.add(ModuleEnum.CONSULT);
    if (p.includes("TAX")) modules.add(ModuleEnum.TAXATION);
  });
  return Array.from(modules);
};

const migrateGenericAgentRole = async () => {
  try {
    await mongoose.connect(config.mongoose.url);
    console.log("Connected to MongoDB");

    // 1. Point every legacy agent account at the generic role (and keep the
    //    `isAgent` flag in sync for the account portal / requireAgent gate).
    const users = await userModel.updateMany(
      { role: { $in: [...LEGACY_AGENT_ROLES] } },
      { $set: { role: GENERIC_AGENT_ROLE, isAgent: true } }
    );
    console.log(`Users migrated to ${GENERIC_AGENT_ROLE}: ${users.modifiedCount}`);

    // 1b. Backfill accounts already on AGENT (or run before the flag existed).
    const backfilled = await userModel.updateMany(
      { role: GENERIC_AGENT_ROLE, isAgent: { $ne: true } },
      { $set: { isAgent: true } }
    );
    console.log(`isAgent flag backfilled: ${backfilled.modifiedCount}`);

    // 2. Remove the four obsolete role documents.
    const roles = await roleModel.deleteMany({
      name: { $in: [...LEGACY_AGENT_ROLES] },
    });
    console.log(`Legacy agent role docs deleted: ${roles.deletedCount}`);

    // 3. Re-seed every role from constants/roles.ts (creates AGENT).
    for (const [roleName, permissions] of roleRights.entries()) {
      const roleData = {
        name: roleName,
        permissions: permissions as UserRightEnum[],
        modules: inferModules(permissions),
        isStatic: true,
        description: `System defined ${roleName} role`,
      };

      await roleModel.findOneAndUpdate({ name: roleName }, roleData, {
        upsert: true,
        new: true,
      });
      console.log(`Seeded/Updated role: ${roleName}`);
    }

    // 4. Safety net: SUPER_ADMIN keeps every permission, including new ones.
    await roleModel.findOneAndUpdate(
      { name: "SUPER_ADMIN" },
      {
        permissions: Object.values(UserRightEnum),
        modules: Object.values(ModuleEnum),
        isStatic: true,
        description: "System defined SUPER_ADMIN role with all permissions and modules",
      },
      { upsert: true, new: true }
    );
    console.log("SUPER_ADMIN granted all permissions");

    console.log("Migration completed successfully");
    process.exit(0);
  } catch (error) {
    console.error("Migration failed:", error);
    process.exit(1);
  }
};

migrateGenericAgentRole();
