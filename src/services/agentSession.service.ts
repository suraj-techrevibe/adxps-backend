import { differenceInSeconds } from "date-fns";

import { agentSessionModel } from "../models";
import { AgentSessionEndReasonEnum } from "../lib/enums";

const TOUCH_THROTTLE_MS = 5 * 60 * 1000;

function parseUserAgent(userAgent?: string) {
  if (!userAgent) return { device: undefined, browser: undefined, os: undefined };

  const ua = userAgent.toLowerCase();
  const device = /mobile|android|iphone|ipad/.test(ua) ? "mobile" : "desktop";
  const browser = /edg\//.test(ua)
    ? "Edge"
    : /chrome\//.test(ua)
      ? "Chrome"
      : /firefox\//.test(ua)
        ? "Firefox"
        : /safari\//.test(ua)
          ? "Safari"
          : "Other";
  const os = /windows/.test(ua)
    ? "Windows"
    : /mac os|macintosh/.test(ua)
      ? "macOS"
      : /android/.test(ua)
        ? "Android"
        : /iphone|ipad|ios/.test(ua)
          ? "iOS"
          : /linux/.test(ua)
            ? "Linux"
            : "Other";

  return { device, browser, os };
}

async function start(input: {
  agentId: string;
  sessionId: string;
  ip?: string;
  userAgent?: string;
}) {
  const now = new Date();
  const parsed = parseUserAgent(input.userAgent);

  try {
    return await agentSessionModel.create({
      agent: input.agentId,
      sessionId: input.sessionId,
      loginAt: now,
      lastSeenAt: now,
      ip: input.ip,
      userAgent: input.userAgent,
      ...parsed,
    });
  } catch (error: unknown) {
    if ((error as { code?: unknown })?.code === 11000) {
      return agentSessionModel.findOne({ sessionId: input.sessionId });
    }
    throw error;
  }
}

async function touch(sessionId: string, force = false) {
  if (!sessionId) return null;
  const session = await agentSessionModel.findOne({ sessionId });
  if (!session || session.logoutAt) return session;

  const isStale =
    force ||
    Date.now() - new Date(session.lastSeenAt).getTime() > TOUCH_THROTTLE_MS;

  if (!isStale) return session;

  session.lastSeenAt = new Date();
  await session.save();
  return session;
}

async function end(sessionId: string, reason: AgentSessionEndReasonEnum) {
  if (!sessionId) return null;
  const session = await agentSessionModel.findOne({ sessionId });
  if (!session) return null;
  if (session.logoutAt) return session;

  const logoutAt = new Date();
  session.logoutAt = logoutAt;
  session.durationSec = Math.max(
    0,
    differenceInSeconds(logoutAt, new Date(session.loginAt))
  );
  session.endedReason = reason;
  await session.save();
  return session;
}

/**
 * Close every open session of an agent (used when an account is suspended or
 * terminated so the "active sessions" counters never ghost a signed-out user).
 */
async function endAllForAgent(
  agentId: string,
  reason: AgentSessionEndReasonEnum
) {
  const openSessions = await agentSessionModel.find({
    agent: agentId,
    logoutAt: null,
  });
  await Promise.all(
    openSessions.map((session) => end(session.sessionId, reason))
  );
  return openSessions.length;
}

async function getSessionBySessionId(sessionId: string) {
  if (!sessionId) return null;
  return agentSessionModel.findOne({ sessionId });
}

async function querySessions(options: {
  agentId?: string;
  activeOnly?: boolean;
  from?: Date;
  to?: Date;
  page: number;
  limit: number;
}) {
  const filter: Record<string, unknown> = {};
  if (options.agentId) filter.agent = options.agentId;
  if (options.activeOnly) filter.logoutAt = null;
  if (options.from || options.to) {
    filter.loginAt = {
      ...(options.from ? { $gte: options.from } : {}),
      ...(options.to ? { $lte: options.to } : {}),
    };
  }

  return agentSessionModel.paginate(filter, {
    page: options.page,
    limit: options.limit,
    sortBy: "loginAt:desc",
    populate: "agent",
  } as any);
}

async function getActiveSessions(agentId?: string) {
  const filter: Record<string, unknown> = { logoutAt: null };
  if (agentId) filter.agent = agentId;
  return agentSessionModel.find(filter).sort({ lastSeenAt: -1 }).lean();
}

async function getSessionStats(agentId?: string) {
  const filter: Record<string, unknown> = {};
  if (agentId) filter.agent = agentId;

  const [total, active, latest] = await Promise.all([
    agentSessionModel.countDocuments(filter),
    agentSessionModel.countDocuments({ ...filter, logoutAt: null }),
    agentSessionModel.findOne(filter).sort({ loginAt: -1 }).lean(),
  ]);

  return {
    totalSessions: total,
    activeSessions: active,
    lastLoginAt: latest?.loginAt ?? null,
    lastSeenAt: latest?.lastSeenAt ?? null,
  };
}

export {
  start,
  touch,
  end,
  endAllForAgent,
  getSessionBySessionId,
  querySessions,
  getActiveSessions,
  getSessionStats,
};
