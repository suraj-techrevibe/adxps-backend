import express from "express";
import { authenticate } from "../../middlewares/auth.middleware";
import { validate } from "../../middlewares/validate.middleware";
import * as roleValidation from "../../validations/role.validation";
import * as roleController from "../../controllers/role.controller";
import { UserRightEnum } from "../../lib/enums/userRight.enum";

const router = express.Router();

router
  .route("/")
  .post(
    authenticate(UserRightEnum.MANAGE_USERS), // Using a high-level right for now, or we can define a specific MANAGE_ROLES if needed
    validate(roleValidation.createRole),
    roleController.createRole
  )
  .get(
    authenticate(), // Any authenticated user can list roles (not sensitive)
    validate(roleValidation.queryRoles),
    roleController.getRoles
  );

router.get("/metadata", authenticate(UserRightEnum.GET_USERS), roleController.getMetadata);

router
  .route("/:roleId")
  .get(
    authenticate(UserRightEnum.GET_USERS),
    validate(roleValidation.getRole),
    roleController.getRole
  )
  .patch(
    authenticate(UserRightEnum.MANAGE_USERS),
    validate(roleValidation.updateRole),
    roleController.updateRole
  )
  .delete(
    authenticate(UserRightEnum.MANAGE_USERS),
    validate(roleValidation.deleteRole),
    roleController.deleteRole
  );

export default router;
