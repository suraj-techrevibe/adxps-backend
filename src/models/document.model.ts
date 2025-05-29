import mongoose, { HydratedDocument } from "mongoose";

import { IPaginateOptions, paginate, toJSON } from "../plugins";

interface IDocument {
  publicId: string;
  resourceType: string;
  format: string;
  bytes: number;
  url: string;
  originalFilename: string;
}

interface ITimestamps {
  createdAt: Date;
  updatedAt: Date;
}

interface IDocumentModel extends mongoose.Model<IDocument & ITimestamps> {
  paginate: (filter: any, options: IPaginateOptions) => Promise<void>;
  toJSON: (schema: any) => Promise<void>;
}

const documentSchema = new mongoose.Schema<IDocument>(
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
  }
);

documentSchema.plugin(toJSON);
documentSchema.plugin(paginate);

const documentModel = mongoose.model<IDocument, IDocumentModel>(
  "Document",
  documentSchema
);

type HydratedDocumentDoc = HydratedDocument<IDocument & ITimestamps>;

export { documentModel, type HydratedDocumentDoc };
