import express from "express";
import httpStatus from "http-status";

import {
  agentActivityService,
  agentService,
  agentSessionService,
  clientActivityService,
} from "../services";
import { HydratedUser } from "../models";
import { catchAsync } from "../utils/catchAsync";
import { ApiError } from "../utils/apiError";
import {
  AgentActivityActionEnum,
  AgentActivityCategoryEnum,
  AgentStatusEnum,
  UserRightEnum,
} from "../lib/enums";

const MODULE_PERMISSION_MAP: Array<[UserRightEnum, string]> = [
  [UserRightEnum.VIEW_EVENT_AGENTS, "EVENTS"],
  [UserRightEnum.VIEW_TRAVEL_AGENTS, "TRAVEL"],
  [UserRightEnum.VIEW_CONSULT_AGENTS, "CONSULT"],
  [UserRightEnum.VIEW_TAXATION_AGENTS, "TAXATION"],
];

function getActor(req: express.Request) {
  const actor = req.user as HydratedUser | undefined;
  if (!actor) {
    throw new ApiError(httpStatus.UNAUTHORIZED, "User not authenticated");
  }
  return actor;
}

function getActorPermissions(req: express.Request) {
  return ((req.user as any)?.authorizedPermissions ?? []) as string[];
}

function resolveModuleScope(req: express.Request) {
  const permissions = getActorPermissions(req);
  if (permissions.includes(UserRightEnum.VIEW_AGENTS)) return undefined;
  return MODULE_PERMISSION_MAP.find(([permission]) =>
    permissions.includes(permission)
  )?.[1];
}

function assertAgentInScope(
  req: express.Request,
  agent: { moduleId?: string | null }
) {
  const scope = resolveModuleScope(req);
  if (scope && agent.moduleId !== scope) {
    throw new ApiError(httpStatus.FORBIDDEN, "Access denied");
  }
}

const getAgents = catchAsync(
  async (req: express.Request, res: express.Response) => {
    const query = req.query as Record<string, string | undefined>;
    const scope = resolveModuleScope(req);

    const result = await agentService.queryAgents({
      search: query.search,
      moduleId: scope ?? query.moduleId,
      agentStatus: query.agentStatus as AgentStatusEnum | undefined,
      page: Math.max(1, Number(query.page ?? 1)),
      limit: Math.min(100, Math.max(1, Number(query.limit ?? 25))),
    });

    res.status(httpStatus.OK).send(result);
  }
);

const getAgentSummary = catchAsync(
  async (_req: express.Request, res: express.Response) => {
    const summary = await agentService.getAgentDirectorySummary();
    res.status(httpStatus.OK).send(summary);
  }
);

const getAgentById = catchAsync(
  async (req: express.Request, res: express.Response) => {
    const agent = await agentService.getAgentById(req.params.agentId as string);
    assertAgentInScope(req, agent);

    const overview = await agentService.getAgentOverview(agent.id);
    res.status(httpStatus.OK).send(overview);
  }
);

const updateAgentStatus = catchAsync(
  async (req: express.Request, res: express.Response) => {
    const agent = await agentService.getAgentById(req.params.agentId as string);
    assertAgentInScope(req, agent);

    const updated = await agentService.updateAgentStatus(
      agent.id,
      req.body.agentStatus as AgentStatusEnum
    );
    res.status(httpStatus.OK).send(updated);
  }
);

const getAgentActivities = catchAsync(
  async (req: express.Request, res: express.Response) => {
    const agent = await agentService.getAgentById(req.params.agentId as string);
    assertAgentInScope(req, agent);

    const query = req.query as Record<string, string | undefined>;
    const result = await agentActivityService.getTimeline(agent.id, {
      category: query.category as AgentActivityCategoryEnum | undefined,
      action: query.action as AgentActivityActionEnum | undefined,
      from: query.from ? new Date(query.from) : undefined,
      to: query.to ? new Date(query.to) : undefined,
      page: Math.max(1, Number(query.page ?? 1)),
      limit: Math.min(100, Math.max(1, Number(query.limit ?? 25))),
    });

    res.status(httpStatus.OK).send(result);
  }
);

const getAgentSessions = catchAsync(
  async (req: express.Request, res: express.Response) => {
    const agent = await agentService.getAgentById(req.params.agentId as string);
    assertAgentInScope(req, agent);

    const query = req.query as Record<string, string | undefined>;
    const result = await agentSessionService.querySessions({
      agentId: agent.id,
      activeOnly: query.activeOnly === "true",
      from: query.from ? new Date(query.from) : undefined,
      to: query.to ? new Date(query.to) : undefined,
      page: Math.max(1, Number(query.page ?? 1)),
      limit: Math.min(100, Math.max(1, Number(query.limit ?? 25))),
    });

    res.status(httpStatus.OK).send(result);
  }
);

const getMyActivities = catchAsync(
  async (req: express.Request, res: express.Response) => {
    const actor = getActor(req);
    const query = req.query as Record<string, string | undefined>;

    const result = await agentActivityService.getTimeline(actor.id, {
      category: query.category as AgentActivityCategoryEnum | undefined,
      action: query.action as AgentActivityActionEnum | undefined,
      from: query.from ? new Date(query.from) : undefined,
      to: query.to ? new Date(query.to) : undefined,
      page: Math.max(1, Number(query.page ?? 1)),
      limit: Math.min(100, Math.max(1, Number(query.limit ?? 25))),
    });

    res.status(httpStatus.OK).send(result);
  }
);

const getMySessions = catchAsync(
  async (req: express.Request, res: express.Response) => {
    const actor = getActor(req);
    const query = req.query as Record<string, string | undefined>;

    const result = await agentSessionService.querySessions({
      agentId: actor.id,
      activeOnly: query.activeOnly === "true",
      from: query.from ? new Date(query.from) : undefined,
      to: query.to ? new Date(query.to) : undefined,
      page: Math.max(1, Number(query.page ?? 1)),
      limit: Math.min(100, Math.max(1, Number(query.limit ?? 25))),
    });

    res.status(httpStatus.OK).send(result);
  }
);

const getMySummary = catchAsync(
  async (req: express.Request, res: express.Response) => {
    const actor = getActor(req);
    const summary = await clientActivityService.getMySummary(actor.id);
    res.status(httpStatus.OK).send(summary);
  }
);

const getMyClients = catchAsync(
  async (req: express.Request, res: express.Response) => {
    const actor = getActor(req);
    const query = req.query as Record<string, string | undefined>;

    const result = await clientActivityService.queryMyClients(actor.id, {
      search: query.search,
      page: Math.max(1, Number(query.page ?? 1)),
      limit: Math.min(100, Math.max(1, Number(query.limit ?? 25))),
    });

    res.status(httpStatus.OK).send(result);
  }
);

const getMyClient = catchAsync(
  async (req: express.Request, res: express.Response) => {
    const actor = getActor(req);
    const query = req.query as Record<string, string | undefined>;

    const result = await clientActivityService.getClientDetail(
      actor.id,
      req.params.clientId as string,
      {
        page: Math.max(1, Number(query.page ?? 1)),
        limit: Math.min(100, Number(query.limit ?? 25) || 25),
      }
    );

    res.status(httpStatus.OK).send(result);
  }
);

const getMyClientActivity = catchAsync(
  async (req: express.Request, res: express.Response) => {
    const actor = getActor(req);
    const query = req.query as Record<string, string | undefined>;

    const result = await clientActivityService.queryClientActivity({
      agentId: actor.id,
      kind: query.kind as any,
      source: query.source,
      module: query.module,
      from: query.from ? new Date(query.from) : undefined,
      to: query.to ? new Date(query.to) : undefined,
      page: Math.max(1, Number(query.page ?? 1)),
      limit: Math.min(100, Math.max(1, Number(query.limit ?? 25))),
    });

    res.status(httpStatus.OK).send(result);
  }
);

const getGlobalActivities = catchAsync(
  async (req: express.Request, res: express.Response) => {
    const query = req.query as Record<string, string | undefined>;
    const result = await agentActivityService.queryActivities({
      agentId: query.agentId,
      category: query.category as AgentActivityCategoryEnum | undefined,
      action: query.action as AgentActivityActionEnum | undefined,
      entityType: query.entityType,
      entityId: query.entityId,
      from: query.from ? new Date(query.from) : undefined,
      to: query.to ? new Date(query.to) : undefined,
      page: Math.max(1, Number(query.page ?? 1)),
      limit: Math.min(100, Math.max(1, Number(query.limit ?? 25))),
    });

    res.status(httpStatus.OK).send(result);
  }
);

export {
  getAgents,
  getAgentSummary,
  getAgentById,
  updateAgentStatus,
  getAgentActivities,
  getAgentSessions,
  getMyActivities,
  getMySessions,
  getMySummary,
  getMyClients,
  getMyClient,
  getMyClientActivity,
  getGlobalActivities,
};
