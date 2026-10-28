import express from "express";

import { UserRightEnum } from "../../lib/enums";
import { userController } from "../../controllers";
import { userValidation } from "../../validations";
import { authenticate, validate, upload } from "../../middlewares";

const router = express.Router();

router
  .route("/")
  .get(
    authenticate(UserRightEnum.GET_USERS),
    validate(userValidation.getUsers),
    userController.getUsers
  );

router.post(
  "/invite",
  authenticate(UserRightEnum.MANAGE_USERS),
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

router
  .route("/:userId")
  .get(
    authenticate(UserRightEnum.GET_USERS),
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
    authenticate(),
    upload.single("avatar"),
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
