import mongoose from "mongoose";
import { config } from "../constants/config";
import { roleModel, ModuleEnum } from "../models";
import { UserRoleEnum, UserRightEnum } from "../lib/enums";

const allRoles: Record<string, string[]> = {
  [UserRoleEnum.USER]: [],
  [UserRoleEnum.ADMIN]: [
    UserRightEnum.VIEW_AUDIT_ACTIVITIES,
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
  [UserRoleEnum.EVENT_ADMIN]: [
    UserRightEnum.GET_USERS,
    UserRightEnum.MANAGE_USERS,
    UserRightEnum.CREATE_AGENTS,
    UserRightEnum.MANAGE_AGENTS,
    UserRightEnum.VIEW_AGENTS,
    UserRightEnum.DELETE_AGENTS,
    UserRightEnum.VIEW_HIERARCHY_ANALYTICS,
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
    UserRightEnum.GET_TAX_FILINGS,
    UserRightEnum.MANAGE_TAX_FILINGS,
    UserRightEnum.GET_TAX_EXPERT_BOOKINGS,
    UserRightEnum.MANAGE_TAX_EXPERT_BOOKINGS,
    UserRightEnum.GET_TAXATION_USERS,
    UserRightEnum.MANAGE_TAXATION_USERS,
  ],
};

const inferModules = (permissions: string[]): ModuleEnum[] => {
  const modules = new Set<ModuleEnum>();
  permissions.forEach(p => {
    if (p.includes("TRAVEL")) modules.add(ModuleEnum.TRAVEL);
    if (p.includes("EVENT")) modules.add(ModuleEnum.EVENTS);
    if (p.includes("CONSULT")) modules.add(ModuleEnum.CONSULT);
    if (p.includes("TAX")) modules.add(ModuleEnum.TAXATION);
  });
  return Array.from(modules);
};

const seedRoles = async () => {
  try {
    await mongoose.connect(config.mongoose.url);
    console.log("Connected to MongoDB");

    for (const [roleName, permissions] of Object.entries(allRoles)) {
      const roleData = {
        name: roleName,
        permissions: permissions as UserRightEnum[],
        modules: inferModules(permissions),
        isStatic: true,
        description: `System defined ${roleName} role`,
      };

      await roleModel.findOneAndUpdate(
        { name: roleName },
        roleData,
        { upsert: true, new: true }
      );
      console.log(`Seeded/Updated role: ${roleName}`);
    }

    console.log("Seeding completed successfully");
    process.exit(0);
  } catch (error) {
    console.error("Seeding failed:", error);
    process.exit(1);
  }
};

seedRoles();
