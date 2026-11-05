import mongoose from "mongoose";

import { config } from "../../constants/config";
import { roleModel } from "../../models";
import { logger } from "../../utils/logger";

const legacyToCurrent: Record<string, string> = {
  "GET_KIRTAN_SAA NJH_VOLUNTEERS": "GET_KIRTAN_SAANJH_VOLUNTEERS",
  "MANAGE_KIRTAN_SAA NJH_VOLUNTEERS": "MANAGE_KIRTAN_SAANJH_VOLUNTEERS",
  "GET_KIRTAN_SAA NJH_PARTNERS": "GET_KIRTAN_SAANJH_PARTNERS",
  "MANAGE_KIRTAN_SAA NJH_PARTNERS": "MANAGE_KIRTAN_SAANJH_PARTNERS",
  "GET_KIRTAN_SAA NJH_DONATIONS": "GET_KIRTAN_SAANJH_DONATIONS",
  "MANAGE_KIRTAN_SAA NJH_DONATIONS": "MANAGE_KIRTAN_SAANJH_DONATIONS",
  "GET_KIRTAN_SAA NJH_COMMUNITY_UPDATES": "GET_KIRTAN_SAANJH_COMMUNITY_UPDATES",
  "MANAGE_KIRTAN_SAA NJH_COMMUNITY_UPDATES":
    "MANAGE_KIRTAN_SAANJH_COMMUNITY_UPDATES",
  "GET_KIRTAN_SAA NJH_CONTENT": "GET_KIRTAN_SAANJH_CONTENT",
  "MANAGE_KIRTAN_SAA NJH_CONTENT": "MANAGE_KIRTAN_SAANJH_CONTENT",
};

async function renameKirtanSaanjhPermissions() {
  try {
    logger.info("Starting Kirtan Saanjh permission rename migration");
    await mongoose.connect(config.mongoose.url, config.mongoose.options);
    logger.info("Connected to MongoDB");
    const roles = await roleModel.find({
      permissions: { $in: Object.keys(legacyToCurrent) },
    });
    logger.info(
      `Found ${roles.length} role(s) containing legacy permission keys`
    );
    let updated = 0;

    for (const role of roles) {
      const permissions = [
        ...new Set(
          role.permissions.map(
            (permission) => legacyToCurrent[permission] ?? permission
          )
        ),
      ];
      const result = await roleModel.collection.updateOne(
        { _id: role._id },
        { $set: { permissions } }
      );
      if (result.modifiedCount === 1) updated += 1;
      logger.info(
        `Processed role: ${role.name} (${result.modifiedCount} updated)`
      );
    }

    logger.info(
      `Updated ${updated} role(s) with Kirtan Saanjh permission keys`
    );
  } catch (error) {
    logger.error(error);
  } finally {
    if (mongoose.connection.readyState !== 0) await mongoose.disconnect();
    process.exit(0);
  }
}

export { renameKirtanSaanjhPermissions };

void renameKirtanSaanjhPermissions();
