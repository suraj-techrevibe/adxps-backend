import { z } from "zod";

import {
  FlightDealStatusEnum,
  TicketCategoryEnum,
  TravelTypeEnum,
} from "../lib/enums";
import { isValidObjectId } from "mongoose";

const travelFlightSegmentSchema = z.object({
  ticketCategory: z.nativeEnum(TicketCategoryEnum, {
    message: "Ticket category is invalid",
  }),
  departureLocation: z
    .string({
      message: "Departure location is required",
    })
    .trim()
    .nonempty({
      message: "Departure location must not be empty",
    }),
  destinationLocation: z
    .string({
      message: "Destination location is required",
    })
    .trim()
    .nonempty({
      message: "Deestination location must not be empty",
    }),
  departureDate: z
    .string({
      message: "Departure date is required",
    })
    .trim()
    .nonempty({
      message: "Departure date must not be empty",
    }),
  passengers: z
    .object({
      adults: z.string().array().optional(),
      children: z.string().array().optional(),
      infants: z.string().array().optional(),
    })
    .optional(),
});

const createTravelFlightBooking = z.object({
  body: z.object({
    firstName: z.string({ message: "First name is required" }).trim().min(2, {
      message: "First name must be at least 2 characters long",
    }),
    lastName: z
      .string({
        message: "Last name is required",
      })
      .trim()
      .min(2, {
        message: "Last name must be at least 2 characters long",
      }),
    phone: z.string({ message: "Phone is required" }).trim().nonempty({
      message: "Phone number must not be empty",
    }),
    email: z
      .string({
        message: "Email is required",
      })
      .email({
        message: "Email is invalid",
      }),
    travelType: z.nativeEnum(TravelTypeEnum, {
      message: "Travel type is invalid",
    }),
    segments: z
      .array(travelFlightSegmentSchema, {
        message: "Segments is required",
      })
      .min(1, {
        message: "Segments must have at least one item",
      }),
    returnDate: z
      .string({
        message: "Return date must be string",
      })
      .trim()
      .optional(),
    dealId: z
      .string({
        message: "FlightDeal must be string",
      })
      .trim()
      .refine(
        (val) => {
          return isValidObjectId(val);
        },
        {
          message: "FlightDealId is invalid",
        }
      )
      .optional(),
    notes: z
      .string({
        message: "Notes must be string",
      })
      .optional(),
    hasAgreed: z
      .boolean({
        message: "Has agreed is required",
      })
      .refine((value) => value, {
        message: "User must agree to the terms",
      }),
  }),
});

type CreateTravelFlightBookingRequest = z.infer<
  typeof createTravelFlightBooking
>;

const createTravelPackageBooking = z.object({
  body: z.object({
    firstName: z.string({ message: "First name is required" }).trim().min(2, {
      message: "First name must be at least 2 characters long",
    }),
    lastName: z
      .string({
        message: "Last name is required",
      })
      .trim()
      .min(2, {
        message: "Last name must be at least 2 characters long",
      }),
    phone: z.string({ message: "Phone is required" }).trim().nonempty({
      message: "Phone number must not be empty",
    }),
    email: z
      .string({
        message: "Email is required",
      })
      .email({
        message: "Email is invalid",
      }),
    address: z
      .string({
        message: "Address is required",
      })
      .trim()
      .nonempty({
        message: "Address must not be empty",
      }),
    packageName: z
      .string({
        message: "Package name is required",
      })
      .trim()
      .nonempty({
        message: "Package name mustnot be empty",
      }),
    duration: z
      .number({
        message: "Duration is required",
      })
      .min(1, {
        message: "Duration must be greater than 0",
      }),
    destinationLocation: z
      .string({
        message: "Destination location is required",
      })
      .trim()
      .nonempty({
        message: "Deestination location must not be empty",
      }),
    departureDate: z
      .string({
        message: "Departure date is required",
      })
      .trim()
      .nonempty({
        message: "Departure date must not be empty",
      }),
    passengers: z
      .object({
        adults: z.string().array().optional(),
        children: z.string().array().optional(),
        infants: z.string().array().optional(),
      })
      .optional(),
    includeAirportPickup: z.boolean({
      message: "Include airport pickup is required",
    }),
    includeHotelBooking: z.boolean({
      message: "Include hotel booking is required",
    }),
    notes: z
      .string({
        message: "Notes must be string",
      })
      .optional(),
    hasAgreed: z
      .boolean({
        message: "Has agreed is required",
      })
      .refine((value) => value, {
        message: "User must agree to the terms",
      }),
  }),
});

type CreateTravelPackageBookingRequest = z.infer<
  typeof createTravelPackageBooking
>;

const submitTravelInquiry = z.object({
  body: z.object({
    firstName: z
      .string({
        required_error: "First name is required",
        invalid_type_error: "First name must be string",
      })
      .trim()
      .min(2, {
        message: "First name must be at least 2 characters long",
      }),
    lastName: z
      .string({
        required_error: "Last name is required",
        invalid_type_error: "Last name must be string",
      })
      .trim()
      .min(2, {
        message: "Last name must be at least 2 characters long",
      }),
    phone: z
      .string({
        required_error: "Phone is required",
        invalid_type_error: "Phone must be string",
      })
      .trim()
      .nonempty({
        message: "Phone must not be empty",
      }),
    email: z
      .string({
        required_error: "Email is required",
        invalid_type_error: "Email must be string",
      })
      .email({
        message: "Email is invalid",
      }),
    purpose: z
      .string({
        required_error: "Purpose is required",
        invalid_type_error: "Purpose must be string",
      })
      .trim()
      .nonempty({
        message: "Purpose mustnot be empty",
      }),
    notes: z
      .string({
        required_error: "Notes is required",
        invalid_type_error: "Notes must be string",
      })
      .trim()
      .min(25, {
        message: "Notes must be at least 25 characters long",
      }),
  }),
});

type SubmitTravelInquiryRequest = z.infer<typeof submitTravelInquiry>;

const getTravelFlightDeals = z.object({
  query: z.object({
    limit: z.coerce
      .number({
        message: "Limit must be number",
      })
      .optional(),
    page: z.coerce
      .number({
        message: "Page must be number",
      })
      .optional(),
    status: z
      .nativeEnum(FlightDealStatusEnum, {
        message: "Status is invalid",
      })
      .optional(),
    travelType: z
      .union([
        z.nativeEnum(TravelTypeEnum, { message: "Travel type is invalid" }),
        z.array(
          z.nativeEnum(TravelTypeEnum, { message: "Travel type is invalid" })
        ),
      ])
      .optional(),
    ticketCategory: z
      .union([
        z.nativeEnum(TicketCategoryEnum, {
          message: "Ticket category is invalid",
        }),
        z.array(
          z.nativeEnum(TicketCategoryEnum, {
            message: "Ticket category is invalid",
          })
        ),
      ])
      .optional(),
    sortBy: z.string().optional(),
  }),
});

type GetTravelFlightDealsRequest = z.infer<typeof getTravelFlightDeals>;

const getTravelFlightDeal = z.object({
  params: z.object({
    flightDealId: z.string().refine(
      (val) => {
        return isValidObjectId(val);
      },
      {
        message: "FlightDealId is invalid",
      }
    ),
  }),
});

type GetTravelFlightDealRequest = z.infer<typeof getTravelFlightDeal>;

const getPublicTravelFlightDeals = z.object({
  query: z.object({
    limit: z.coerce
      .number({
        message: "Limit must be number",
      })
      .optional(),
    page: z.coerce
      .number({
        message: "Page must be number",
      })
      .optional(),
    sortBy: z.string().optional(),
    travelType: z
      .union([
        z.nativeEnum(TravelTypeEnum, { message: "Travel type is invalid" }),
        z.array(
          z.nativeEnum(TravelTypeEnum, { message: "Travel type is invalid" })
        ),
      ])
      .optional(),
    ticketCategory: z
      .union([
        z.nativeEnum(TicketCategoryEnum, {
          message: "Ticket category is invalid",
        }),
        z.array(
          z.nativeEnum(TicketCategoryEnum, {
            message: "Ticket category is invalid",
          })
        ),
      ])
      .optional(),
  }),
});

type GetPublicTravelFlightDealsRequest = z.infer<
  typeof getPublicTravelFlightDeals
>;

const getPublicTravelFlightDeal = z.object({
  params: z.object({
    flightDealId: z.string().refine(
      (val) => {
        return isValidObjectId(val);
      },
      {
        message: "FlightDealId is invalid",
      }
    ),
  }),
});

type GetPublicTravelFlightDealRequest = z.infer<
  typeof getPublicTravelFlightDeal
>;

const createTravelFlightDeal = z.object({
  body: z.object({
    airlines: z
      .string({
        message: "Airlines is required",
      })
      .nonempty({
        message: "Airlines must not be empty",
      }),
    travelType: z.nativeEnum(TravelTypeEnum, {
      message: "Travel type is invalid",
    }),
    ticketCategory: z.nativeEnum(TicketCategoryEnum, {
      message: "Ticket category is invalid",
    }),
    departureLocation: z
      .string({
        message: "Departure location is required",
      })
      .trim()
      .nonempty({
        message: "Departure location must not be empty",
      }),
    destinationLocation: z
      .string({
        message: "Destination location is required",
      })
      .trim()
      .nonempty({
        message: "Deestination location must not be empty",
      }),
    departureDate: z
      .string({
        message: "Departure date is required",
      })
      .trim()
      .nonempty({
        message: "Departure date must not be empty",
      }),
    returnDate: z
      .string({
        message: "Return date is required",
      })
      .trim()
      .nonempty({
        message: "Return date must not be empty",
      })
      .optional(),
    price: z
      .number({
        message: "Price is required",
      })
      .refine(
        (value) => {
          return value >= 0;
        },
        {
          message: "Price must not be less than 0",
        }
      ),
    cover: z
      .string({
        message: "Cover is required",
      })
      .url({
        message: "Cover must be url",
      }),
    order: z
      .number({
        message: "Order is required",
      })
      .refine(
        (value) => {
          return value >= 0;
        },
        {
          message: "Order must not be less than 0",
        }
      ),
    targetForm: z
      .string({
        required_error: "Target form is required",
        invalid_type_error: "Target form must be string",
      })
      .trim()
      .nonempty({
        message: "Target form must not be empty",
      }),
  }),
});

type CreateTravelFlightDealRequest = z.infer<typeof createTravelFlightDeal>;

const updateTravelFlightDeal = z.object({
  params: z.object({
    flightDealId: z.string().refine(
      (val) => {
        return isValidObjectId(val);
      },
      {
        message: "FlightDealId is invalid",
      }
    ),
  }),
  body: z.object({
    airlines: z
      .string({
        message: "Airlines must be string",
      })
      .nonempty({
        message: "Airlines must not be empty",
      })
      .optional(),
    travelType: z
      .nativeEnum(TravelTypeEnum, {
        message: "Travel type is invalid",
      })
      .optional(),
    ticketCategory: z
      .nativeEnum(TicketCategoryEnum, {
        message: "Ticket category is invalid",
      })
      .optional(),
    departureLocation: z
      .string({
        message: "Departure location must be string",
      })
      .trim()
      .nonempty({
        message: "Departure location must not be empty",
      })
      .optional(),
    destinationLocation: z
      .string({
        message: "Destination location must be string",
      })
      .trim()
      .nonempty({
        message: "Deestination location must not be empty",
      })
      .optional(),
    departureDate: z
      .string({
        message: "Departure date is required",
      })
      .trim()
      .nonempty({
        message: "Departure date must not be empty",
      })
      .optional(),
    returnDate: z
      .string({
        message: "Return date is required",
      })
      .trim()
      .nonempty({
        message: "Return date must not be empty",
      })
      .optional(),
    price: z
      .number({
        message: "Price must be number",
      })
      .refine(
        (value) => {
          return value >= 0;
        },
        {
          message: "Price must not be less than 0",
        }
      )
      .optional(),
    cover: z
      .string({
        message: "Cover must be string",
      })
      .url({
        message: "Cover must be url",
      })
      .optional(),
    order: z
      .number({
        message: "Order must be number",
      })
      .refine(
        (value) => {
          return value >= 0;
        },
        {
          message: "Order must not be less than 0",
        }
      )
      .optional(),
    targetForm: z
      .string({
        invalid_type_error: "Target form must be string",
      })
      .trim()
      .nonempty({
        message: "Target form must not be empty",
      })
      .optional(),
  }),
});

type UpdateTravelFlightDealRequest = z.infer<typeof updateTravelFlightDeal>;

const changeTravelFlightDealStatus = z.object({
  params: z.object({
    flightDealId: z.string().refine(
      (val) => {
        return isValidObjectId(val);
      },
      {
        message: "FlightDealId is invalid",
      }
    ),
  }),
  body: z.object({
    status: z.nativeEnum(FlightDealStatusEnum, {
      message: "Status is invalid",
    }),
  }),
});

type ChangeTravelFlightDealStatusRequest = z.infer<
  typeof changeTravelFlightDealStatus
>;

export {
  createTravelFlightBooking,
  type CreateTravelFlightBookingRequest,
  createTravelPackageBooking,
  type CreateTravelPackageBookingRequest,
  submitTravelInquiry,
  type SubmitTravelInquiryRequest,
  getTravelFlightDeals,
  type GetTravelFlightDealsRequest,
  getTravelFlightDeal,
  type GetTravelFlightDealRequest,
  getPublicTravelFlightDeals,
  type GetPublicTravelFlightDealsRequest,
  getPublicTravelFlightDeal,
  type GetPublicTravelFlightDealRequest,
  createTravelFlightDeal,
  type CreateTravelFlightDealRequest,
  updateTravelFlightDeal,
  type UpdateTravelFlightDealRequest,
  changeTravelFlightDealStatus,
  type ChangeTravelFlightDealStatusRequest,
};
