import mongoose from "mongoose";

import { config } from "../constants/config";
import { eventBookingModel } from "../models";
import { stripeService } from "../services";

interface ReconciliationResult {
  stripePaymentsWithoutBookings: Array<{
    paymentIntentId: string;
    amount: number;
    currency: string;
  }>;
  bookingsWithoutStripePayments: Array<{
    bookingId: string;
    paymentIntentId: string;
  }>;
  duplicateBookingsForPaymentIntents: Array<{
    paymentIntentId: string;
    bookingIds: string[];
  }>;
  mismatchedBookings: Array<{
    bookingId: string;
    paymentIntentId: string;
    bookingAmount: number;
    stripeAmount: number;
    bookingCurrency: string | null;
    stripeCurrency: string;
  }>;
}

async function reconcileStripeEventBookings(): Promise<ReconciliationResult> {
  const [paymentIntents, bookings] = await Promise.all([
    stripeService.listSuccessfulPaymentIntents("event"),
    eventBookingModel
      .find({ paymentIntentId: { $type: "string" } })
      .select("_id paymentIntentId totalAmount currency")
      .lean(),
  ]);
  const bookingsByPaymentIntent = new Map<string, typeof bookings>();
  for (const booking of bookings) {
    const paymentIntentId = booking.paymentIntentId!;
    const existing = bookingsByPaymentIntent.get(paymentIntentId) ?? [];
    existing.push(booking);
    bookingsByPaymentIntent.set(paymentIntentId, existing);
  }
  const stripePaymentsById = new Map(
    paymentIntents.map((paymentIntent) => [paymentIntent.id, paymentIntent])
  );

  const stripePaymentsWithoutBookings = paymentIntents
    .filter((paymentIntent) => !bookingsByPaymentIntent.has(paymentIntent.id))
    .map((paymentIntent) => ({
      paymentIntentId: paymentIntent.id,
      amount: paymentIntent.amount,
      currency: paymentIntent.currency.toUpperCase(),
    }));

  const bookingsWithoutStripePayments = bookings
    .filter((booking) => !stripePaymentsById.has(booking.paymentIntentId!))
    .map((booking) => ({
      bookingId: booking._id.toString(),
      paymentIntentId: booking.paymentIntentId!,
    }));

  const duplicateBookingsForPaymentIntents = Array.from(
    bookingsByPaymentIntent.entries()
  )
    .filter(([, matchingBookings]) => matchingBookings.length > 1)
    .map(([paymentIntentId, matchingBookings]) => ({
      paymentIntentId,
      bookingIds: matchingBookings.map((booking) => booking._id.toString()),
    }));

  const mismatchedBookings = bookings.flatMap((booking) => {
    const paymentIntent = stripePaymentsById.get(booking.paymentIntentId!);
    if (!paymentIntent) return [];

    const bookingAmount = Math.round(booking.totalAmount * 100);
    const bookingCurrency = booking.currency?.toUpperCase() ?? null;
    const stripeCurrency = paymentIntent.currency.toUpperCase();
    if (
      bookingAmount === paymentIntent.amount &&
      bookingCurrency === stripeCurrency
    ) {
      return [];
    }

    return [
      {
        bookingId: booking._id.toString(),
        paymentIntentId: paymentIntent.id,
        bookingAmount,
        stripeAmount: paymentIntent.amount,
        bookingCurrency,
        stripeCurrency,
      },
    ];
  });

  return {
    stripePaymentsWithoutBookings,
    bookingsWithoutStripePayments,
    duplicateBookingsForPaymentIntents,
    mismatchedBookings,
  };
}

async function main() {
  await mongoose.connect(config.mongoose.url, config.mongoose.options);
  const result = await reconcileStripeEventBookings();
  console.log(JSON.stringify(result, null, 2));

  if (
    result.stripePaymentsWithoutBookings.length ||
    result.bookingsWithoutStripePayments.length ||
    result.duplicateBookingsForPaymentIntents.length ||
    result.mismatchedBookings.length
  ) {
    process.exitCode = 1;
  }
}

main()
  .catch((error: unknown) => {
    console.error("Stripe event booking reconciliation failed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    if (mongoose.connection.readyState !== 0) {
      await mongoose.disconnect();
    }
  });
