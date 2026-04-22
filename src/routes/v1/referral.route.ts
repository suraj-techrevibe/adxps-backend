import express from "express";

import { referralController } from "../../controllers";
import { authenticate } from "../../middlewares";

const router = express.Router();

router.route("/me").get(authenticate(), referralController.getMyReferralOverview);

export default router;