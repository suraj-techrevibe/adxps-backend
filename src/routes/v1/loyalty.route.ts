import express from "express";

import { UserRightEnum } from "../../lib/enums";
import { loyaltyValidtion } from "../../validations";
import { loyaltyController } from "../../controllers";
import { authenticate, validate } from "../../middlewares";

const router = express.Router();

router
  .route("/transactions")
  .get(
    authenticate(UserRightEnum.GET_LOYALTY_TRANSACTIONS),
    validate(loyaltyValidtion.getLoyaltyTransactions),
    loyaltyController.getLoyaltyTransactions
  );

export default router;
