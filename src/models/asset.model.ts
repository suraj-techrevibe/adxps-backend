import mongoose, { HydratedDocument } from "mongoose";

import { IPaginateOptions, paginate, toJSON } from "../plugins";

interface IAsset {
  publicId: string;
  resourceType: string;
  format: string;
  bytes: number;
  url: string;
  originalFilename: string;
}

interface ITimestamps {
  createdAt: string;
  updatedAt: string;
}

interface IAssetModel extends mongoose.Model<IAsset & ITimestamps> {
  paginate: (filter: any, options: IPaginateOptions) => Promise<void>;
  toJSON: (schema: any) => Promise<void>;
}

const assetSchema = new mongoose.Schema<IAsset>(
  {
    publicId: {
      type: String,
      required: true,
    },
    resourceType: {
      type: String,
      required: true,
    },
    format: {
      type: String,
      required: true,
    },
    bytes: {
      type: Number,
      required: true,
    },
    url: {
      type: String,
      required: true,
    },
    originalFilename: {
      type: String,
      require: true,
    },
  },
  {
    timestamps: true,
    collection: "assets",
  }
);

assetSchema.plugin(toJSON);
assetSchema.plugin(paginate);

const assetModel = mongoose.model<IAsset, IAssetModel>("Asset", assetSchema);

type HydratedAsset = HydratedDocument<IAsset & ITimestamps>;

export { assetModel, type HydratedAsset };
