import mongoose, { HydratedDocument } from "mongoose";

import { paginate, toJSON } from "../plugins";
import { IPaginateOptions, ITimestamps, PaginatedData } from "../lib/types";
import { AgentSessionEndReasonEnum } from "../lib/enums";

export interface IAgentSession {
  agent: mongoose.Types.ObjectId;
  sessionId: string;
  loginAt: Date;
  lastSeenAt: Date;
  logoutAt?: Date | null;
  durationSec?: number | null;
  ip?: string;
  userAgent?: string;
  device?: string;
  browser?: string;
  os?: string;
  endedReason?: AgentSessionEndReasonEnum | null;
}

export interface IAgentSessionModel
  extends mongoose.Model<IAgentSession & ITimestamps> {
  paginate: (
    filter: any,
    options: IPaginateOptions
  ) => Promise<PaginatedData<IAgentSession & ITimestamps & { id: string }>>;
}

const agentSessionSchema = new mongoose.Schema<IAgentSession>(
  {
    agent: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    sessionId: { type: String, required: true, unique: true },
    loginAt: { type: Date, required: true },
    lastSeenAt: { type: Date, required: true },
    logoutAt: { type: Date, default: null },
    durationSec: { type: Number, default: null },
    ip: { type: String },
    userAgent: { type: String },
    device: { type: String },
    browser: { type: String },
    os: { type: String },
    endedReason: {
      type: String,
      enum: [...Object.values(AgentSessionEndReasonEnum), null],
      default: null,
    },
  },
  {
    timestamps: true,
    collection: "agent_sessions",
  }
);

agentSessionSchema.index({ agent: 1, loginAt: -1 });
agentSessionSchema.index({ lastSeenAt: -1 });
agentSessionSchema.index({ agent: 1, logoutAt: 1, lastSeenAt: -1 });
agentSessionSchema.plugin(toJSON);
agentSessionSchema.plugin(paginate);

const agentSessionModel = mongoose.model<IAgentSession, IAgentSessionModel>(
  "AgentSession",
  agentSessionSchema
);
type HydratedAgentSession = HydratedDocument<IAgentSession & ITimestamps>;

export { agentSessionModel, type HydratedAgentSession };
