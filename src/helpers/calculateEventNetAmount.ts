export const STRIPE_PROCESSING_RATE = 0.03;
export const GST_RATE = 0.1;
export const DEFAULT_PLATFORM_FEE_RATE = 0.05;

function roundCurrency(amount: number): number {
  return Math.round((amount + Number.EPSILON) * 100) / 100;
}

export function calculateEventNetAmount(
  grossAmount: number,
  platformFeePercent = DEFAULT_PLATFORM_FEE_RATE * 100
) {
  const stripeProcessingFee = roundCurrency(
    grossAmount * STRIPE_PROCESSING_RATE
  );
  const amountAfterStripe = roundCurrency(grossAmount - stripeProcessingFee);
  const gstAmount = roundCurrency(amountAfterStripe * GST_RATE);
  const amountAfterGst = roundCurrency(amountAfterStripe - gstAmount);
  const platformFeeAmount = roundCurrency(
    amountAfterGst * (platformFeePercent / 100)
  );
  const netAmount = roundCurrency(amountAfterGst - platformFeeAmount);

  return {
    grossAmount: roundCurrency(grossAmount),
    stripeProcessingFee,
    gstAmount,
    platformFeePercent,
    platformFeeAmount,
    netAmount,
  };
}
