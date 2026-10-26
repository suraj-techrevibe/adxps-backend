import mongoose, { HydratedDocument } from "mongoose";

import { AgentReferralStatusEnum } from "../lib/enums/agentReferralStatus.enum";
import { ModuleEnum } from "./user.model";
import { paginate, toJSON } from "../plugins";
import { IPaginateOptions, ITimestamps, PaginatedData } from "../lib/types";

export interface IAgentReferral {
  agent: mongoose.Types.ObjectId;
  moduleId: ModuleEnum;
  name: string;
  email: string;
  phone: string;
  source: "FORM" | "INVITE";
  status: AgentReferralStatusEnum;
  inviteToken?: string;
  linkedUser?: mongoose.Types.ObjectId | null;
}

interface IAgentReferralModel extends mongoose.Model<IAgentReferral & ITimestamps> {
  paginate: (
    filter: any,
    options: IPaginateOptions
  ) => Promise<PaginatedData<IAgentReferral & ITimestamps & { id: string }>>;
}

const agentReferralSchema = new mongoose.Schema<IAgentReferral>(
  {
    agent: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    moduleId: { type: String, enum: Object.values(ModuleEnum), required: true },
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, trim: true, lowercase: true },
    phone: { type: String, required: true, trim: true },
    source: { type: String, enum: ["FORM", "INVITE"], required: true },
    status: { type: String, enum: Object.values(AgentReferralStatusEnum), default: AgentReferralStatusEnum.PENDING },
    inviteToken: { type: String, sparse: true, unique: true },
    linkedUser: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
  },
  { timestamps: true, collection: "agent_referrals" }
);

agentReferralSchema.index({ agent: 1, moduleId: 1, createdAt: -1 });
agentReferralSchema.plugin(toJSON);
agentReferralSchema.plugin(paginate);

const agentReferralModel = mongoose.model<IAgentReferral, IAgentReferralModel>("AgentReferral", agentReferralSchema);
type HydratedAgentReferral = HydratedDocument<IAgentReferral & ITimestamps>;

export { agentReferralModel, type HydratedAgentReferral };
