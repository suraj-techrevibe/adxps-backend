import mongoose from "mongoose";
import { UserRightEnum } from "../lib/enums/userRight.enum";
import { ModuleEnum } from "./user.model";
import { paginate, toJSON } from "../plugins";
import { ITimestamps } from "../lib/types";

export interface IRole {
  name: string;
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
    name: {
      type: String,
      required: true,
      unique: true,
      trim: true,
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

roleSchema.plugin(toJSON);
roleSchema.plugin(paginate);

const roleModel = mongoose.model<IRole, IRoleModel>("Role", roleSchema);

export { roleModel };
