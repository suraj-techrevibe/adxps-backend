const allRoles = {
  SUPER_ADMIN: ["getUsers", "manageUsers"],
  ADMIN: [],
  USER: [],
};

export const roles = Object.keys(allRoles);

export const roleRights = new Map<string, string[]>(Object.entries(allRoles));
