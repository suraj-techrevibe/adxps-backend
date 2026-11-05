import mongoose from "mongoose";
import { config } from "../constants/config";
import { roleModel, ModuleEnum } from "../models";
import { roleRights } from "../constants/roles";
import { UserRightEnum } from "../lib/enums";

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

const seedRoles = async () => {
  try {
    await mongoose.connect(config.mongoose.url);
    console.log("Connected to MongoDB");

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

    console.log("Seeding completed successfully");
    process.exit(0);
  } catch (error) {
    console.error("Seeding failed:", error);
    process.exit(1);
  }
};

seedRoles();
