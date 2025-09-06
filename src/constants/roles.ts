import { UserRoleEnum } from "../lib/enums/userRole.enum";

const allRoles: Record<UserRoleEnum, string[]> = {
  [UserRoleEnum.ADMIN]: [
    "manageFlightDeals",
    "manageCurrencies",
    "getEvents",
    "manageEvents",
    "getEventBookings",
    "manageEventBookings",
  ],
  [UserRoleEnum.USER]: [],
  [UserRoleEnum.SUPER_ADMIN]: [],
};

allRoles[UserRoleEnum.SUPER_ADMIN] = [
  ...allRoles[UserRoleEnum.ADMIN],
  "getUsers",
  "manageUsers",
];

const roles = Object.keys(UserRoleEnum);
const roleRights = new Map<string, string[]>(Object.entries(allRoles));

export { roles, roleRights };
