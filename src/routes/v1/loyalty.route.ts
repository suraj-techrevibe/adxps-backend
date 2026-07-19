import express from "express";

import { UserRightEnum } from "../../lib/enums";
import { loyaltyValidation } from "../../validations";
import { loyaltyController } from "../../controllers";
import { authenticate, validate } from "../../middlewares";

const router = express.Router();

router
  .route("/transactions")
  .get(
    authenticate(UserRightEnum.GET_LOYALTY_TRANSACTIONS),
    validate(loyaltyValidation.getLoyaltyTransactions),
    loyaltyController.getLoyaltyTransactions
  );

router
  .route("/transactions/me")
  .get(
    authenticate(),
    validate(loyaltyValidation.getMyLoyaltyTransactions),
    loyaltyController.getMyLoyaltyTransactions
  );

router
  .route("/transactions/:transactionId")
  .delete(
    authenticate(UserRightEnum.MANAGE_LOYALTY_TRANSACTIONS),
    validate(loyaltyValidation.deleteLoyaltyTransactionById),
    loyaltyController.deleteLoyaltyTransaction
  );

export default router;
