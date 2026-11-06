import httpStatus from "http-status";
import mongoose from "mongoose";
import { startOfDay } from "date-fns";

import {
  contactSubmissionModel,
  consultAppointmentBookingModel,
  consultInstructorBookingModel,
  eventBookingModel,
  kirtanSaanjhDonationModel,
  kirtanSaanjhPartnerModel,
  kirtanSaanjhVolunteerModel,
  loanInquiryModel,
  taxExpertBookingModel,
  taxFilingModel,
  travelFlightBookingModel,
  travelPackageBookingModel,
  userModel,
} from "../models";
import { ApiError } from "../utils/apiError";
import { ClientActivityKindEnum } from "../lib/enums";
import * as agentActivityService from "./agentActivity.service";
import * as agentSessionService from "./agentSession.service";

/**
 * Derivation layer for agent dashboards.
 *
 * Business records (bookings, inquiries, filings, donations) already store the
 * acting `userId`, and clients are linked to their agent via `users.agentId`.
 * Instead of duplicating events into `agent_activities`, we query the source
 * collections directly: no emission call sites to maintain, live status, and
 * new record types are covered the moment they carry a `userId`.
 *
 * Anonymous visitors (`userId: null`) are never matched — agents only ever
 * see records belonging to users they invited.
 */

type ActivitySource = {
  entityType: string;
  label: string;
  kind: ClientActivityKindEnum;
  module: string;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  model: any;
  title: (doc: any) => string;
  statusPaths?: string[];
};

const REFERENCE_PATHS = ["referenceNumber"];
const WORKFLOW_STATUS_PATHS = ["workflow.status", "payment.status"];
const AMOUNT_PATHS = ["totalAmount", "amount", "payment.amount", "loanAmount"];
const CURRENCY_PATHS = ["currency", "payment.currency"];

const SOURCES: ActivitySource[] = [
  {
    entityType: "EVENT_BOOKING",
    label: "Event booking",
    kind: ClientActivityKindEnum.BOOKING,
    module: "EVENTS",
    model: eventBookingModel,
    title: (doc) => doc.referenceNumber ?? "Event booking",
    statusPaths: ["status", "payment.status"],
  },
  {
    entityType: "TRAVEL_FLIGHT_BOOKING",
    label: "Flight booking",
    kind: ClientActivityKindEnum.BOOKING,
    module: "TRAVEL",
    model: travelFlightBookingModel,
    title: (doc) => doc.referenceNumber ?? "Flight booking",
    statusPaths: WORKFLOW_STATUS_PATHS,
  },
  {
    entityType: "TRAVEL_PACKAGE_BOOKING",
    label: "Package booking",
    kind: ClientActivityKindEnum.BOOKING,
    module: "TRAVEL",
    model: travelPackageBookingModel,
    title: (doc) => doc.referenceNumber ?? "Package booking",
    statusPaths: WORKFLOW_STATUS_PATHS,
  },
  {
    entityType: "CONSULT_APPOINTMENT_BOOKING",
    label: "Consult appointment",
    kind: ClientActivityKindEnum.BOOKING,
    module: "CONSULT",
    model: consultAppointmentBookingModel,
    title: (doc) => doc.referenceNumber ?? "Consult appointment",
    statusPaths: WORKFLOW_STATUS_PATHS,
  },
  {
    entityType: "CONSULT_INSTRUCTOR_BOOKING",
    label: "Instructor booking",
    kind: ClientActivityKindEnum.BOOKING,
    module: "CONSULT",
    model: consultInstructorBookingModel,
    title: (doc) => doc.referenceNumber ?? "Instructor booking",
    statusPaths: WORKFLOW_STATUS_PATHS,
  },
  {
    entityType: "TAX_EXPERT_BOOKING",
    label: "Tax expert booking",
    kind: ClientActivityKindEnum.BOOKING,
    module: "TAXATION",
    model: taxExpertBookingModel,
    title: (doc) => doc.referenceNumber ?? "Tax expert booking",
    statusPaths: WORKFLOW_STATUS_PATHS,
  },
  {
    entityType: "TAX_FILING",
    label: "Tax filing",
    kind: ClientActivityKindEnum.FILING,
    module: "TAXATION",
    model: taxFilingModel,
    title: (doc) => doc.referenceNumber ?? "Tax filing",
    statusPaths: WORKFLOW_STATUS_PATHS,
  },
  {
    entityType: "CONTACT_SUBMISSION",
    label: "Contact submission",
    kind: ClientActivityKindEnum.INQUIRY,
    module: "CORE",
    model: contactSubmissionModel,
    title: (doc) => doc.purpose ?? "Contact submission",
    statusPaths: ["workflow.status"],
  },
  {
    entityType: "LOAN_INQUIRY",
    label: "Loan inquiry",
    kind: ClientActivityKindEnum.INQUIRY,
    module: "CORE",
    model: loanInquiryModel,
    title: (doc) => doc.loanType ?? "Loan inquiry",
    statusPaths: ["workflow.status"],
  },
  {
    entityType: "KIRTAN_VOLUNTEER",
    label: "Volunteer signup",
    kind: ClientActivityKindEnum.INQUIRY,
    module: "KIRTAN",
    model: kirtanSaanjhVolunteerModel,
    title: (doc) => doc.helpArea ?? doc.firstName ?? "Volunteer signup",
    statusPaths: ["workflow.status"],
  },
  {
    entityType: "KIRTAN_PARTNER",
    label: "Partner request",
    kind: ClientActivityKindEnum.INQUIRY,
    module: "KIRTAN",
    model: kirtanSaanjhPartnerModel,
    title: (doc) => doc.organisationName ?? doc.firstName ?? "Partner request",
    statusPaths: ["workflow.status"],
  },
  {
    entityType: "KIRTAN_DONATION",
    label: "Donation",
    kind: ClientActivityKindEnum.DONATION,
    module: "KIRTAN",
    model: kirtanSaanjhDonationModel,
    title: (doc) => doc.donorName ?? "Donation",
    statusPaths: ["payment.status"],
  },
];

type ClientActivityItem = {
  id: string;
  source: string;
  kind: ClientActivityKindEnum;
  module: string;
  label: string;
  title: string;
  status: string | null;
  amount: number | null;
  currency: string | null;
  userId: string | null;
  createdAt: Date | null;
};

type ClientActivityFilter = {
  agentId?: string;
  clientId?: string;
  kind?: ClientActivityKindEnum;
  source?: string;
  module?: string;
  from?: Date;
  to?: Date;
};

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function pickPath(doc: any, paths?: string[]): any {
  if (!paths) return null;
  for (const path of paths) {
    const value = path
      .split(".")
      .reduce((acc, key) => (acc == null ? undefined : acc[key]), doc);
    if (value !== undefined && value !== null && value !== "") return value;
  }
  return null;
}

function matchSources(filter: ClientActivityFilter) {
  return SOURCES.filter((source) => {
    if (filter.kind && source.kind !== filter.kind) return false;
    if (filter.source && source.entityType !== filter.source) return false;
    if (filter.module && source.module !== filter.module) return false;
    return true;
  });
}

/** Users the agent invited — the only records they may ever see. */
async function resolveClientIds(filter: ClientActivityFilter): Promise<string[]> {
  if (filter.clientId) return [filter.clientId];
  if (!filter.agentId) return [];

  const clients = await userModel
    .find({ agentId: filter.agentId, isDeleted: { $ne: true } })
    .select("_id")
    .lean();

  return clients.map((client) => String(client._id));
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function buildQuery(filter: ClientActivityFilter, clientIds: string[]): any {
  const query: Record<string, unknown> = {
    // Aggregation pipelines do no type coercion, unlike `find()` — the ids
    // must be ObjectIds or the $match silently returns nothing.
    userId: { $in: toObjectIds(clientIds) },
    isDeleted: { $ne: true },
  };

  if (filter.from || filter.to) {
    query.createdAt = {
      ...(filter.from ? { $gte: filter.from } : {}),
      ...(filter.to ? { $lte: filter.to } : {}),
    };
  }

  return query;
}

function toObjectIds(ids: string[]): mongoose.Types.ObjectId[] {
  return ids
    .filter((id) => mongoose.isValidObjectId(id))
    .map((id) => new mongoose.Types.ObjectId(id));
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function normalize(source: ActivitySource, doc: any): ClientActivityItem {
  return {
    id: String(doc._id),
    source: source.entityType,
    kind: source.kind,
    module:
      (typeof doc.module === "string" && doc.module) || source.module,
    label: source.label,
    title: source.title(doc),
    status: pickPath(doc, source.statusPaths),
    amount: pickPath(doc, AMOUNT_PATHS),
    currency: pickPath(doc, CURRENCY_PATHS),
    userId: doc.userId ? String(doc.userId) : null,
    createdAt: doc.createdAt ?? null,
  };
}

/**
 * Merged, cross-module activity feed. Fetches the top `skip + limit` records
 * from every matching source in parallel (the merged top-N can only contain
 * each source's top-N), merges, sorts by createdAt desc, then slices.
 */
async function queryClientActivity(
  filter: ClientActivityFilter & { page: number; limit: number }
) {
  const clientIds = await resolveClientIds(filter);
  const sources = matchSources(filter);
  const skip = (filter.page - 1) * filter.limit;

  if (!clientIds.length || !sources.length) {
    return emptyPage(filter.page, filter.limit);
  }

  const query = buildQuery(filter, clientIds);
  const fetchCount = skip + filter.limit;

  const [bundles, counts] = await Promise.all([
    Promise.all(
      sources.map((source) =>
        source.model
          .find(query)
          .sort({ createdAt: -1 })
          .limit(fetchCount)
          .lean()
      )
    ),
    Promise.all(sources.map((source) => source.model.countDocuments(query))),
  ]);

  const merged = bundles
    .flatMap((bundle, sourceIndex) =>
      bundle.map((doc: any) => normalize(sources[sourceIndex], doc))
    )
    .sort(
      (a, b) =>
        (b.createdAt?.getTime() ?? 0) - (a.createdAt?.getTime() ?? 0)
    );

  const totalResults = counts.reduce((sum, count) => sum + count, 0);

  return {
    results: merged.slice(skip, skip + filter.limit),
    page: filter.page,
    limit: filter.limit,
    totalPages: Math.ceil(totalResults / filter.limit),
    totalResults,
  };
}

function emptyPage(page: number, limit: number) {
  return {
    results: [] as ClientActivityItem[],
    page,
    limit,
    totalPages: 0,
    totalResults: 0,
  };
}

type ClientActivityCounts = {
  total: number;
  today: number;
  lastActivityAt: Date | null;
  byKind: Record<ClientActivityKindEnum, number>;
  bySource: Record<string, number>;
};

/**
 * One aggregation per source yields count + today + lastActivityAt for that
 * source; grouped into kinds for dashboard KPIs.
 */
async function countClientActivity(filter: ClientActivityFilter): Promise<ClientActivityCounts> {
  const clientIds = await resolveClientIds(filter);
  const sources = matchSources(filter);
  const dayStart = startOfDay(new Date());

  const byKind = {
    [ClientActivityKindEnum.BOOKING]: 0,
    [ClientActivityKindEnum.FILING]: 0,
    [ClientActivityKindEnum.INQUIRY]: 0,
    [ClientActivityKindEnum.DONATION]: 0,
  };
  const bySource: Record<string, number> = {};

  if (!clientIds.length || !sources.length) {
    return { total: 0, today: 0, lastActivityAt: null, byKind, bySource };
  }

  const query = buildQuery(filter, clientIds);

  const stats = await Promise.all(
    sources.map(async (source) => {
      const rows = await source.model.aggregate([
        { $match: query },
        {
          $group: {
            _id: null,
            count: { $sum: 1 },
            today: {
              $sum: { $cond: [{ $gte: ["$createdAt", dayStart] }, 1, 0] },
            },
            last: { $max: "$createdAt" },
          },
        },
      ]);
      return { source, row: rows[0] };
    })
  );

  let total = 0;
  let today = 0;
  let lastActivityAt: Date | null = null;

  for (const { source, row } of stats) {
    if (!row) continue;
    total += row.count;
    today += row.today;
    byKind[source.kind] += row.count;
    bySource[source.entityType] = row.count;
    if (row.last && (!lastActivityAt || row.last > lastActivityAt)) {
      lastActivityAt = row.last;
    }
  }

  return { total, today, lastActivityAt, byKind, bySource };
}

type ClientActivityStats = {
  lastActivityAt: Date | null;
  recordCount: number;
};

/**
 * Per-client last-activity + record count across every source. One
 * `$group` aggregation per source regardless of how many clients are in
 * the page (12 queries total).
 */
async function getActivityStatsByClient(
  clientIds: string[]
): Promise<Map<string, ClientActivityStats>> {
  const stats = new Map<string, ClientActivityStats>();
  if (!clientIds.length) return stats;

  const query = {
    userId: { $in: toObjectIds(clientIds) },
    isDeleted: { $ne: true },
  };

  const perSource = await Promise.all(
    SOURCES.map((source) =>
      source.model.aggregate([
        { $match: query },
        {
          $group: {
            _id: "$userId",
            count: { $sum: 1 },
            last: { $max: "$createdAt" },
          },
        },
      ])
    )
  );

  for (const rows of perSource) {
    for (const row of rows) {
      const key = String(row._id);
      const existing = stats.get(key);
      stats.set(key, {
        recordCount: (existing?.recordCount ?? 0) + row.count,
        lastActivityAt:
          !existing?.lastActivityAt || row.last > existing.lastActivityAt
            ? row.last
            : existing.lastActivityAt,
      });
    }
  }

  return stats;
}

/** Assert the client belongs to this agent (404 otherwise — no probing). */
async function assertClientOfAgent(agentId: string, clientId: string) {
  const client = await userModel
    .findOne({ _id: clientId, isDeleted: { $ne: true } })
    .lean();

  if (!client || String(client.agentId ?? "") !== String(agentId)) {
    throw new ApiError(httpStatus.NOT_FOUND, "No client found");
  }

  return client;
}

/** Paginated client list with last-activity and record counts. */
async function queryMyClients(
  agentId: string,
  options: { search?: string; page: number; limit: number }
) {
  const filter: Record<string, unknown> = {
    agentId,
    isDeleted: { $ne: true },
  };

  if (options.search) {
    const searchRegex = new RegExp(options.search, "i");
    filter.$or = [
      { name: searchRegex },
      { email: searchRegex },
      { phone: searchRegex },
    ];
  }

  const page = await userModel.paginate(filter, {
    page: options.page,
    limit: options.limit,
    sortBy: "createdAt:desc",
  } as any);

  const pageIds = page.results.map((client: any) => String(client._id));
  const stats = await getActivityStatsByClient(pageIds);

  return {
    ...page,
    results: page.results.map((client: any) => {
      const clientStats = stats.get(String(client._id));
      return {
        ...client.toJSON(),
        lastActivityAt: clientStats?.lastActivityAt ?? null,
        recordCount: clientStats?.recordCount ?? 0,
      };
    }),
  };
}

/** Dashboard KPIs: my clients + their derived activity + my own session data. */
async function getMySummary(agentId: string) {
  const [
    clientTotal,
    clientActive,
    clientPendingInvitation,
    clientActivity,
    ownActivity,
    sessionStats,
  ] = await Promise.all([
    userModel.countDocuments({ agentId, isDeleted: { $ne: true } }),
    userModel.countDocuments({
      agentId,
      isDeleted: { $ne: true },
      isEmailVerified: true,
    }),
    userModel.countDocuments({
      agentId,
      isDeleted: { $ne: true },
      invitationStatus: "PENDING",
    }),
    countClientActivity({ agentId }),
    agentActivityService.getSummary(agentId),
    agentSessionService.getSessionStats(agentId),
  ]);

  return {
    clients: {
      total: clientTotal,
      active: clientActive,
      pendingInvitation: clientPendingInvitation,
    },
    clientActivity,
    ownActivity,
    sessions: sessionStats,
  };
}

/** Full detail for one of my clients: profile + counts + recent activity. */
async function getClientDetail(
  agentId: string,
  clientId: string,
  options: { page: number; limit: number }
) {
  const client = await assertClientOfAgent(agentId, clientId);

  const [counts, activity] = await Promise.all([
    countClientActivity({ clientId }),
    queryClientActivity({ clientId, page: options.page, limit: options.limit }),
  ]);

  return { client, counts, activity };
}

export {
  queryClientActivity,
  countClientActivity,
  getActivityStatsByClient,
  queryMyClients,
  getMySummary,
  getClientDetail,
  assertClientOfAgent,
  type ClientActivityItem,
  type ClientActivityCounts,
};
