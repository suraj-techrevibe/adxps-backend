import { EventBookingTicketStatusEnum, PaymentStatusEnum } from "../enums";

export type EventBookingCreatePayload = {
  referenceNumber: string;
  eventId: string;
  customer: {
    name: string;
    email: string;
    phone: string;
  };
  currency: string;
  totalAmount: number;
  tickets: Array<{
    id: string;
    variant: string;
    price: number;
    status: EventBookingTicketStatusEnum;
  }>;
  payment: {
    method: string;
    status: PaymentStatusEnum;
  };
  stripeSessionId: string;
  paymentIntentId: string;
  expiredAt: string;
};
