import httpStatus from "http-status";

import { userModel } from "../models";
import { ApiError } from "../utils/apiError";
import { AgentStatusEnum } from "../lib/enums";
import * as agentActivityService from "./agentActivity.service";
import * as agentSessionService from "./agentSession.service";

// Matches the generic `AGENT` role as well as any legacy/custom `*_AGENT`
// slug (e.g. EVENT_AGENT) that has not been migrated yet.
const AGENT_ROLE_PATTERN = /(?:^|_)AGENT$/;

function isAgentRole(role?: string | null) {
  return Boolean(role && AGENT_ROLE_PATTERN.test(role));
}

async function queryAgents(options: {
  search?: string;
  moduleId?: string;
  agentStatus?: AgentStatusEnum;
  page: number;
  limit: number;
}) {
  const filter: Record<string, unknown> = {
    role: AGENT_ROLE_PATTERN,
    isDeleted: { $ne: true },
  };

  if (options.moduleId) filter.moduleId = options.moduleId;
  if (options.agentStatus) filter.agentStatus = options.agentStatus;
  if (options.search) {
    const searchRegex = new RegExp(options.search, "i");
    filter.$or = [
      { name: searchRegex },
      { email: searchRegex },
      { phone: searchRegex },
    ];
  }

  return userModel.paginate(filter, {
    page: options.page,
    limit: options.limit,
    sortBy: "createdAt:desc",
    select: "name email phone role agentStatus moduleId managedBy avatar isEmailVerified createdAt updatedAt",
  } as any);
}

async function getAgentById(agentId: string) {
  const agent = await userModel.findById(agentId);
  if (!agent || agent.isDeleted) {
    throw new ApiError(httpStatus.NOT_FOUND, "Agent not found");
  }
  if (!isAgentRole(agent.role)) {
    throw new ApiError(httpStatus.BAD_REQUEST, "User is not an agent");
  }
  return agent;
}

async function updateAgentStatus(agentId: string, agentStatus: AgentStatusEnum) {
  const agent = await getAgentById(agentId);
  agent.agentStatus = agentStatus;
  await agent.save();
  return agent;
}

async function getAgentOverview(agentId: string) {
  const agent = await getAgentById(agentId);
  const [activitySummary, sessionStats, recentActivities] = await Promise.all([
    agentActivityService.getSummary(agent.id),
    agentSessionService.getSessionStats(agent.id),
    agentActivityService.queryActivities({
      agentId: agent.id,
      page: 1,
      limit: 10,
    }),
  ]);

  return {
    agent,
    activitySummary,
    sessionStats,
    recentActivities: recentActivities.results,
  };
}

async function getAgentDirectorySummary() {
  const [total, active, pending, inactive, terminated] = await Promise.all([
    userModel.countDocuments({ role: AGENT_ROLE_PATTERN, isDeleted: { $ne: true } }),
    userModel.countDocuments({
      role: AGENT_ROLE_PATTERN,
      agentStatus: AgentStatusEnum.ACTIVE,
      isDeleted: { $ne: true },
    }),
    userModel.countDocuments({
      role: AGENT_ROLE_PATTERN,
      agentStatus: AgentStatusEnum.PENDING,
      isDeleted: { $ne: true },
    }),
    userModel.countDocuments({
      role: AGENT_ROLE_PATTERN,
      agentStatus: AgentStatusEnum.INACTIVE,
      isDeleted: { $ne: true },
    }),
    userModel.countDocuments({
      role: AGENT_ROLE_PATTERN,
      agentStatus: AgentStatusEnum.TERMINATED,
      isDeleted: { $ne: true },
    }),
  ]);

  const [activitySummary, sessionStats] = await Promise.all([
    agentActivityService.getSummary(),
    agentSessionService.getSessionStats(),
  ]);

  return {
    total,
    active,
    pending,
    inactive,
    terminated,
    activitiesToday: activitySummary.today,
    activitiesThisWeek: activitySummary.week,
    activeSessions: sessionStats.activeSessions,
    lastActivityAt: activitySummary.lastActivityAt,
  };
}

export {
  isAgentRole,
  queryAgents,
  getAgentById,
  updateAgentStatus,
  getAgentOverview,
  getAgentDirectorySummary,
};
