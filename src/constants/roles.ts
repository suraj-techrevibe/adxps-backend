import { UserRightEnum, UserRoleEnum } from "../lib/enums";

const allRoles: Record<UserRoleEnum, string[]> = {
  [UserRoleEnum.USER]: [],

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
    UserRightEnum.ASSIGN_EVENT_USERS,
    UserRightEnum.VIEW_EVENT_USERS,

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

    UserRightEnum.GET_LOAN_INQUIRIES,
    UserRightEnum.MANAGE_LOAN_INQUIRIES,
    UserRightEnum.GET_CONTACT_SUBMISSIONS,
    UserRightEnum.MANAGE_CONTACT_SUBMISSIONS,

    UserRightEnum.GET_KIRTAN_SAA_NJH_VOLUNTEERS,
    UserRightEnum.MANAGE_KIRTAN_SAA_NJH_VOLUNTEERS,
    UserRightEnum.GET_KIRTAN_SAA_NJH_PARTNERS,
    UserRightEnum.MANAGE_KIRTAN_SAA_NJH_PARTNERS,
    UserRightEnum.GET_KIRTAN_SAA_NJH_DONATIONS,
    UserRightEnum.MANAGE_KIRTAN_SAA_NJH_DONATIONS,
  ],

  [UserRoleEnum.SUPER_ADMIN]: [
    UserRightEnum.GET_USERS,
    UserRightEnum.MANAGE_USERS,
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
    UserRightEnum.ASSIGN_EVENT_USERS,
    UserRightEnum.VIEW_EVENT_USERS,
    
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

    UserRightEnum.GET_DASHBOARD_ANALYTICS,
    UserRightEnum.GET_EVENT_ANALYTICS,
    UserRightEnum.GET_TRAVEL_ANALYTICS,
    UserRightEnum.GET_CONSULT_ANALYTICS,
    UserRightEnum.GET_TAXATION_ANALYTICS,

    // Agent management
    UserRightEnum.CREATE_AGENTS,
    UserRightEnum.MANAGE_AGENTS,
    UserRightEnum.VIEW_AGENTS,
    UserRightEnum.DELETE_AGENTS,
    UserRightEnum.VIEW_HIERARCHY_ANALYTICS,

    UserRightEnum.GET_LOAN_INQUIRIES,
    UserRightEnum.MANAGE_LOAN_INQUIRIES,
    UserRightEnum.GET_CONTACT_SUBMISSIONS,
    UserRightEnum.MANAGE_CONTACT_SUBMISSIONS,

    UserRightEnum.GET_KIRTAN_SAA_NJH_VOLUNTEERS,
    UserRightEnum.MANAGE_KIRTAN_SAA_NJH_VOLUNTEERS,
    UserRightEnum.GET_KIRTAN_SAA_NJH_PARTNERS,
    UserRightEnum.MANAGE_KIRTAN_SAA_NJH_PARTNERS,
    UserRightEnum.GET_KIRTAN_SAA_NJH_DONATIONS,
    UserRightEnum.MANAGE_KIRTAN_SAA_NJH_DONATIONS,
  ],

  // Module Admin Roles
  [UserRoleEnum.EVENT_ADMIN]: [
    UserRightEnum.GET_USERS,
    UserRightEnum.MANAGE_USERS,
    UserRightEnum.GET_EVENTS,
    UserRightEnum.MANAGE_EVENTS,
    UserRightEnum.GET_EVENT_BOOKINGS,
    UserRightEnum.MANAGE_EVENT_BOOKINGS,
    UserRightEnum.GET_EVENT_USERS,
    UserRightEnum.MANAGE_EVENT_USERS,
    UserRightEnum.CREATE_EVENT_AGENTS,
    UserRightEnum.MANAGE_EVENT_AGENTS,
    UserRightEnum.VIEW_EVENT_AGENTS,
  ],

  [UserRoleEnum.TRAVEL_ADMIN]: [
    UserRightEnum.GET_USERS,
    UserRightEnum.MANAGE_USERS,
    UserRightEnum.GET_TRAVEL_FLIGHT_BOOKINGS,
    UserRightEnum.MANAGE_TRAVEL_FLIGHT_BOOKINGS,
    UserRightEnum.GET_TRAVEL_FLIGHT_DEALS,
    UserRightEnum.MANAGE_TRAVEL_FLIGHT_DEALS,
    UserRightEnum.GET_TRAVEL_PACKAGE_BOOKINGS,
    UserRightEnum.MANAGE_TRAVEL_PACKAGE_BOOKINGS,
    UserRightEnum.GET_TRAVEL_USERS,
    UserRightEnum.MANAGE_TRAVEL_USERS,
    UserRightEnum.CREATE_TRAVEL_AGENTS,
    UserRightEnum.MANAGE_TRAVEL_AGENTS,
    UserRightEnum.VIEW_TRAVEL_AGENTS,
  ],

  [UserRoleEnum.CONSULT_ADMIN]: [
    UserRightEnum.GET_USERS,
    UserRightEnum.MANAGE_USERS,
    UserRightEnum.GET_CONSULT_APPOINTMENT_BOOKINGS,
    UserRightEnum.MANAGE_CONSULT_APPOINTMENT_BOOKINGS,
    UserRightEnum.GET_CONSULT_INSTRUCTOR_BOOKINGS,
    UserRightEnum.MANAGE_CONSULT_INSTRUCTOR_BOOKINGS,
    UserRightEnum.GET_CONSULT_USERS,
    UserRightEnum.MANAGE_CONSULT_USERS,
    UserRightEnum.CREATE_CONSULT_AGENTS,
    UserRightEnum.MANAGE_CONSULT_AGENTS,
    UserRightEnum.VIEW_CONSULT_AGENTS,
  ],

  [UserRoleEnum.TAXATION_ADMIN]: [
    UserRightEnum.GET_USERS,
    UserRightEnum.MANAGE_USERS,
    UserRightEnum.GET_TAX_FILINGS,
    UserRightEnum.MANAGE_TAX_FILINGS,
    UserRightEnum.GET_TAX_EXPERT_BOOKINGS,
    UserRightEnum.MANAGE_TAX_EXPERT_BOOKINGS,
    UserRightEnum.GET_TAXATION_USERS,
    UserRightEnum.MANAGE_TAXATION_USERS,
    UserRightEnum.CREATE_TAXATION_AGENTS,
    UserRightEnum.MANAGE_TAXATION_AGENTS,
    UserRightEnum.VIEW_TAXATION_AGENTS,
    UserRightEnum.GET_LOAN_INQUIRIES,
    UserRightEnum.MANAGE_LOAN_INQUIRIES,
    UserRightEnum.GET_CONTACT_SUBMISSIONS,
    UserRightEnum.MANAGE_CONTACT_SUBMISSIONS,
  ],

  // Agent Roles
  [UserRoleEnum.EVENT_AGENT]: [
    UserRightEnum.CREATE_EVENT_USERS,
    UserRightEnum.MANAGE_EVENT_USERS,
    UserRightEnum.VIEW_EVENT_USERS,
  ],

  [UserRoleEnum.TRAVEL_AGENT]: [
    UserRightEnum.CREATE_TRAVEL_USERS,
    UserRightEnum.MANAGE_TRAVEL_USERS,
    UserRightEnum.VIEW_TRAVEL_USERS,
  ],

  [UserRoleEnum.CONSULT_AGENT]: [
    UserRightEnum.CREATE_CONSULT_USERS,
    UserRightEnum.MANAGE_CONSULT_USERS,
    UserRightEnum.VIEW_CONSULT_USERS,
  ],

  [UserRoleEnum.TAXATION_AGENT]: [
    UserRightEnum.CREATE_TAXATION_USERS,
    UserRightEnum.MANAGE_TAXATION_USERS,
    UserRightEnum.VIEW_TAXATION_USERS,
  ],

  [UserRoleEnum.ORGANISER]: [
    UserRightEnum.GET_EVENTS,
    UserRightEnum.MANAGE_EVENTS,
    UserRightEnum.GET_EVENT_BOOKINGS,
  ],
};

const roles = Object.keys(UserRoleEnum);
const roleRights = new Map<string, string[]>(Object.entries(allRoles));

export { roles, roleRights };
