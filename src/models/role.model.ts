import mongoose from "mongoose";
import { UserRightEnum } from "../lib/enums/userRight.enum";
import { ModuleEnum } from "./user.model";
import { paginate, toJSON } from "../plugins";
import { ITimestamps } from "../lib/types";

export interface IRole {
  name: string;
  label?: string;
  description?: string;
  permissions: UserRightEnum[];
  modules: ModuleEnum[];
  isStatic?: boolean;
  isDeleted?: boolean;
  deletedAt?: Date;
}

export interface IRoleModel extends mongoose.Model<IRole & ITimestamps> {
  paginate: (filter: any, options: any) => Promise<any>;
}

const roleSchema = new mongoose.Schema<IRole>(
  {
    // Machine slug and natural key for `users.role`. Treat as immutable —
    // human-readable renaming belongs in `label`.
    name: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    label: {
      type: String,
      trim: true,
      default: "",
    },
    description: {
      type: String,
      trim: true,
    },
    permissions: {
      type: [String],
      enum: Object.values(UserRightEnum),
      default: [],
    },
    modules: {
      type: [String],
      enum: Object.values(ModuleEnum),
      default: [],
    },
    isStatic: {
      type: Boolean,
      default: false,
    },
    isDeleted: {
      type: Boolean,
      default: false,
    },
    deletedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
    collection: "roles",
  }
);

roleSchema.index({ createdAt: -1 });
roleSchema.plugin(toJSON);
roleSchema.plugin(paginate);

const roleModel = mongoose.model<IRole, IRoleModel>("Role", roleSchema);

export { roleModel };
