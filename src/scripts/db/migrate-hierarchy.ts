import mongoose from "mongoose";

import { userModel } from "../../models";
import { AgentStatusEnum } from "../../lib/enums/agentStatus.enum";

async function migrateHierarchyFields() {
  try {
    console.log("Starting hierarchy migration...");

    // Connect to database if not already connected
    if (mongoose.connection.readyState === 0) {
      await mongoose.connect(process.env.MONGODB_URI as string);
    }

    // Get all users
    const users = await userModel.find({});

    console.log(`Found ${users.length} users to migrate`);

    let updatedCount = 0;

    for (const user of users) {
      // Only update if the fields don't exist or are null
      const needsUpdate = 
        user.managedBy === undefined || 
        user.agentId === undefined || 
        user.moduleId === undefined || 
        user.agentStatus === undefined;

      if (needsUpdate) {
        // Set default values for hierarchy fields
        user.managedBy = user.managedBy || null;
        user.agentId = user.agentId || null;
        user.moduleId = user.moduleId || null;
        user.agentStatus = user.agentStatus || AgentStatusEnum.ACTIVE;

        await user.save();
        updatedCount++;
      }
    }

    console.log(`Migration completed. Updated ${updatedCount} users.`);
    console.log("Hierarchy fields migration successful!");

  } catch (error) {
    console.error("Migration failed:", error);
    process.exit(1);
  } finally {
    mongoose.connection.close();
  }
}

// Run migration if this file is executed directly
if (require.main === module) {
  migrateHierarchyFields();
}

export { migrateHierarchyFields };