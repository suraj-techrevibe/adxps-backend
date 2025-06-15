import { z } from "zod";

import { TicketCategoryEnum, TravelTypeEnum } from "../lib/enums";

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
      }),
    passengers: z
      .object({
        adults: z.string().array().optional(),
        children: z.string().array().optional(),
        infants: z.string().array().optional(),
      })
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

export { createTravelFlightBooking, type CreateTravelFlightBookingRequest };
