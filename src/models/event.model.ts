import slugify from "slugify";
import mongoose, { HydratedDocument } from "mongoose";

import { paginate, toJSON } from "../plugins";
import { EventCategoryEnum } from "../lib/enums";
import { IPaginateOptions, ITimestamps, PaginatedData } from "../lib/types";

interface IEventVenue {
  name: string;
  address: string;
  city: string;
  country: string;
  coordinates: {
    lat: number;
    lng: number;
  } | null;
}

interface IEventSchedule {
  start: {
    date: string;
    time: string;
  };
  end: {
    date: string;
    time: string;
  };
  entry: string;
  timezone: string;
}

interface IEventTicket {
  variant: string;
  price: number;
  currency: string;
  quantity: number;
  sold: number;
}

interface IEventOrganizer {
  name: string;
  email: string;
}

interface IEvent {
  slug: string;
  title: string;
  description: string;
  category: EventCategoryEnum;
  cover: string;
  venue: IEventVenue;
  schedule: IEventSchedule;
  tickets: IEventTicket[];
  organizer: IEventOrganizer;
  refundPolicy: string;
  minimumAge: number | null;
  isTransferable: boolean;
  tags: string[];
  isHidden: boolean;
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
      required: true,
    },
    price: {
      type: Number,
      required: true,
    },
    currency: {
      type: String,
      required: true,
    },
    quantity: {
      type: Number,
      required: true,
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

const eventBookingSchema = new mongoose.Schema<IEvent>(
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
    category: {
      type: String,
      enum: Object.values(EventCategoryEnum),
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
        address: {
          type: String,
          required: true,
          trim: true,
        },
        city: {
          type: String,
          required: true,
          trim: true,
        },
        country: {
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
        start: {
          type: {
            date: {
              type: String,
              required: true,
              trim: true,
            },
            time: {
              type: String,
              required: true,
              trim: true,
            },
          },
          required: true,
          _id: false,
        },
        end: {
          type: {
            date: {
              type: String,
              required: true,
              trim: true,
            },
            time: {
              type: String,
              required: true,
              trim: true,
            },
          },
          required: true,
          _id: false,
        },
        entry: {
          type: String,
          required: true,
          trim: true,
        },
        timezone: {
          type: String,
          required: true,
          trim: true,
        },
      },
      required: true,
      _id: false,
    },
    tickets: {
      type: [eventTicketSchema],
      validate: {
        validator: function (arr: IEventTicket[]) {
          return arr.length >= 1;
        },
        message: "At least 1 ticket is required",
      },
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
      type: String,
      required: true,
      trim: true,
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
    isHidden: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
    collection: "events",
  }
);

eventBookingSchema.plugin(toJSON);
eventBookingSchema.plugin(paginate);

eventBookingSchema.pre("save", async function (next) {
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

const eventModel = mongoose.model<IEvent, IEventModel>(
  "Events",
  eventBookingSchema
);

type HydratedEvent = HydratedDocument<IEvent & ITimestamps>;

export { eventModel, type HydratedEvent };
