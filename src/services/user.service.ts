import httpStatus from "http-status";

import { userModel } from "../models";
import { ApiError } from "../utils/apiError";
import { authValidation } from "../validations";
import { UpdateUserPayload } from "../lib/types";

async function createUser(payload: authValidation.SignupUserRequest["body"]) {
  if (await userModel.isEmailTaken(payload.email)) {
    throw new ApiError(httpStatus.BAD_REQUEST, "Email already taken");
  }
  return await userModel.create(payload);
}

async function getUserByEmail(email: string) {
  return await userModel.findOne({ email });
}

async function getUserById(id: string) {
  return await userModel.findById(id);
}

async function updateUserById(id: string, payload: UpdateUserPayload) {
  return await userModel.findByIdAndUpdate(id, payload, {
    new: true,
  });
}

async function queryUsers(
  filter: Record<string, any> = {},
  options: Record<string, any> = {}
) {
  const users = await userModel.paginate(filter, options);
  return users;
}

export { createUser, getUserByEmail, getUserById, updateUserById, queryUsers };
