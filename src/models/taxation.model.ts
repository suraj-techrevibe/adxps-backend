import mongoose, { HydratedDocument } from "mongoose";

import { IPaginateOptions, paginate, toJSON } from "../plugins";
import { GenderEnum, SalutationEnum, VisaStatusEnum } from "../lib/enums";

interface ITaxation {
  title: SalutationEnum;
  firstName: string;
  middleName: string | null;
  lastName: string;
  dateOfBirth: string;
  gender: GenderEnum;
  address: {
    streetAddress: string;
    city: string;
    state: string;
    postalCode: string;
  };
  phone: string;
  email: string;
  visaStatus: VisaStatusEnum;
  hasMedicare: boolean | null;
  workPosition: string;
  taxFileNumber: string;
  numberOfJobsOnTax: number;
  abn: {
    hasIncomeOnABN: boolean;
    abnNumber: string | null;
    incomeOnABN: number | null;
    totalClaimableExpenses: number | null;
  };
  shareMarket: {
    hasShareMarketTrade: boolean;
    incomeOnShareMarket: number | null;
  };
  spouse: {
    hasSpouseForFullYear: boolean;
    firstName: string | null;
    lastName: string | null;
    dateOfBirth: string | null;
    numberOfChildren: number | null;
    taxFileNumber: string | null;
    hasResidency: boolean | null;
    taxableIncome: number | null;
  };
  bank: {
    accountHolderName: string;
    bsbNumber: string;
    accountNumber: string;
    bankName: string;
  };
  identificationDoc: string;
  paymentDoc: string;
  notes: string | null;
  hasAgreed: boolean;
  referenceNumber: string;
}

interface ITimestamps {
  createdAt: string;
  updatedAt: string;
}

interface ITaxationModel extends mongoose.Model<ITaxation & ITimestamps> {
  paginate: (filter: any, options: IPaginateOptions) => Promise<void>;
  toJSON: (schema: any) => Promise<void>;
}

const taxationSchema = new mongoose.Schema<ITaxation>(
  {
    title: {
      type: String,
      enum: Object.values(SalutationEnum),
      required: true,
    },
    firstName: {
      type: String,
      required: true,
      trim: true,
    },
    middleName: {
      type: String,
      default: null,
    },
    lastName: {
      type: String,
      required: true,
      trim: true,
    },
    dateOfBirth: {
      type: String,
      required: true,
    },
    gender: {
      type: String,
      enum: Object.values(GenderEnum),
      required: true,
    },
    address: {
      type: {
        streetAddress: {
          type: String,
          required: true,
          trim: true,
        },
        city: {
          type: String,
          required: true,
          trim: true,
        },
        state: {
          type: String,
          required: true,
          trim: true,
        },
        postalCode: {
          type: String,
          required: true,
        },
      },
      required: true,
      _id: false,
    },
    phone: {
      type: String,
      required: true,
    },
    email: {
      type: String,
      required: true,
    },
    visaStatus: {
      type: String,
      enum: Object.values(VisaStatusEnum),
      required: true,
    },
    hasMedicare: {
      type: Boolean,
      default: null,
    },
    workPosition: {
      type: String,
      trim: true,
      required: true,
    },
    taxFileNumber: {
      type: String,
      required: true,
    },
    numberOfJobsOnTax: {
      type: Number,
      required: true,
    },
    abn: {
      type: {
        hasIncomeOnABN: {
          type: Boolean,
          required: true,
        },
        abnNumber: {
          type: String,
          default: null,
        },
        incomeOnABN: {
          type: Number,
          default: null,
        },
        totalClaimableExpenses: {
          type: Number,
          default: null,
        },
      },
      required: true,
      _id: false,
    },
    shareMarket: {
      type: {
        hasShareMarketTrade: {
          type: Boolean,
          required: true,
        },
        incomeOnShareMarket: {
          type: Number,
          default: null,
        },
      },
      required: true,
      _id: false,
    },
    spouse: {
      type: {
        hasSpouseForFullYear: {
          type: Boolean,
          required: true,
        },
        firstName: {
          type: String,
          default: null,
        },
        lastName: {
          type: String,
          default: null,
        },
        dateOfBirth: {
          type: String,
          default: null,
        },
        numberOfChildren: {
          type: Number,
          default: null,
        },
        taxFileNumber: {
          type: String,
          default: null,
        },
        hasResidency: {
          type: Boolean,
          default: null,
        },
        taxableIncome: {
          type: Number,
          default: null,
        },
      },
      required: true,
      _id: false,
    },
    bank: {
      type: {
        accountHolderName: {
          type: String,
          required: true,
        },
        bsbNumber: {
          type: String,
          required: true,
        },
        accountNumber: {
          type: String,
          required: true,
        },
        bankName: {
          type: String,
          required: true,
        },
      },
      required: true,
      _id: false,
    },
    identificationDoc: {
      type: String,
      required: true,
    },
    paymentDoc: {
      type: String,
      required: true,
    },
    notes: {
      type: String,
      trim: true,
      default: null,
    },
    hasAgreed: {
      type: Boolean,
      required: true,
    },
    referenceNumber: {
      type: String,
      required: true,
    },
  },
  {
    timestamps: true,
  }
);

taxationSchema.plugin(toJSON);
taxationSchema.plugin(paginate);

const taxationModel = mongoose.model<ITaxation, ITaxationModel>(
  "Taxation",
  taxationSchema
);

type HydratedTaxation = HydratedDocument<ITaxation & ITimestamps>;

export { taxationModel, type HydratedTaxation };
