import express from "express";

import { UserRightEnum } from "../../lib/enums";
import { userController } from "../../controllers";
import { userValidation } from "../../validations";
import {
  authenticate,
  authenticateAny,
  validate,
  uploadImage,
  requireAgent,
} from "../../middlewares";
import { createRateLimiter } from "../../middlewares/rateLimit.middleware";

const router = express.Router();

router
  .route("/")
  .get(
    // Agents hold VIEW_OWN_CLIENTS instead of GET_USERS; the controller scopes
    // their results to users they own.
    authenticateAny(UserRightEnum.GET_USERS, UserRightEnum.VIEW_OWN_CLIENTS),
    validate(userValidation.getUsers),
    userController.getUsers
  );

router.post(
  "/invite",
  // Agents invite their own clients; callers with a create-agent right may
  // invite agent accounts without needing the broader MANAGE_USERS right.
  authenticateAny(
    UserRightEnum.MANAGE_USERS,
    UserRightEnum.INVITE_CLIENTS,
    UserRightEnum.CREATE_AGENTS,
    UserRightEnum.CREATE_EVENT_AGENTS,
    UserRightEnum.CREATE_TRAVEL_AGENTS,
    UserRightEnum.CREATE_CONSULT_AGENTS,
    UserRightEnum.CREATE_TAXATION_AGENTS,
  ),
  validate(userValidation.inviteUser),
  userController.inviteUser
);

router.post(
  "/:userId/invitation/resend",
  authenticate(UserRightEnum.MANAGE_USERS),
  validate(userValidation.getUserById),
  userController.resendUserInvitation,
);

router.post(
  "/:userId/invitation/revoke",
  authenticate(UserRightEnum.MANAGE_USERS),
  validate(userValidation.getUserById),
  userController.revokeUserInvitation,
);

router.route("/me").get(authenticate(), userController.getMyProfile);

router
  .route("/me")
  .patch(
    authenticate(),
    validate(userValidation.updateMyProfile),
    userController.updateMyProfile
  );

router.get("/me/clients", authenticate(), requireAgent, userController.getMyClients);
router.post(
  "/me/clients",
  authenticate(),
  requireAgent,
  validate(userValidation.agentInviteClient),
  userController.inviteMyClient,
);
router.post(
  "/me/clients/invite",
  authenticate(),
  requireAgent,
  validate(userValidation.agentInviteClient),
  userController.inviteMyClient,
);
router.get(
  "/me/clients/:clientId/activities",
  authenticate(),
  requireAgent,
  validate(userValidation.getClientActivities),
  userController.getClientActivities,
);

router
  .route("/:userId")
  .get(
    authenticateAny(UserRightEnum.GET_USERS, UserRightEnum.VIEW_OWN_CLIENTS),
    validate(userValidation.getUserById),
    userController.getUserById
  );

router
  .route("/:userId/role")
  .patch(
    authenticate(UserRightEnum.MANAGE_USERS),
    validate(userValidation.updateUserRoleById),
    userController.updateUserRoleById
  );

router
  .route("/:userId")
  .delete(
    authenticate(UserRightEnum.MANAGE_USERS),
    userController.deleteUser
  );

// Avatar management routes
router
  .route("/me/avatar")
  .post(
    createRateLimiter(10, 15),
    authenticate(),
    uploadImage("avatar"),
    userController.uploadAvatar
  )
  .delete(
    authenticate(),
    userController.deleteAvatar
  );

// Address management routes
router
  .route("/me/addresses")
  .post(
    authenticate(),
    validate(userValidation.addAddress),
    userController.addAddress
  );

router
  .route("/me/addresses/:addressId")
  .put(
    authenticate(),
    validate(userValidation.updateAddress),
    userController.updateAddress
  )
  .delete(
    authenticate(),
    userController.deleteAddress
  )
  .patch(
    authenticate(),
    userController.setDefaultAddress
  );

export default router;
