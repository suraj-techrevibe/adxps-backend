import { CreateTravelFlightBookingRequest } from "../../validations/travel.validation";

export type CreateTravelFlightBookingPayload = Omit<
  CreateTravelFlightBookingRequest["body"],
  "dealId"
> & {
  referenceNumber: string;
  deal: {
    id: string;
    airlines: string;
    departureDate: string;
    returnDate: string | null;
    price: number;
  } | null;
  userId: string | null;
};
