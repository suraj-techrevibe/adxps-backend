import { nanoid } from "nanoid";
import mongoose, { HydratedDocument } from "mongoose";

import { paginate, toJSON } from "../plugins";
import { EventCategoryEnum, EventStatusEnum } from "../lib/enums";
import { eventRoles } from "../constants/eventRbac";
import { IPaginateOptions, ITimestamps, PaginatedData } from "../lib/types";

interface IEventVenue {
  name: string;
  streetAddress: string;
  city: string;
  state: string;
  country: string;
  postalCode: string;
  coordinates: {
    lat: number;
    lng: number;
  } | null;
}

interface IEventScheduleOccurence {
  start: Date;
  end: Date;
  entry: Date;
}

interface IEventSchedule {
  timezone: string;
  occurrences: IEventScheduleOccurence[];
}

interface IEventTicket {
  variant: string;
  price: number;
  bookingFee: number;
  isLimited: boolean;
  total: number;
  sold: number;
}

interface IEventGuest {
  name: string;
  role: string;
  phone: string;
  avatar?: string;
}
interface IEventOrganizer {
  name: string;
  email: string;
  avatar?: string;
}

interface IEvent {
  slug: string;
  title: string;
  description: string;
  categories: EventCategoryEnum[];
  cover: string;
  images: string[];
  venue: IEventVenue;
  schedule: IEventSchedule;
  isFree: boolean;
  currency: string | null;
  tickets: IEventTicket[];
  guests: IEventGuest[];
  partnersAndCommunities: IEventGuest[];
  organizer: IEventOrganizer;
  policy: string | null;
  minimumAge: number | null;
  isTransferable: boolean | null;
  tags: string[];
  isExternalEvent: boolean;
  redirectLink: string | null;
  hightlightText: string | null;
  isFeatured: boolean;
  isEOM: boolean;
  status: EventStatusEnum;
  managementUsers: Array<{
    userId: mongoose.Types.ObjectId;
    role: string;
    assignedAt: Date;
  }>;
  createdBy?: mongoose.Types.ObjectId;
  allowCustomPrice: boolean;
  customPriceAmounts: number[];
  customPriceNote?: string;
  platformFeePercent: number;
  isDeleted?: boolean;
  deletedAt?: Date;
}

interface IEventModel extends mongoose.Model<IEvent & ITimestamps> {
  paginate: (
    filter: any,
    options: IPaginateOptions
  ) => Promise<PaginatedData<IEvent & ITimestamps & { id: string }>>;
  toJSON: (schema: any) => Promise<IEvent & ITimestamps & { id: string }>;
}

const eventTicketSchema = new mongoose.Schema<IEventTicket>(
  {
    variant: {
      type: String,
      trim: true,
      required: true,
    },
    price: {
      type: Number,
      default: 0,
    },
    bookingFee: {
      type: Number,
      default: 0,
    },
    isLimited: {
      type: Boolean,
      default: true,
    },
    total: {
      type: Number,
      default: 0,
    },
    sold: {
      type: Number,
      default: 0,
    },
  },
  {
    _id: false,
  }
);

const eventScheduleOccurenceSchema =
  new mongoose.Schema<IEventScheduleOccurence>(
    {
      start: {
        type: Date,
        required: true,
      },
      end: {
        type: Date,
        required: true,
      },
      entry: {
        type: Date,
        required: true,
      },
    },
    {
      _id: false,
    }
  );

const eventGuestSchema = new mongoose.Schema<IEventGuest>(
  {
    name: {
      type: String,
      trim: true,
      required: true,
    },
    role: {
      type: String,
      trim: true,
      required: true,
    },
    phone: {
      type: String,
      trim: true,
      default: "",
    },
    avatar: {
      type: String,
      default: "",
    },
  },
  {
    _id: false,
  }
);

const eventSchema = new mongoose.Schema<IEvent>(
  {
    slug: {
      type: String,
      unique: true,
      default: nanoid(10),
      trim: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
    },
    description: {
      type: String,
      required: true,
      trim: true,
    },
    categories: {
      type: [
        {
          type: String,
          enum: Object.values(EventCategoryEnum),
        },
      ],
      required: true,
    },
    cover: {
      type: String,
      required: true,
    },
    images: {
      type: [String],
      default: [],
    },
    venue: {
      type: {
        name: {
          type: String,
          required: true,
          trim: true,
        },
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
        country: {
          type: String,
          required: true,
          trim: true,
        },
        postalCode: {
          type: String,
          required: true,
          trim: true,
        },
        coordinates: {
          type: {
            lat: {
              type: Number,
              required: true,
            },
            lng: {
              type: Number,
              required: true,
            },
          },
          default: null,
          _id: false,
        },
      },
      required: true,
      _id: false,
    },
    schedule: {
      type: {
        timezone: {
          type: String,
          required: true,
          trim: true,
        },
        occurrences: {
          type: [eventScheduleOccurenceSchema],
          required: true,
        },
      },
      required: true,
      _id: false,
    },
    isFree: {
      type: Boolean,
      default: false,
    },
    currency: {
      type: String,
      default: null,
    },
    tickets: {
      type: [eventTicketSchema],
      default: [],
    },
    guests: {
      type: [eventGuestSchema],
      default: [],
    },
    partnersAndCommunities: {
      type: [eventGuestSchema],
      default: [],
    },
    organizer: {
      type: {
        name: {
          type: String,
          required: true,
          trim: true,
        },
        email: {
          type: String,
          required: true,
          trim: true,
        },
        avatar: {
          type: String,
          default: "",
        },
      },
      required: true,
      _id: false,
    },
    policy: {
      type: String,
      default: null,
    },
    minimumAge: {
      type: Number,
      default: null,
    },
    isTransferable: {
      type: Boolean,
      required: true,
    },
    tags: {
      type: [
        {
          type: String,
          trim: true,
        },
      ],
      default: [],
    },
    isExternalEvent: {
      type: Boolean,
      default: false,
    },
    redirectLink: {
      type: String,
      trim: true,
      default: null,
    },
    hightlightText: {
      type: String,
      trim: true,
      default: null,
    },
    isFeatured: {
      type: Boolean,
      default: false,
    },
    isEOM: {
      type: Boolean,
      default: false,
    },
    allowCustomPrice: {
      type: Boolean,
      default: false,
    },
    customPriceAmounts: {
      type: [Number],
      default: [],
    },
    customPriceNote: {
      type: String,
      default: "",
    },
    status: {
      type: String,
      enum: Object.values(EventStatusEnum),
      default: EventStatusEnum.DRAFT,
    },
    managementUsers: {
      type: [
        {
          userId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
          },
          role: {
            type: String,
            enum: Object.values(eventRoles),
            required: true,
          },
          assignedAt: {
            type: Date,
            default: Date.now,
          },
        },
      ],
      default: [],
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    platformFeePercent: {
      type: Number,
      min: 0,
      max: 100,
      default: 5,
    },
    isDeleted: { type: Boolean, default: false },
    deletedAt: { type: Date, default: null },
  },
  {
    timestamps: true,
    collection: "events",
  }
);

eventSchema.index({ createdAt: -1 });
eventSchema.index({ status: 1, createdAt: -1 });
eventSchema.index({ createdBy: 1, createdAt: -1 });
eventSchema.index({ "managementUsers.userId": 1, createdAt: -1 });
eventSchema.index({ "schedule.occurrences.start": 1 });
eventSchema.plugin(toJSON);
eventSchema.plugin(paginate);

const eventModel = mongoose.model<IEvent, IEventModel>("Event", eventSchema);

type HydratedEvent = HydratedDocument<IEvent & ITimestamps>;

export { eventModel, type HydratedEvent };
