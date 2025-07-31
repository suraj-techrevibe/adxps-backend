import mongoose, { HydratedDocument } from "mongoose";

import { TokenEnum } from "../lib/enums";
import { ITimestamps } from "../lib/types";

export interface IToken extends mongoose.Document {
  blacklisted: boolean;
  expires: Date;
  token: string;
  type: TokenEnum;
  user: mongoose.Types.ObjectId;
}

export interface ITokenModel extends mongoose.Model<IToken & ITimestamps> {}

const tokenSchema = new mongoose.Schema<IToken>(
  {
    token: {
      type: String,
      required: true,
      index: true,
    },
    user: {
      type: mongoose.SchemaTypes.ObjectId,
      ref: "User",
      required: true,
    },
    type: {
      type: String,
      enum: [TokenEnum.REFRESH],
      required: true,
    },
    expires: {
      type: Date,
      required: true,
    },
    blacklisted: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
    collection: "tokens",
  }
);

const tokenModel = mongoose.model<IToken, ITokenModel>("Token", tokenSchema);

type HydratedToken = HydratedDocument<IToken & ITimestamps>;

export { tokenModel, type HydratedToken };
