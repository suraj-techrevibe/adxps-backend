import { UserRightEnum, UserRoleEnum } from "../lib/enums";

const allRoles: Record<UserRoleEnum, string[]> = {
  [UserRoleEnum.ADMIN]: [
    UserRightEnum.GET_TAX_FILINGS,
    UserRightEnum.MANAGE_TAX_FILINGS,
    UserRightEnum.GET_TAX_EXPERT_BOOKINGS,
    UserRightEnum.MANAGE_TAX_EXPERT_BOOKINGS,

    UserRightEnum.GET_TRAVEL_FLIGHT_BOOKINGS,
    UserRightEnum.MANAGE_TRAVEL_FLIGHT_BOOKINGS,
    UserRightEnum.GET_TRAVEL_FLIGHT_DEALS,
    UserRightEnum.MANAGE_TRAVEL_FLIGHT_DEALS,
    UserRightEnum.GET_TRAVEL_PACKAGE_BOOKINGS,
    UserRightEnum.MANAGE_TRAVEL_PACKAGE_BOOKINGS,

    UserRightEnum.GET_CONSULT_APPOINTMENT_BOOKINGS,
    UserRightEnum.MANAGE_CONSULT_APPOINTMENT_BOOKINGS,
    UserRightEnum.GET_CONSULT_INSTRUCTOR_BOOKINGS,
    UserRightEnum.MANAGE_CONSULT_INSTRUCTOR_BOOKINGS,

    UserRightEnum.GET_EVENTS,
    UserRightEnum.MANAGE_EVENTS,
    UserRightEnum.GET_EVENT_BOOKINGS,
    UserRightEnum.MANAGE_EVENT_BOOKINGS,

    UserRightEnum.GET_CURRENCIES,
    UserRightEnum.MANAGE_CURRENCIES,

    UserRightEnum.GET_TESTIMONIALS,
    UserRightEnum.MANAGE_TESTIMONIALS,

    UserRightEnum.GET_CAREERS,
    UserRightEnum.MANAGE_CAREERS,
    UserRightEnum.GET_LOYALTY_TRANSACTIONS,
    UserRightEnum.MANAGE_LOYALTY_TRANSACTIONS,

    UserRightEnum.GET_VOUCHERS,
    UserRightEnum.MANAGE_VOUCHERS,
  ],
  [UserRoleEnum.USER]: [],
  [UserRoleEnum.SUPER_ADMIN]: [],
};

allRoles[UserRoleEnum.SUPER_ADMIN] = [
  ...allRoles[UserRoleEnum.ADMIN],
  UserRightEnum.GET_USERS,
  UserRightEnum.MANAGE_USERS,
];

const roles = Object.keys(UserRoleEnum);
const roleRights = new Map<string, string[]>(Object.entries(allRoles));

export { roles, roleRights };
