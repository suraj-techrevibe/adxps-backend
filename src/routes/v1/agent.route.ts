import { Router } from "express";
import { userValidation } from "../../validations";
import { agentController, agentReferralController } from "../../controllers";
import { authenticate, validate } from "../../middlewares";
import { UserRightEnum } from "../../lib/enums/userRight.enum";
import { agentReferralValidation } from "../../validations";

const router = Router();

router.post(
  "/referrals",
  authenticate(),
  validate(agentReferralValidation.createReferral),
  agentReferralController.createReferral
);

router.get(
  "/referrals",
  authenticate(),
  validate(agentReferralValidation.getMyReferrals),
  agentReferralController.getMyReferrals
);

router.post(
  "/",
  authenticate(UserRightEnum.CREATE_AGENTS),
  validate(userValidation.createAgent),
  agentController.createAgent
);

router.get(
  "/",
  authenticate(UserRightEnum.VIEW_AGENTS),
  agentController.getAgentsByAdmin
);

router.get(
  "/hierarchy-stats",
  authenticate(UserRightEnum.VIEW_HIERARCHY_ANALYTICS),
  agentController.getHierarchyStats
);

router.get(
  "/search",
  authenticate(UserRightEnum.VIEW_AGENTS),
  agentController.searchAgents
);

router.put(
  "/bulk/status",
  authenticate(UserRightEnum.MANAGE_AGENTS),
  agentController.bulkUpdateAgentStatus
);

router.post(
  "/bulk/assign",
  authenticate(UserRightEnum.MANAGE_AGENTS),
  agentController.bulkAssignUsersToAgent
);

router.get(
  "/module/:moduleId",
  authenticate(UserRightEnum.MANAGE_AGENTS),
  agentController.getAgentsByModule
);

router.post(
  "/assign-user",
  authenticate(UserRightEnum.MANAGE_AGENTS),
  validate(userValidation.assignUserToAgent),
  agentController.assignUserToAgent
);

router.get(
  "/:agentId/users",
  authenticate(UserRightEnum.MANAGE_AGENTS),
  agentController.getManagedUsersByAgent
);

router.delete(
  "/:agentId/remove-user/:userId",
  authenticate(UserRightEnum.MANAGE_AGENTS),
  agentController.removeUserFromAgent
);

router.patch(
  "/:agentId/status",
  authenticate(UserRightEnum.MANAGE_AGENTS),
  validate(userValidation.updateAgentStatus),
  agentController.updateAgentStatus
);

router.get(
  "/:agentId/performance",
  authenticate(UserRightEnum.VIEW_AGENTS),
  agentController.getAgentPerformance
);

router.get(
  "/:agentId/activity",
  authenticate(UserRightEnum.VIEW_AGENTS),
  agentController.getAgentActivityLog
);

router.get(
  "/:agentId",
  authenticate(UserRightEnum.VIEW_AGENTS),
  agentController.getAgentById
);

router.delete(
  "/:agentId",
  authenticate(UserRightEnum.DELETE_AGENTS),
  agentController.deleteAgent
);

export default router;
