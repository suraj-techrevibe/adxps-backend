import mongoose, { HydratedDocument } from "mongoose";

import { paginate, toJSON } from "../plugins";
import {
  GenderEnum,
  SalutationEnum,
  VisaStatusEnum,
  BookingWorkflowStatusEnum,
  BookingPaymentStatusEnum,
} from "../lib/enums";
import {
  IPaginateOptions,
  ITimestamps,
  IBookingWorkflow,
  PaginatedData,
  IBookingPayment,
} from "../lib/types";

interface ITaxFiling {
  referenceNumber: string;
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
  workflow: IBookingWorkflow;
  payment: IBookingPayment;
  userId: mongoose.Types.ObjectId | null;
}

interface ITaxFilingModel extends mongoose.Model<ITaxFiling & ITimestamps> {
  paginate: (
    filter: any,
    options: IPaginateOptions
  ) => Promise<PaginatedData<ITaxFiling & ITimestamps & { id: string }>>;
  toJSON: (schema: any) => Promise<ITaxFiling & ITimestamps & { id: string }>;
}

const bookingWorkflowSchema = new mongoose.Schema<IBookingWorkflow>(
  {
    status: {
      type: String,
      enum: Object.values(BookingWorkflowStatusEnum),
      default: BookingWorkflowStatusEnum.SUBMITTED,
    },
    completedAt: {
      type: Date,
      default: null,
    },
    cancelledAt: {
      type: Date,
      default: null,
    },
    adminNotes: {
      type: String,
      trim: true,
      default: null,
    },
  },
  {
    _id: false,
  }
);

const bookingPaymentSchema = new mongoose.Schema<IBookingPayment>(
  {
    status: {
      type: String,
      enum: Object.values(BookingPaymentStatusEnum),
      default: BookingPaymentStatusEnum.PENDING,
    },
    amount: {
      type: Number,
      default: null,
    },
    currency: {
      type: String,
      trim: true,
      default: null,
    },
    paidAt: {
      type: Date,
      default: null,
    },
    refundedAt: {
      type: Date,
      default: null,
    },
  },
  {
    _id: false,
  }
);

const taxFilingSchema = new mongoose.Schema<ITaxFiling>(
  {
    referenceNumber: {
      type: String,
      unique: true,
      trim: true,
      required: true,
    },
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
    workflow: {
      type: bookingWorkflowSchema,
      default: () => ({}),
    },
    payment: {
      type: bookingPaymentSchema,
      default: () => ({}),
    },
    userId: {
      type: mongoose.SchemaTypes.ObjectId,
      ref: "User",
      default: null,
    },
  },
  {
    timestamps: true,
    collection: "taxFilings",
  }
);

taxFilingSchema.plugin(toJSON);
taxFilingSchema.plugin(paginate);

taxFilingSchema.pre("save", async function (next) {
  if (this.isModified("workflow.status")) {
    if (this.workflow.status === BookingWorkflowStatusEnum.COMPLETED) {
      this.workflow.completedAt = new Date();
    }

    if (this.workflow.status === BookingWorkflowStatusEnum.CANCELLED) {
      this.workflow.cancelledAt = new Date();
    }
  }

  if (this.isModified("payment.status")) {
    if (this.payment.status === BookingPaymentStatusEnum.PAID) {
      this.payment.paidAt = new Date();
    }

    if (this.payment.status === BookingPaymentStatusEnum.REFUNDED) {
      this.payment.refundedAt = new Date();
    }
  }
  next();
});

const taxFilingModel = mongoose.model<ITaxFiling, ITaxFilingModel>(
  "TaxFiling",
  taxFilingSchema
);

type HydratedTaxFiling = HydratedDocument<ITaxFiling & ITimestamps>;

export { taxFilingModel, type HydratedTaxFiling };
