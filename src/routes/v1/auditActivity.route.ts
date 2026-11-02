import { Router } from "express";

import { auditActivityController } from "../../controllers";
import { UserRightEnum } from "../../lib/enums";
import { authenticate } from "../../middlewares";

const router = Router();

router.get("/", authenticate(UserRightEnum.VIEW_AUDIT_ACTIVITIES), auditActivityController.getActivities);

export default router;
