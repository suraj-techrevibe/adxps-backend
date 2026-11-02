import { auditActivityModel, AuditOutcomeEnum } from "../models";

const MODULES: Record<string, string> = {
  taxation: "TAXATION",
  travel: "TRAVEL",
  consult: "CONSULT",
  events: "EVENTS",
  referrals: "REFERRALS",
  users: "USERS",
  roles: "RBAC",
  analytics: "ANALYTICS",
};

function getModule(path: string) {
  const segment = path.split("/").filter(Boolean)[1] ?? "SYSTEM";
  return MODULES[segment] ?? segment.toUpperCase();
}

function getResourceType(path: string) {
  return path.split("/").filter(Boolean)[1]?.replace(/-/g, "_").toUpperCase() ?? "SYSTEM";
}

function getSafeMetadata(body: Record<string, unknown> | undefined) {
  if (!body || typeof body !== "object") return {};
  return Object.fromEntries(
    Object.entries(body)
      .filter(([key]) => !/(password|token|secret|code|otp)/i.test(key))
      .map(([key, value]) => [key, typeof value === "object" ? "[object]" : value])
  );
}

export async function recordActivity(input: {
  actor: string;
  actorRole: string;
  method: string;
  path: string;
  statusCode: number;
  params?: Record<string, string>;
  body?: Record<string, unknown>;
}) {
  const action = `${input.method} ${input.path.replace(/^\/v1\//, "")}`;
  const resourceId = Object.values(input.params ?? {})[0];
  return auditActivityModel.create({
    actor: input.actor,
    actorRole: input.actorRole,
    module: getModule(input.path),
    action,
    method: input.method,
    path: input.path,
    resourceType: getResourceType(input.path),
    resourceId,
    outcome: input.statusCode < 400 ? AuditOutcomeEnum.SUCCESS : AuditOutcomeEnum.FAILURE,
    statusCode: input.statusCode,
    metadata: getSafeMetadata(input.body),
  });
}

export async function queryActivities(options: {
  actor?: string;
  module?: string;
  action?: string;
  outcome?: AuditOutcomeEnum;
  from?: Date;
  to?: Date;
  page: number;
  limit: number;
}) {
  const filter: Record<string, unknown> = {};
  if (options.actor) filter.actor = options.actor;
  if (options.module) filter.module = options.module;
  if (options.action) filter.action = new RegExp(options.action, "i");
  if (options.outcome) filter.outcome = options.outcome;
  if (options.from || options.to) {
    filter.createdAt = {
      ...(options.from ? { $gte: options.from } : {}),
      ...(options.to ? { $lte: options.to } : {}),
    };
  }

  return auditActivityModel.paginate(filter, {
    page: options.page,
    limit: options.limit,
    sortBy: "createdAt:desc",
    populate: "actor",
  } as any);
}
