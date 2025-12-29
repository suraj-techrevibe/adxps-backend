import { LoyaltyTransactionSourceEnum } from "../lib/enums";

const loyaltyPointConfig: Record<LoyaltyTransactionSourceEnum, number> = {
  [LoyaltyTransactionSourceEnum.SIGNUP]: 25,
  [LoyaltyTransactionSourceEnum.REFERAL]: 25,
  [LoyaltyTransactionSourceEnum.TAX_FILING]: 25,
  [LoyaltyTransactionSourceEnum.TAX_EXPERT_BOOKING]: 25,
  [LoyaltyTransactionSourceEnum.TRAVEL_FLIGHT_BOOKING]: 25,
  [LoyaltyTransactionSourceEnum.TRAVEL_PACKAGE_BOOKING]: 25,
  [LoyaltyTransactionSourceEnum.CONSULT_APPOINTMENT_BOOKING]: 25,
  [LoyaltyTransactionSourceEnum.CONSULT_INSTRUCTOR_BOOKING]: 25,
  [LoyaltyTransactionSourceEnum.EVENT_BOOKING]: 15,
  [LoyaltyTransactionSourceEnum.REMITTANCE]: 15,
  [LoyaltyTransactionSourceEnum.VOUCHER]: 15,
};

export { loyaltyPointConfig };
