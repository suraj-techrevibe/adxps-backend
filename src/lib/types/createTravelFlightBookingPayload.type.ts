import { CreateTravelFlightBookingRequest } from "../../validations/travel.validation";

export type CreateTravelFlightBookingPayload = Omit<
  CreateTravelFlightBookingRequest["body"],
  "dealId"
> & {
  referenceNumber: string;
  deal: {
    id: string;
    airlines: string;
    validUntil: string;
    validFrom: string;
    price: number;
  } | null;
};
