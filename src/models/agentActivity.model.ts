import mongoose, { HydratedDocument } from "mongoose";

import { paginate, toJSON } from "../plugins";
import { IPaginateOptions, ITimestamps, PaginatedData } from "../lib/types";
import {
  AgentActivityActionEnum,
  AgentActivityCategoryEnum,
  AgentActivitySourceEnum,
} from "../lib/enums";

export interface IAgentActivity {
  agent: mongoose.Types.ObjectId;
  actor: mongoose.Types.ObjectId;
  actorRole: string;
  category: AgentActivityCategoryEnum;
  action: AgentActivityActionEnum;
  entityType?: string;
  entityId?: string;
  description: string;
  metadata?: Record<string, unknown>;
  source: AgentActivitySourceEnum;
  dedupeKey: string;
  createdAt?: Date;
}

export interface IAgentActivityModel
  extends mongoose.Model<IAgentActivity & ITimestamps> {
  paginate: (
    filter: any,
    options: IPaginateOptions
  ) => Promise<PaginatedData<IAgentActivity & ITimestamps & { id: string }>>;
}

const agentActivitySchema = new mongoose.Schema<IAgentActivity>(
  {
    agent: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    actor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    actorRole: { type: String, required: true },
    category: {
      type: String,
      enum: Object.values(AgentActivityCategoryEnum),
      required: true,
      index: true,
    },
    action: {
      type: String,
      enum: Object.values(AgentActivityActionEnum),
      required: true,
      index: true,
    },
    entityType: { type: String },
    entityId: { type: String },
    description: { type: String, required: true },
    metadata: { type: mongoose.Schema.Types.Mixed, default: {} },
    source: {
      type: String,
      enum: Object.values(AgentActivitySourceEnum),
      default: AgentActivitySourceEnum.API,
    },
    dedupeKey: { type: String, required: true, unique: true },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
    collection: "agent_activities",
  }
);

agentActivitySchema.index({ agent: 1, createdAt: -1 });
agentActivitySchema.index({ category: 1, createdAt: -1 });
agentActivitySchema.index({ action: 1, createdAt: -1 });
agentActivitySchema.index({ entityType: 1, entityId: 1 });
agentActivitySchema.plugin(toJSON);
agentActivitySchema.plugin(paginate);

const agentActivityModel = mongoose.model<
  IAgentActivity,
  IAgentActivityModel
>("AgentActivity", agentActivitySchema);
type HydratedAgentActivity = HydratedDocument<IAgentActivity & ITimestamps>;

export { agentActivityModel, type HydratedAgentActivity };
