import mongoose, { HydratedDocument } from "mongoose";

import { TokenEnum } from "../lib/enums";
import { ITimestamps } from "../lib/types";

interface IToken {
  type: TokenEnum;
  token: string;
  user: mongoose.Types.ObjectId;
  blacklisted: boolean;
  expiredAt: Date;
}

type ITokenModel = mongoose.Model<IToken & ITimestamps>;

const tokenSchema = new mongoose.Schema<IToken>(
  {
    type: {
      type: String,
      enum: [TokenEnum.REFRESH],
      required: true,
    },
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
    blacklisted: {
      type: Boolean,
      default: false,
    },
    expiredAt: {
      type: Date,
      required: true,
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
