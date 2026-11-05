import { UserRightEnum, UserRoleEnum } from "../lib/enums";

/**
 * Seed input for the `roles` collection (see scripts/seed-roles.ts).
 *
 * The database is the single source of truth for permissions at runtime —
 * `auth.middleware` reads only `roles.permissions`, never this map.
 *
 * Role naming conventions (role `name` is a natural key stored on `users.role`):
 * - Treat `name` as an immutable machine slug; display text belongs in `label`.
 * - Custom roles may use any slug, but agent behaviour keys off the `_AGENT`
 *   suffix (agent directory, `agentStatus`/`moduleId` on invite, own-activity
 *   views) and module inference reads the `EVENT` / `TRAVEL` / `CONSULT` /
 *   `TAXATION` prefix.
 */

/**
 * Platform-wide baseline every agent role receives. Agents are brokers across
 * the whole ADXPS platform, not workers of a single module: they can invite
 * clients, read what those clients can touch in any module, and track their
 * own work. `GET_USERS` is deliberately absent — agents list users only
 * through VIEW_OWN_CLIENTS, which the controller scopes to their own clients.
 */
const agentDefaultRights: UserRightEnum[] = [
  UserRightEnum.INVITE_CLIENTS,
  UserRightEnum.VIEW_OWN_CLIENTS,
  UserRightEnum.VIEW_OWN_AGENT_ACTIVITIES,
  UserRightEnum.VIEW_OWN_AGENT_SESSIONS,
  UserRightEnum.GET_EVENT_BOOKINGS,
  UserRightEnum.GET_TRAVEL_FLIGHT_BOOKINGS,
  UserRightEnum.GET_TRAVEL_PACKAGE_BOOKINGS,
  UserRightEnum.GET_CONSULT_APPOINTMENT_BOOKINGS,
  UserRightEnum.GET_CONSULT_INSTRUCTOR_BOOKINGS,
  UserRightEnum.GET_TAX_FILINGS,
  UserRightEnum.GET_TAX_EXPERT_BOOKINGS,
  UserRightEnum.GET_LOAN_INQUIRIES,
  UserRightEnum.GET_CONTACT_SUBMISSIONS,
  UserRightEnum.GET_CURRENCIES,
];

const allRoles: Record<UserRoleEnum, string[]> = {
  [UserRoleEnum.USER]: [],

  [UserRoleEnum.ADMIN]: [
    UserRightEnum.VIEW_AUDIT_ACTIVITIES,
    UserRightEnum.CREATE_AGENTS,
    UserRightEnum.MANAGE_AGENTS,
    UserRightEnum.VIEW_AGENTS,
    UserRightEnum.DELETE_AGENTS,
    UserRightEnum.VIEW_AGENT_ACTIVITIES,
    UserRightEnum.VIEW_AGENT_SESSIONS,
    UserRightEnum.CREATE_EVENT_AGENTS,
    UserRightEnum.MANAGE_EVENT_AGENTS,
    UserRightEnum.VIEW_EVENT_AGENTS,
    UserRightEnum.CREATE_TRAVEL_AGENTS,
    UserRightEnum.MANAGE_TRAVEL_AGENTS,
    UserRightEnum.VIEW_TRAVEL_AGENTS,
    UserRightEnum.CREATE_CONSULT_AGENTS,
    UserRightEnum.MANAGE_CONSULT_AGENTS,
    UserRightEnum.VIEW_CONSULT_AGENTS,
    UserRightEnum.CREATE_TAXATION_AGENTS,
    UserRightEnum.MANAGE_TAXATION_AGENTS,
    UserRightEnum.VIEW_TAXATION_AGENTS,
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

    UserRightEnum.GET_KIRTAN_SAANJH_VOLUNTEERS,
    UserRightEnum.MANAGE_KIRTAN_SAANJH_VOLUNTEERS,
    UserRightEnum.GET_KIRTAN_SAANJH_PARTNERS,
    UserRightEnum.MANAGE_KIRTAN_SAANJH_PARTNERS,
    UserRightEnum.GET_KIRTAN_SAANJH_DONATIONS,
    UserRightEnum.MANAGE_KIRTAN_SAANJH_DONATIONS,
    UserRightEnum.GET_KIRTAN_SAANJH_COMMUNITY_UPDATES,
    UserRightEnum.MANAGE_KIRTAN_SAANJH_COMMUNITY_UPDATES,

    UserRightEnum.GET_SITE_CONTENT,
    UserRightEnum.MANAGE_SITE_CONTENT,
  ],

  [UserRoleEnum.SUPER_ADMIN]: [
    UserRightEnum.VIEW_AUDIT_ACTIVITIES,
    UserRightEnum.CREATE_AGENTS,
    UserRightEnum.MANAGE_AGENTS,
    UserRightEnum.VIEW_AGENTS,
    UserRightEnum.DELETE_AGENTS,
    UserRightEnum.VIEW_HIERARCHY_ANALYTICS,
    UserRightEnum.VIEW_AGENT_ACTIVITIES,
    UserRightEnum.VIEW_AGENT_SESSIONS,
    UserRightEnum.CREATE_EVENT_AGENTS,
    UserRightEnum.MANAGE_EVENT_AGENTS,
    UserRightEnum.VIEW_EVENT_AGENTS,
    UserRightEnum.CREATE_TRAVEL_AGENTS,
    UserRightEnum.MANAGE_TRAVEL_AGENTS,
    UserRightEnum.VIEW_TRAVEL_AGENTS,
    UserRightEnum.CREATE_CONSULT_AGENTS,
    UserRightEnum.MANAGE_CONSULT_AGENTS,
    UserRightEnum.VIEW_CONSULT_AGENTS,
    UserRightEnum.CREATE_TAXATION_AGENTS,
    UserRightEnum.MANAGE_TAXATION_AGENTS,
    UserRightEnum.VIEW_TAXATION_AGENTS,
    UserRightEnum.GET_USERS,
    UserRightEnum.MANAGE_USERS,
    UserRightEnum.CREATE_AGENTS,
    UserRightEnum.MANAGE_AGENTS,
    UserRightEnum.VIEW_AGENTS,
    UserRightEnum.DELETE_AGENTS,
    UserRightEnum.VIEW_HIERARCHY_ANALYTICS,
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

    UserRightEnum.GET_LOAN_INQUIRIES,
    UserRightEnum.MANAGE_LOAN_INQUIRIES,
    UserRightEnum.GET_CONTACT_SUBMISSIONS,
    UserRightEnum.MANAGE_CONTACT_SUBMISSIONS,

    UserRightEnum.GET_KIRTAN_SAANJH_VOLUNTEERS,
    UserRightEnum.MANAGE_KIRTAN_SAANJH_VOLUNTEERS,
    UserRightEnum.GET_KIRTAN_SAANJH_PARTNERS,
    UserRightEnum.MANAGE_KIRTAN_SAANJH_PARTNERS,
    UserRightEnum.GET_KIRTAN_SAANJH_DONATIONS,
    UserRightEnum.MANAGE_KIRTAN_SAANJH_DONATIONS,
    UserRightEnum.GET_KIRTAN_SAANJH_COMMUNITY_UPDATES,
    UserRightEnum.MANAGE_KIRTAN_SAANJH_COMMUNITY_UPDATES,

    UserRightEnum.GET_SITE_CONTENT,
    UserRightEnum.MANAGE_SITE_CONTENT,
  ],

  // Module Admin Roles
  [UserRoleEnum.EVENT_ADMIN]: [
    UserRightEnum.GET_USERS,
    UserRightEnum.MANAGE_USERS,
    UserRightEnum.CREATE_AGENTS,
    UserRightEnum.MANAGE_AGENTS,
    UserRightEnum.VIEW_AGENTS,
    UserRightEnum.DELETE_AGENTS,
    UserRightEnum.VIEW_HIERARCHY_ANALYTICS,
    UserRightEnum.CREATE_EVENT_AGENTS,
    UserRightEnum.MANAGE_EVENT_AGENTS,
    UserRightEnum.VIEW_EVENT_AGENTS,
    UserRightEnum.VIEW_AGENT_ACTIVITIES,
    UserRightEnum.VIEW_AGENT_SESSIONS,
    UserRightEnum.GET_EVENTS,
    UserRightEnum.MANAGE_EVENTS,
    UserRightEnum.GET_EVENT_BOOKINGS,
    UserRightEnum.MANAGE_EVENT_BOOKINGS,
    UserRightEnum.GET_EVENT_USERS,
    UserRightEnum.MANAGE_EVENT_USERS,
    UserRightEnum.GET_EVENT_ANALYTICS,
  ],

  [UserRoleEnum.TRAVEL_ADMIN]: [
    UserRightEnum.GET_USERS,
    UserRightEnum.MANAGE_USERS,
    UserRightEnum.CREATE_TRAVEL_AGENTS,
    UserRightEnum.MANAGE_TRAVEL_AGENTS,
    UserRightEnum.VIEW_TRAVEL_AGENTS,
    UserRightEnum.VIEW_AGENT_ACTIVITIES,
    UserRightEnum.VIEW_AGENT_SESSIONS,
    UserRightEnum.GET_TRAVEL_FLIGHT_BOOKINGS,
    UserRightEnum.MANAGE_TRAVEL_FLIGHT_BOOKINGS,
    UserRightEnum.GET_TRAVEL_FLIGHT_DEALS,
    UserRightEnum.MANAGE_TRAVEL_FLIGHT_DEALS,
    UserRightEnum.GET_TRAVEL_PACKAGE_BOOKINGS,
    UserRightEnum.MANAGE_TRAVEL_PACKAGE_BOOKINGS,
    UserRightEnum.GET_TRAVEL_USERS,
    UserRightEnum.MANAGE_TRAVEL_USERS,
  ],

  [UserRoleEnum.CONSULT_ADMIN]: [
    UserRightEnum.GET_USERS,
    UserRightEnum.MANAGE_USERS,
    UserRightEnum.CREATE_CONSULT_AGENTS,
    UserRightEnum.MANAGE_CONSULT_AGENTS,
    UserRightEnum.VIEW_CONSULT_AGENTS,
    UserRightEnum.VIEW_AGENT_ACTIVITIES,
    UserRightEnum.VIEW_AGENT_SESSIONS,
    UserRightEnum.GET_CONSULT_APPOINTMENT_BOOKINGS,
    UserRightEnum.MANAGE_CONSULT_APPOINTMENT_BOOKINGS,
    UserRightEnum.GET_CONSULT_INSTRUCTOR_BOOKINGS,
    UserRightEnum.MANAGE_CONSULT_INSTRUCTOR_BOOKINGS,
    UserRightEnum.GET_CONSULT_USERS,
    UserRightEnum.MANAGE_CONSULT_USERS,
  ],

  [UserRoleEnum.TAXATION_ADMIN]: [
    UserRightEnum.GET_USERS,
    UserRightEnum.MANAGE_USERS,
    UserRightEnum.CREATE_TAXATION_AGENTS,
    UserRightEnum.MANAGE_TAXATION_AGENTS,
    UserRightEnum.VIEW_TAXATION_AGENTS,
    UserRightEnum.VIEW_AGENT_ACTIVITIES,
    UserRightEnum.VIEW_AGENT_SESSIONS,
    UserRightEnum.GET_TAX_FILINGS,
    UserRightEnum.MANAGE_TAX_FILINGS,
    UserRightEnum.GET_TAX_EXPERT_BOOKINGS,
    UserRightEnum.MANAGE_TAX_EXPERT_BOOKINGS,
    UserRightEnum.GET_TAXATION_USERS,
    UserRightEnum.MANAGE_TAXATION_USERS,
    UserRightEnum.GET_LOAN_INQUIRIES,
    UserRightEnum.MANAGE_LOAN_INQUIRIES,
    UserRightEnum.GET_CONTACT_SUBMISSIONS,
    UserRightEnum.MANAGE_CONTACT_SUBMISSIONS,
  ],

  // Module Agent Roles
  // Agent roles are read-only scoped views: they keep the GET_* rights that
  // back their client booking pages, and nothing else. Controllers limit every
  // GET to rows whose `userId` is one of the agent's clients (clientScope).
  [UserRoleEnum.EVENT_AGENT]: [...agentDefaultRights],

  [UserRoleEnum.TRAVEL_AGENT]: [...agentDefaultRights],

  [UserRoleEnum.CONSULT_AGENT]: [...agentDefaultRights],

  [UserRoleEnum.TAXATION_AGENT]: [...agentDefaultRights],

  [UserRoleEnum.ORGANISER]: [
    UserRightEnum.GET_EVENTS,
    UserRightEnum.MANAGE_EVENTS,
    UserRightEnum.GET_EVENT_BOOKINGS,
  ],
};

const roles = Object.keys(UserRoleEnum);
const roleRights = new Map<string, string[]>(Object.entries(allRoles));

export { roles, roleRights };
