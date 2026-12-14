import { randomUUID } from "crypto";
import { startOfDay, startOfMonth, startOfWeek } from "date-fns";

import { agentActivityModel } from "../models";
import {
  AgentActivityActionEnum,
  AgentActivityCategoryEnum,
  AgentActivitySourceEnum,
} from "../lib/enums";

type RecordActivityInput = {
  agent: string;
  actor: string;
  actorRole: string;
  category: AgentActivityCategoryEnum;
  action: AgentActivityActionEnum;
  entityType?: string;
  entityId?: string;
  description: string;
  metadata?: Record<string, unknown>;
  source?: AgentActivitySourceEnum;
  dedupeKey?: string;
  requestId?: string;
};

function buildDedupeKey(input: RecordActivityInput) {
  if (input.dedupeKey) return input.dedupeKey;
  return [
    input.action,
    input.entityType ?? "none",
    input.entityId ?? "none",
    input.actor,
    input.requestId ?? randomUUID(),
  ].join(":");
}

async function record(input: RecordActivityInput) {
  try {
    return await agentActivityModel.create({
      agent: input.agent,
      actor: input.actor,
      actorRole: input.actorRole,
      category: input.category,
      action: input.action,
      entityType: input.entityType,
      entityId: input.entityId,
      description: input.description,
      metadata: input.metadata ?? {},
      source: input.source ?? AgentActivitySourceEnum.API,
      dedupeKey: buildDedupeKey(input),
    });
  } catch (error: unknown) {
    // Retries may re-emit the same business event; the unique dedupeKey
    // guarantees a single immutable record.
    if ((error as { code?: unknown })?.code === 11000) return null;
    throw error;
  }
}

// Fire-and-forget wrapper. Tracking must never break the business response.
function recordSafe(input: RecordActivityInput) {
  void record(input).catch(() => undefined);
}

async function queryActivities(options: {
  agentId?: string;
  category?: AgentActivityCategoryEnum;
  action?: AgentActivityActionEnum;
  entityType?: string;
  entityId?: string;
  from?: Date;
  to?: Date;
  page: number;
  limit: number;
}) {
  const filter: Record<string, unknown> = {};
  if (options.agentId) filter.agent = options.agentId;
  if (options.category) filter.category = options.category;
  if (options.action) filter.action = options.action;
  if (options.entityType) filter.entityType = options.entityType;
  if (options.entityId) filter.entityId = options.entityId;
  if (options.from || options.to) {
    filter.createdAt = {
      ...(options.from ? { $gte: options.from } : {}),
      ...(options.to ? { $lte: options.to } : {}),
    };
  }

  return agentActivityModel.paginate(filter, {
    page: options.page,
    limit: options.limit,
    sortBy: "createdAt:desc",
    populate: "agent,actor",
  } as any);
}

async function getTimeline(
  agentId: string,
  options: {
    category?: AgentActivityCategoryEnum;
    action?: AgentActivityActionEnum;
    from?: Date;
    to?: Date;
    page: number;
    limit: number;
  }
) {
  return queryActivities({ ...options, agentId });
}

async function getSummary(agentId?: string) {
  const now = new Date();
  const baseMatch: Record<string, unknown> = {};
  if (agentId) baseMatch.agent = agentId;

  const rangeFilter = (from: Date) => ({
    ...baseMatch,
    createdAt: { $gte: from },
  });

  const [total, today, week, month, byCategory, latest] = await Promise.all([
    agentActivityModel.countDocuments(baseMatch),
    agentActivityModel.countDocuments(rangeFilter(startOfDay(now))),
    agentActivityModel.countDocuments(rangeFilter(startOfWeek(now))),
    agentActivityModel.countDocuments(rangeFilter(startOfMonth(now))),
    agentActivityModel.aggregate([
      { $match: baseMatch },
      { $group: { _id: "$category", count: { $sum: 1 } } },
      { $sort: { count: -1 } },
    ]),
    agentActivityModel.findOne(baseMatch).sort({ createdAt: -1 }).lean(),
  ]);

  return {
    total,
    today,
    week,
    month,
    byCategory: byCategory.map((item) => ({
      category: item._id as AgentActivityCategoryEnum,
      count: item.count as number,
    })),
    lastActivityAt: latest?.createdAt ?? null,
  };
}

export {
  record,
  recordSafe,
  queryActivities,
  getTimeline,
  getSummary,
};
