import mongoose from "mongoose";
import { config } from "../constants/config";
import { roleModel, ModuleEnum } from "../models";
import { UserRightEnum } from "../lib/enums";

const assignSuperAdminAllPermissions = async () => {
  try {
    await mongoose.connect(config.mongoose.url);
    console.log("Connected to MongoDB");

    const allPermissions = Object.values(UserRightEnum);
    const allModules = Object.values(ModuleEnum);

    const result = await roleModel.findOneAndUpdate(
      { name: "SUPER_ADMIN" },
      {
        name: "SUPER_ADMIN",
        permissions: allPermissions,
        modules: allModules,
        isStatic: true,
        description: "System defined SUPER_ADMIN role with all permissions and modules",
      },
      { upsert: true, new: true }
    );

    console.log(`SUPER_ADMIN role updated successfully`);
    console.log(`Permissions assigned: ${result.permissions.length}`);
    console.log(`Modules assigned: ${result.modules.length}`);

    process.exit(0);
  } catch (error) {
    console.error("Script failed:", error);
    process.exit(1);
  }
};

assignSuperAdminAllPermissions();
