export const eventRoles = {
  OWNER: "EVENT_OWNER",
  MANAGER: "EVENT_MANAGER",
  CONTENT_EDITOR: "CONTENT_EDITOR",
  BOOKING_MANAGER: "BOOKING_MANAGER",
  GUEST_MANAGER: "GUEST_MANAGER",
  CHECKIN_STAFF: "CHECKIN_STAFF",
  VIEWER: "VIEWER",
} as const;

export type EventRoleKey = (typeof eventRoles)[keyof typeof eventRoles];

export const eventPermissions = {
  VIEW: "EVENT_VIEW",
  EDIT: "EVENT_EDIT",
  MANAGE_SCHEDULE: "EVENT_MANAGE_SCHEDULE",
  MANAGE_TICKETS: "EVENT_MANAGE_TICKETS",
  VIEW_BOOKINGS: "EVENT_VIEW_BOOKINGS",
  MANAGE_BOOKINGS: "EVENT_MANAGE_BOOKINGS",
  MANAGE_GUESTS: "EVENT_MANAGE_GUESTS",
  MANAGE_GALLERY: "EVENT_MANAGE_GALLERY",
  VIEW_ANALYTICS: "EVENT_VIEW_ANALYTICS",
  INVITE_USERS: "EVENT_INVITE_USERS",
  MANAGE_MEMBERS: "EVENT_MANAGE_MEMBERS",
  SUBMIT_REVIEW: "EVENT_SUBMIT_REVIEW",
  ARCHIVE: "EVENT_ARCHIVE",
  CHECK_IN_GUESTS: "EVENT_CHECK_IN_GUESTS",
} as const;

export type EventPermission =
  (typeof eventPermissions)[keyof typeof eventPermissions];

export const eventRolePermissions: Record<
  EventRoleKey,
  readonly EventPermission[]
> = {
  [eventRoles.OWNER]: Object.values(eventPermissions),
  [eventRoles.MANAGER]: Object.values(eventPermissions).filter(
    (permission) => permission !== eventPermissions.ARCHIVE
  ),
  [eventRoles.CONTENT_EDITOR]: [
    eventPermissions.VIEW,
    eventPermissions.EDIT,
    eventPermissions.MANAGE_GALLERY,
  ],
  [eventRoles.BOOKING_MANAGER]: [
    eventPermissions.VIEW,
    eventPermissions.VIEW_BOOKINGS,
    eventPermissions.MANAGE_BOOKINGS,
    eventPermissions.VIEW_ANALYTICS,
  ],
  [eventRoles.GUEST_MANAGER]: [
    eventPermissions.VIEW,
    eventPermissions.MANAGE_GUESTS,
    eventPermissions.CHECK_IN_GUESTS,
  ],
  [eventRoles.CHECKIN_STAFF]: [
    eventPermissions.VIEW,
    eventPermissions.CHECK_IN_GUESTS,
  ],
  [eventRoles.VIEWER]: [
    eventPermissions.VIEW,
    eventPermissions.VIEW_BOOKINGS,
    eventPermissions.VIEW_ANALYTICS,
  ],
};

export const legacyEventPermissionAliases: Record<string, string> = {
  "GET_KIRTAN_SAA NJH_VOLUNTEERS": "GET_KIRTAN_SAANJH_VOLUNTEERS",
  "MANAGE_KIRTAN_SAA NJH_VOLUNTEERS": "MANAGE_KIRTAN_SAANJH_VOLUNTEERS",
  "GET_KIRTAN_SAA NJH_PARTNERS": "GET_KIRTAN_SAANJH_PARTNERS",
  "MANAGE_KIRTAN_SAA NJH_PARTNERS": "MANAGE_KIRTAN_SAANJH_PARTNERS",
  "GET_KIRTAN_SAA NJH_DONATIONS": "GET_KIRTAN_SAANJH_DONATIONS",
  "MANAGE_KIRTAN_SAA NJH_DONATIONS": "MANAGE_KIRTAN_SAANJH_DONATIONS",
  "GET_KIRTAN_SAA NJH_COMMUNITY_UPDATES": "GET_KIRTAN_SAANJH_COMMUNITY_UPDATES",
  "MANAGE_KIRTAN_SAA NJH_COMMUNITY_UPDATES":
    "MANAGE_KIRTAN_SAANJH_COMMUNITY_UPDATES",
  "GET_KIRTAN_SAA NJH_CONTENT": "GET_KIRTAN_SAANJH_CONTENT",
  "MANAGE_KIRTAN_SAA NJH_CONTENT": "MANAGE_KIRTAN_SAANJH_CONTENT",
};

export function normalizeEventPermissions(permissions: string[]) {
  return [
    ...new Set(
      permissions.map(
        (permission) => legacyEventPermissionAliases[permission] ?? permission
      )
    ),
  ];
}

export function isEventRoleKey(value: string): value is EventRoleKey {
  return Object.values(eventRoles).includes(value as EventRoleKey);
}

export function eventRoleHasPermission(
  role: string,
  permission: EventPermission
) {
  return (
    isEventRoleKey(role) && eventRolePermissions[role].includes(permission)
  );
}
