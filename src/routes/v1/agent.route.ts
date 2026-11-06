import { Router } from "express";

import { agentController } from "../../controllers";
import { UserRightEnum } from "../../lib/enums";
import { authenticate, authenticateAny, requireAgent, validate } from "../../middlewares";
import { agentValidation } from "../../validations";

const router = Router();

const VIEW_AGENT_PERMISSIONS = [
  UserRightEnum.VIEW_AGENTS,
  UserRightEnum.VIEW_EVENT_AGENTS,
  UserRightEnum.VIEW_TRAVEL_AGENTS,
  UserRightEnum.VIEW_CONSULT_AGENTS,
  UserRightEnum.VIEW_TAXATION_AGENTS,
];

const MANAGE_AGENT_PERMISSIONS = [
  UserRightEnum.MANAGE_AGENTS,
  UserRightEnum.MANAGE_EVENT_AGENTS,
  UserRightEnum.MANAGE_TRAVEL_AGENTS,
  UserRightEnum.MANAGE_CONSULT_AGENTS,
  UserRightEnum.MANAGE_TAXATION_AGENTS,
];

const VIEW_AGENT_ACTIVITY_PERMISSIONS = [
  UserRightEnum.VIEW_AGENT_ACTIVITIES,
  ...VIEW_AGENT_PERMISSIONS,
];

const VIEW_AGENT_SESSION_PERMISSIONS = [
  UserRightEnum.VIEW_AGENT_SESSIONS,
  ...VIEW_AGENT_PERMISSIONS,
];

router.get(
  "/summary",
  authenticate(UserRightEnum.VIEW_AGENTS),
  agentController.getAgentSummary
);

router.get(
  "/me/activities",
  authenticate(UserRightEnum.VIEW_OWN_AGENT_ACTIVITIES),
  requireAgent,
  validate(agentValidation.getAgentActivitiesQuery),
  agentController.getMyActivities
);

router.get(
  "/me/sessions",
  authenticate(UserRightEnum.VIEW_OWN_AGENT_SESSIONS),
  requireAgent,
  validate(agentValidation.getMySessions),
  agentController.getMySessions
);

// --- Agent self-service (broker) endpoints -------------------------------
// Agents are view-only + invite: they see their own profile/KPIs, the users
// they invited, and everything those clients did across modules (derived from
// source records — see clientActivity.service).

router.get(
  "/me/summary",
  authenticateAny(
    UserRightEnum.VIEW_OWN_CLIENTS,
    UserRightEnum.VIEW_OWN_AGENT_ACTIVITIES
  ),
  requireAgent,
  agentController.getMySummary
);

router.get(
  "/me/clients",
  authenticate(UserRightEnum.VIEW_OWN_CLIENTS),
  requireAgent,
  validate(agentValidation.getMyClients),
  agentController.getMyClients
);

router.get(
  "/me/clients/:clientId",
  authenticate(UserRightEnum.VIEW_OWN_CLIENTS),
  requireAgent,
  validate(agentValidation.getMyClient),
  agentController.getMyClient
);

router.get(
  "/me/client-activity",
  authenticate(UserRightEnum.VIEW_OWN_CLIENTS),
  requireAgent,
  validate(agentValidation.getMyClientActivity),
  agentController.getMyClientActivity
);

router.get(
  "/",
  authenticateAny(...VIEW_AGENT_PERMISSIONS),
  validate(agentValidation.getAgents),
  agentController.getAgents
);

router.get(
  "/:agentId",
  authenticateAny(...VIEW_AGENT_PERMISSIONS),
  validate(agentValidation.getAgentById),
  agentController.getAgentById
);

router.patch(
  "/:agentId/status",
  authenticateAny(...MANAGE_AGENT_PERMISSIONS),
  validate(agentValidation.updateAgentStatus),
  agentController.updateAgentStatus
);

router.get(
  "/:agentId/activities",
  authenticateAny(...VIEW_AGENT_ACTIVITY_PERMISSIONS),
  validate(agentValidation.getAgentActivities),
  agentController.getAgentActivities
);

router.get(
  "/:agentId/sessions",
  authenticateAny(...VIEW_AGENT_SESSION_PERMISSIONS),
  validate(agentValidation.getAgentSessions),
  agentController.getAgentSessions
);

export default router;
