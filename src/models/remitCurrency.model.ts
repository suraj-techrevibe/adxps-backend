import mongoose, { HydratedDocument } from "mongoose";

import { paginate, toJSON } from "../plugins";
import { IPaginateOptions, ITimestamps, PaginatedData } from "../lib/types";

interface IRemitCurrency {
  code: string;
  rate: number;
  countryCode: string;
  isBaseCurrency: boolean;
  isConversionRestricted: boolean;
  allowedTargetCurrencies: string[];
  conversionFees: Record<string, number>;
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

const remitCurrencySchema = new mongoose.Schema<IRemitCurrency>(
  {
    code: {
      type: String,
      unique: true,
      required: true,
    },
    rate: {
      type: Number,
      required: true,
    },
    countryCode: {
      type: String,
      unique: true,
      required: true,
    },
    isBaseCurrency: {
      type: Boolean,
      default: false,
    },
    isConversionRestricted: {
      type: Boolean,
      default: false,
    },
    allowedTargetCurrencies: {
      type: [String],
      default: [],
    },
    conversionFees: {
      type: Map,
      of: Number,
      default: { default: 0 },
    },
  },
  {
    timestamps: true,
    collection: "remitCurrencies",
  }
);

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
      countryCode,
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
