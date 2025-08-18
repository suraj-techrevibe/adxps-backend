import express from "express";

import { remitController } from "../../controllers";
import { remitValidation } from "../../validations";
import { authenticate, validate } from "../../middlewares";

const router = express.Router();

router
  .route("/currencies")
  .get(
    validate(remitValidation.getRemitCurrencies),
    remitController.getRemitCurrencies
  )
  .post(
    authenticate("manageCurrencies"),
    validate(remitValidation.createRemitCurrency),
    remitController.createRemitCurrency
  );

router
  .route("/currencies/:currencyId")
  .get(
    validate(remitValidation.getRemitCurrency),
    remitController.getRemitCurrency
  )
  .patch(
    authenticate("manageCurrencies"),
    validate(remitValidation.updateRemitCurrency),
    remitController.updateRemitCurrency
  )
  .delete(
    authenticate("manageCurrencies"),
    validate(remitValidation.deleteRemitCurrency),
    remitController.deleteRemitCurrency
  );

export default router;
