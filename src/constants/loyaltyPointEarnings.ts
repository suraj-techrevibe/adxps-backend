import { LoyaltyTransactionSourceEnum } from "../lib/enums";

type LoyaltyPointEarning = {
  key: LoyaltyTransactionSourceEnum;
  points: number;
};

const loyaltyPointEarnings: LoyaltyPointEarning[] = [
  {
    key: LoyaltyTransactionSourceEnum.SIGNUP,
    points: 25,
  },
  {
    key: LoyaltyTransactionSourceEnum.REFERAL,
    points: 25,
  },
  {
    key: LoyaltyTransactionSourceEnum.TAX_FILING,
    points: 25,
  },
  {
    key: LoyaltyTransactionSourceEnum.TAX_EXPERT_BOOKING,
    points: 25,
  },
  {
    key: LoyaltyTransactionSourceEnum.TRAVEL_FLIGHT_BOOKING,
    points: 25,
  },
  {
    key: LoyaltyTransactionSourceEnum.TRAVEL_PACKAGE_BOOKING,
    points: 25,
  },
  {
    key: LoyaltyTransactionSourceEnum.CONSULT_APPOINTMENT_BOOKING,
    points: 25,
  },
  {
    key: LoyaltyTransactionSourceEnum.CONSULT_INSTRUCTOR_BOOKING,
    points: 25,
  },
  {
    key: LoyaltyTransactionSourceEnum.EVENT_BOOKING,
    points: 15,
  },
  {
    key: LoyaltyTransactionSourceEnum.REMITTANCE,
    points: 15,
  },
];

export { loyaltyPointEarnings };
