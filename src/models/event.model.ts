import slugify from "slugify";
import mongoose, { HydratedDocument } from "mongoose";

import { paginate, toJSON } from "../plugins";
import { EventCategoryEnum, EventStatusEnum } from "../lib/enums";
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
  total: number;
  bookingFee: number;
  sold: number;
}

interface IEventGuest {
  name: string;
  title: string;
}
interface IEventOrganizer {
  name: string;
  email: string;
}

interface IEventRefundPolicy {
  deadline: Date;
  description: string;
}

interface IEvent {
  slug: string;
  title: string;
  description: string;
  categories: EventCategoryEnum[];
  cover: string;
  venue: IEventVenue;
  schedule: IEventSchedule;
  isFree: boolean;
  currency: string | null;
  tickets: IEventTicket[];
  guests: IEventGuest[];
  organizer: IEventOrganizer;
  refundPolicy: IEventRefundPolicy | null;
  minimumAge: number | null;
  isTransferable: boolean | null;
  tags: string[];
  isExternalEvent: boolean;
  redirectLink: string | null;
  hightlightText: string;
  isFeatured: boolean;
  status: EventStatusEnum;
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
      required: true,
    },
    total: {
      type: Number,
      default: 0,
    },
    bookingFee: {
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
    title: {
      type: String,
      trim: true,
      required: true,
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
      default: "",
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
      },
      required: true,
      _id: false,
    },
    refundPolicy: {
      type: {
        deadline: {
          type: Date,
          required: true,
        },
        description: {
          type: String,
          required: true,
        },
      },
      default: null,
      _id: false,
    },
    minimumAge: {
      type: Number,
      default: null,
    },
    isTransferable: {
      type: Boolean,
      default: null,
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
    status: {
      type: String,
      enum: Object.values(EventStatusEnum),
      default: EventStatusEnum.DRAFT,
    },
  },
  {
    timestamps: true,
    collection: "events",
  }
);

eventSchema.plugin(toJSON);
eventSchema.plugin(paginate);

eventSchema.pre("save", async function (next) {
  if (this.isModified("title")) {
    const base = slugify(this.title, {
      lower: true,
      strict: true,
      trim: true,
    });

    const timestamp = Date.now();
    const randomNum = Math.floor(Math.random() * 10000);
    this.slug = `${base}-${timestamp}${randomNum}`;
  }
  next();
});

const eventModel = mongoose.model<IEvent, IEventModel>("Event", eventSchema);

type HydratedEvent = HydratedDocument<IEvent & ITimestamps>;

export { eventModel, type HydratedEvent };
