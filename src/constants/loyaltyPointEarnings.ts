import { LoyaltyPointTransactionSourceEnum } from "../lib/enums";

type LoyaltyPointEarning = {
  key: LoyaltyPointTransactionSourceEnum;
  point: number;
};

const loyaltyPointEarnings: LoyaltyPointEarning[] = [
  {
    key: LoyaltyPointTransactionSourceEnum.SIGNUP,
    point: 25,
  },
  {
    key: LoyaltyPointTransactionSourceEnum.REFERAL,
    point: 25,
  },
  {
    key: LoyaltyPointTransactionSourceEnum.TAX_FILING,
    point: 25,
  },
  {
    key: LoyaltyPointTransactionSourceEnum.TAX_EXPERT_BOOKING,
    point: 25,
  },
  {
    key: LoyaltyPointTransactionSourceEnum.TRAVEL_FLIGHT_BOOKING,
    point: 25,
  },
  {
    key: LoyaltyPointTransactionSourceEnum.TRAVEL_PACKAGE_BOOKING,
    point: 25,
  },
  {
    key: LoyaltyPointTransactionSourceEnum.CONSULT_APPOINTMENT_BOOKING,
    point: 25,
  },
  {
    key: LoyaltyPointTransactionSourceEnum.CONSULT_INSTRUCTOR_BOOKING,
    point: 25,
  },
  {
    key: LoyaltyPointTransactionSourceEnum.EVENT_BOOKING,
    point: 15,
  },
  {
    key: LoyaltyPointTransactionSourceEnum.REMITTANCE,
    point: 15,
  },
];

export { loyaltyPointEarnings };
