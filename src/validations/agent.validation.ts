import { z } from "zod";
import mongoose from "mongoose";

import { ModuleEnum } from "../models/user.model";
import {
  AgentActivityActionEnum,
  AgentActivityCategoryEnum,
  AgentStatusEnum,
  ClientActivityKindEnum,
} from "../lib/enums";

const objectId = (label: string) =>
  z.string().refine((value) => mongoose.isValidObjectId(value), {
    message: `${label} is invalid`,
  });

const paginationQuery = {
  page: z.coerce.number().int().min(1).optional(),
  limit: z.coerce.number().int().min(1).max(100).optional(),
};

const getAgents = z.object({
  query: z.object({
    search: z.string().trim().optional(),
    moduleId: z.nativeEnum(ModuleEnum).optional(),
    agentStatus: z.nativeEnum(AgentStatusEnum).optional(),
    ...paginationQuery,
  }),
});

type GetAgentsRequest = z.infer<typeof getAgents>;

const getAgentById = z.object({
  params: z.object({
    agentId: objectId("Agent id"),
  }),
});

type GetAgentByIdRequest = z.infer<typeof getAgentById>;

const updateAgentStatus = z.object({
  params: z.object({
    agentId: objectId("Agent id"),
  }),
  body: z.object({
    agentStatus: z.nativeEnum(AgentStatusEnum, {
      required_error: "Agent status is required",
      invalid_type_error: "Agent status is invalid",
    }),
  }),
});

type UpdateAgentStatusRequest = z.infer<typeof updateAgentStatus>;

const getAgentActivities = z.object({
  params: z.object({
    agentId: objectId("Agent id"),
  }),
  query: z.object({
    category: z.nativeEnum(AgentActivityCategoryEnum).optional(),
    action: z.nativeEnum(AgentActivityActionEnum).optional(),
    entityType: z.string().trim().optional(),
    entityId: z.string().trim().optional(),
    from: z.coerce.date().optional(),
    to: z.coerce.date().optional(),
    ...paginationQuery,
  }),
});

type GetAgentActivitiesRequest = z.infer<typeof getAgentActivities>;

const getAgentSessions = z.object({
  params: z.object({
    agentId: objectId("Agent id"),
  }),
  query: z.object({
    activeOnly: z
      .union([z.literal("true"), z.literal("false")])
      .transform((value) => value === "true")
      .optional(),
    from: z.coerce.date().optional(),
    to: z.coerce.date().optional(),
    ...paginationQuery,
  }),
});

type GetAgentSessionsRequest = z.infer<typeof getAgentSessions>;

const getMySessions = z.object({
  query: z.object({
    activeOnly: z
      .union([z.literal("true"), z.literal("false")])
      .transform((value) => value === "true")
      .optional(),
    from: z.coerce.date().optional(),
    to: z.coerce.date().optional(),
    ...paginationQuery,
  }),
});

type GetMySessionsRequest = z.infer<typeof getMySessions>;

const getAgentActivitiesQuery = z.object({
  query: z.object({
    agentId: objectId("Agent id").optional(),
    category: z.nativeEnum(AgentActivityCategoryEnum).optional(),
    action: z.nativeEnum(AgentActivityActionEnum).optional(),
    entityType: z.string().trim().optional(),
    entityId: z.string().trim().optional(),
    from: z.coerce.date().optional(),
    to: z.coerce.date().optional(),
    ...paginationQuery,
  }),
});

type GetAgentActivitiesQueryRequest = z.infer<typeof getAgentActivitiesQuery>;

const getMyClients = z.object({
  query: z.object({
    search: z.string().trim().optional(),
    ...paginationQuery,
  }),
});

type GetMyClientsRequest = z.infer<typeof getMyClients>;

const getMyClient = z.object({
  params: z.object({
    clientId: objectId("Client id"),
  }),
  query: z.object({
    ...paginationQuery,
  }),
});

type GetMyClientRequest = z.infer<typeof getMyClient>;

const getMyClientActivity = z.object({
  query: z.object({
    kind: z.nativeEnum(ClientActivityKindEnum).optional(),
    source: z.string().trim().optional(),
    module: z.string().trim().optional(),
    from: z.coerce.date().optional(),
    to: z.coerce.date().optional(),
    ...paginationQuery,
  }),
});

type GetMyClientActivityRequest = z.infer<typeof getMyClientActivity>;

export {
  getAgents,
  type GetAgentsRequest,
  getAgentById,
  type GetAgentByIdRequest,
  updateAgentStatus,
  type UpdateAgentStatusRequest,
  getAgentActivities,
  type GetAgentActivitiesRequest,
  getAgentSessions,
  type GetAgentSessionsRequest,
  getMySessions,
  type GetMySessionsRequest,
  getAgentActivitiesQuery,
  type GetAgentActivitiesQueryRequest,
  getMyClients,
  type GetMyClientsRequest,
  getMyClient,
  type GetMyClientRequest,
  getMyClientActivity,
  type GetMyClientActivityRequest,
};
