import { HydratedEventBooking } from "../../models";
import {
  EventBookingTicketStatusEnum,
  EventBookingPaymentStatusEnum,
} from "../enums";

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
  subtotalAmount?: number;
  discountAmount?: number;
  promotionId?: string | null;
  promotionCode?: string | null;
  totalBookingFee: number;
  tickets: Array<{
    id: string;
    variant: string;
    price: number;
    status: EventBookingTicketStatusEnum;
  }>;
  payment: {
    method: string;
    status: EventBookingPaymentStatusEnum;
  };
  sessionId: string;
  paymentIntentId: string;
  expiredAt: string;
  userId?: string | null;
  isAdminBooking?: boolean;
};

export type EventBookingByAdminCreatePayload = {
  referenceNumber: string;
  eventId: string;
  customer: {
    name?: string;
    email?: string;
    phone?: string;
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
    status: EventBookingPaymentStatusEnum;
  };
  sessionId?: string | null;
  paymentIntentId?: string | null;
  expiredAt: string;
  userId: string;
  isAdminBooking: boolean;
};

export type FreeEventBookingCreatePayload = {
  referenceNumber: string;
  eventId: string;
  customer: {
    name?: string;
    email?: string;
    phone?: string;
  };
  tickets: Array<{
    id: string;
    variant: string;
    price: number;
    status: EventBookingTicketStatusEnum;
  }>;
  payment: {
    method: string;
    status: EventBookingPaymentStatusEnum;
  };
  expiredAt: string;
  userId: string | null;
  isAdminBooking: boolean;
};

export type EventBookingTicketWithQr =
  HydratedEventBooking["tickets"][number] & {
    qrUrl: string;
  };
