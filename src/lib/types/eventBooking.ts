import { HydratedEventBooking } from "../../models";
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
  totalBookingFee: number;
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
  sessionId: string;
  paymentIntentId: string;
  expiredAt: string;
  createdBy?: string | null;
};

export type EventBookingByAdminCreatePayload = {
  referenceNumber: string;
  eventId: string;
  customer: {
    name: string;
    email: string;
    phone: string;
  };
  currency: string;
  totalAmount: number;
  totalBookingFee?: number;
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
  sessionId?: string | null;
  paymentIntentId?: string | null;
  expiredAt: string;
  createdBy: string;
};

export type FreeEventBookingCreatePayload = {
  referenceNumber: string;
  eventId: string;
  customer: {
    name: string;
    email: string;
    phone: string;
  };
  payment: {
    method: string;
    status: PaymentStatusEnum;
  };
  expiredAt: string;
};

export type EventBookingTicketWithQr =
  HydratedEventBooking["tickets"][number] & {
    qrUrl: string;
  };
