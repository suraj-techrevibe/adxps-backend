import httpStatus from "http-status";
import { roleModel } from "../models";
import { ApiError } from "../utils/apiError";
import { IRole } from "../models/role.model";

const createRole = async (roleBody: IRole) => {
  if (await roleModel.findOne({ name: roleBody.name })) {
    throw new ApiError(httpStatus.BAD_REQUEST, "Role already exists");
  }
  return roleModel.create(roleBody);
};

const queryRoles = async (filter: any, options: any) => {
  filter.isDeleted = { $ne: true };
  const roles = await roleModel.paginate(filter, options);
  return roles;
};

const getRoleById = async (id: string) => {
  return roleModel.findById(id);
};

const getRoleByName = async (name: string) => {
  return roleModel.findOne({ name });
};

const updateRoleById = async (roleId: string, updateBody: Partial<IRole>) => {
  const role = await getRoleById(roleId);
  if (!role) throw new ApiError(httpStatus.NOT_FOUND, "Role not found");
  if (updateBody.name && (await roleModel.findOne({ name: updateBody.name, _id: { $ne: roleId } }))) {
    throw new ApiError(httpStatus.BAD_REQUEST, "Role name already exists");
  }
  Object.assign(role, updateBody);
  await role.save();
  return role;
};

const deleteRoleById = async (roleId: string) => {
  const role = await getRoleById(roleId);
  if (!role) throw new ApiError(httpStatus.NOT_FOUND, "Role not found");
  if (role.isStatic) throw new ApiError(httpStatus.BAD_REQUEST, "Cannot delete static system role");
  role.isDeleted = true;
  role.deletedAt = new Date();
  await role.save();
  return role;
};

export {
  createRole,
  queryRoles,
  getRoleById,
  getRoleByName,
  updateRoleById,
  deleteRoleById,
};
