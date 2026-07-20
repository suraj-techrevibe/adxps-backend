import express from "express";

import { UserRightEnum } from "../../lib/enums";
import { voucherValidation } from "../../validations";
import { voucherController } from "../../controllers";
import { authenticate, validate } from "../../middlewares";

const router = express.Router();

router
  .route("/")
  .get(
    authenticate(UserRightEnum.GET_VOUCHERS),
    validate(voucherValidation.getVouchers),
    voucherController.getVouchers
  );

router
  .route("/me")
  .get(
    authenticate(),
    validate(voucherValidation.getMyVouchers),
    voucherController.getMyVouchers
  );

router
  .route("/convert")
  .post(
    authenticate(),
    validate(voucherValidation.convertLoyaltyPointsToVoucher),
    voucherController.convertLoyaltyPointsToVoucher
  );

router
  .route("/:voucherId")
  .get(
    authenticate(UserRightEnum.GET_VOUCHERS),
    validate(voucherValidation.getVoucherById),
    voucherController.getVoucherById
  )
  .delete(
    authenticate(UserRightEnum.MANAGE_VOUCHERS),
    validate(voucherValidation.deleteVoucherById),
    voucherController.deleteVoucher
  );

router
  .route("/:voucherId/status")
  .patch(
    authenticate(UserRightEnum.MANAGE_VOUCHERS),
    validate(voucherValidation.changeVoucherStatusById),
    voucherController.changeVoucherStatusById
  );

export default router;
