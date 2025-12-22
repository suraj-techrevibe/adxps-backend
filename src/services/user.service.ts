import httpStatus from "http-status";

import { userModel } from "../models";
import { ApiError } from "../utils/apiError";
import { authValidation, userValidation } from "../validations";
import { UpdateUserPayload } from "../lib/types";

async function createUser(payload: authValidation.SignupUserRequest["body"]) {
  if (await userModel.isEmailTaken(payload.email)) {
    throw new ApiError(httpStatus.BAD_REQUEST, "Email already taken");
  }

  if (await userModel.isPhoneTaken(payload.phone)) {
    throw new ApiError(httpStatus.BAD_REQUEST, "Phone already taken");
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
  const user = await getUserById(id);
  if (!user) {
    throw new ApiError(httpStatus.NOT_FOUND, "User not found");
  }

  Object.assign(user, payload);
  await user.save();
  return user;
}

async function queryUsers(
  filter: Record<string, any> = {},
  options: Record<string, any> = {}
) {
  const users = await userModel.paginate(filter, options);
  return users;
}

export { createUser, getUserByEmail, getUserById, updateUserById, queryUsers };
