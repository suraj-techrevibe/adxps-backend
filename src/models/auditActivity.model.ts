import mongoose, { HydratedDocument } from "mongoose";

import { paginate, toJSON } from "../plugins";
import { IPaginateOptions, ITimestamps, PaginatedData } from "../lib/types";

export enum AuditOutcomeEnum {
  SUCCESS = "SUCCESS",
  FAILURE = "FAILURE",
}

export interface IAuditActivity {
  actor: mongoose.Types.ObjectId;
  actorRole: string;
  module: string;
  action: string;
  method: string;
  path: string;
  resourceType?: string;
  resourceId?: string;
  outcome: AuditOutcomeEnum;
  statusCode: number;
  metadata?: Record<string, unknown>;
  createdAt?: Date;
}

interface IAuditActivityModel extends mongoose.Model<IAuditActivity & ITimestamps> {
  paginate: (
    filter: any,
    options: IPaginateOptions
  ) => Promise<PaginatedData<IAuditActivity & ITimestamps & { id: string }>>;
}

const auditActivitySchema = new mongoose.Schema<IAuditActivity>(
  {
    actor: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    actorRole: { type: String, required: true },
    module: { type: String, required: true, index: true },
    action: { type: String, required: true, index: true },
    method: { type: String, required: true },
    path: { type: String, required: true },
    resourceType: { type: String },
    resourceId: { type: String },
    outcome: { type: String, enum: Object.values(AuditOutcomeEnum), required: true, index: true },
    statusCode: { type: Number, required: true },
    metadata: { type: mongoose.Schema.Types.Mixed, default: {} },
  },
  { timestamps: { createdAt: true, updatedAt: false }, collection: "audit_activities" }
);

auditActivitySchema.index({ createdAt: -1 });
auditActivitySchema.index({ actor: 1, createdAt: -1 });
auditActivitySchema.index({ module: 1, createdAt: -1 });
auditActivitySchema.index({ outcome: 1, createdAt: -1 });
auditActivitySchema.plugin(toJSON);
auditActivitySchema.plugin(paginate);

const auditActivityModel = mongoose.model<IAuditActivity, IAuditActivityModel>("AuditActivity", auditActivitySchema);
type HydratedAuditActivity = HydratedDocument<IAuditActivity & ITimestamps>;

export { auditActivityModel, type HydratedAuditActivity };
