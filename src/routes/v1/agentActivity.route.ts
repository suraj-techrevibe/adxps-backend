import { Router } from "express";

import { agentController } from "../../controllers";
import { UserRightEnum } from "../../lib/enums";
import { authenticate, validate } from "../../middlewares";
import { agentValidation } from "../../validations";

const router = Router();

router.get(
  "/",
  authenticate(UserRightEnum.VIEW_AGENT_ACTIVITIES),
  validate(agentValidation.getAgentActivitiesQuery),
  agentController.getGlobalActivities
);

export default router;
