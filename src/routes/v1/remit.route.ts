import express from "express";

import { UserRightEnum } from "../../lib/enums";
import { remitController } from "../../controllers";
import { remitValidation } from "../../validations";
import { authenticate, validate } from "../../middlewares";

const router = express.Router();

router
  .route("/currencies")
  .get(
    authenticate(UserRightEnum.GET_CURRENCIES),
    validate(remitValidation.getRemitCurrencies),
    remitController.getRemitCurrencies
  )
  .post(
    authenticate(UserRightEnum.MANAGE_CURRENCIES),
    validate(remitValidation.createRemitCurrency),
    remitController.createRemitCurrency
  );

router
  .route("/currencies/public")
  .get(
    validate(remitValidation.getPublicRemitCurrencies),
    remitController.getPublicRemitCurrencies
  );

router
  .route("/currencies/public/:currencyId")
  .get(
    validate(remitValidation.getPublicRemitCurrency),
    remitController.getPublicRemitCurrency
  );

router
  .route("/currencies/:currencyId")
  .get(
    authenticate(UserRightEnum.GET_CURRENCIES),
    validate(remitValidation.getRemitCurrency),
    remitController.getRemitCurrency
  )
  .patch(
    authenticate(UserRightEnum.MANAGE_CURRENCIES),
    validate(remitValidation.updateRemitCurrency),
    remitController.updateRemitCurrency
  )
  .delete(
    authenticate(UserRightEnum.MANAGE_CURRENCIES),
    validate(remitValidation.deleteRemitCurrency),
    remitController.deleteRemitCurrency
  );

export default router;
