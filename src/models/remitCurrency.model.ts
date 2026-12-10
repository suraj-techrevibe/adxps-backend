import mongoose, { HydratedDocument } from "mongoose";

import { paginate, toJSON } from "../plugins";
import { IPaginateOptions, ITimestamps, PaginatedData } from "../lib/types";

interface ICurrencyConversion {
  target: string;
  rate: number;
  fee: number;
  defaultAmount: number;
  isDefault: boolean;
}

interface IRemitCurrency {
  code: string;
  country: string;
  isConversionAllowed: boolean;
  conversions: ICurrencyConversion[];
  isDefault: boolean;
  isDeleted?: boolean;
  deletedAt?: Date;
}

interface IRemitCurrencyModel
  extends mongoose.Model<IRemitCurrency & ITimestamps> {
  isCurrencyCodeTaken(
    currencyCode: string,
    excludeCurrencyId?: string
  ): Promise<boolean>;
  isCountryCodeTaken(
    countryCode: string,
    excludeCurrencyId?: string
  ): Promise<boolean>;
  paginate: (
    filter: any,
    options: IPaginateOptions
  ) => Promise<PaginatedData<IRemitCurrency & ITimestamps & { id: string }>>;
  toJSON: (
    schema: any
  ) => Promise<IRemitCurrency & ITimestamps & { id: string }>;
}

const currencyConversionSchema = new mongoose.Schema<ICurrencyConversion>(
  {
    target: {
      type: String,
      required: true,
    },
    rate: {
      type: Number,
      required: true,
    },
    fee: {
      type: Number,
      required: true,
    },
    defaultAmount: {
      type: Number,
      required: true,
    },
    isDefault: {
      type: Boolean,
      default: false,
    },
  },
  {
    _id: false,
    versionKey: false,
  }
);

const remitCurrencySchema = new mongoose.Schema<IRemitCurrency>(
  {
    code: {
      type: String,
      unique: true,
      required: true,
    },
    country: {
      type: String,
      unique: true,
      required: true,
    },
    isConversionAllowed: {
      type: Boolean,
      default: false,
    },
    conversions: {
      type: [currencyConversionSchema],
      default: [],
    },
    isDefault: {
      type: Boolean,
      default: false,
    },
    isDeleted: { type: Boolean, default: false },
    deletedAt: { type: Date, default: null },
  },
  {
    timestamps: true,
    collection: "remitCurrencies",
  }
);

remitCurrencySchema.index({ createdAt: -1 });
remitCurrencySchema.plugin(toJSON);
remitCurrencySchema.plugin(paginate);

remitCurrencySchema.static(
  "isCurrencyCodeTaken",
  async function (currencyCode: string, excludeCurrencyId: string) {
    const currency: IRemitCurrency | null = await this.findOne({
      code: currencyCode,
      _id: { $ne: excludeCurrencyId },
    });
    return !!currency;
  }
);

remitCurrencySchema.static(
  "isCountryCodeTaken",
  async function (countryCode: string, excludeCurrencyId: string) {
    const currency: IRemitCurrency | null = await this.findOne({
      country: countryCode,
      _id: { $ne: excludeCurrencyId },
    });
    return !!currency;
  }
);

const remitCurrencyModel = mongoose.model<IRemitCurrency, IRemitCurrencyModel>(
  "RemitCurrency",
  remitCurrencySchema
);

type HydratedRemitCurrency = HydratedDocument<IRemitCurrency & ITimestamps>;

export { remitCurrencyModel, type HydratedRemitCurrency };
