import express from "express";
import httpStatus from "http-status";

import { userService } from "../services";
import { ApiError } from "../utils/apiError";
import { catchAsync } from "../utils/catchAsync";
import { filterObject } from "../utils/filterObject";

const getUsers = catchAsync(
  async (req: express.Request, res: express.Response) => {
    const filter = filterObject(req.query, ["role", "search"]);
    const options = filterObject(req.query, ["sortBy", "limit", "page"]);

    const result = await userService.queryUsers(filter, options);
    res.status(httpStatus.OK).send(result);
  }
);

const getMyProfile = catchAsync(
  (req: express.Request, res: express.Response) => {
    res.status(httpStatus.OK).send(req.user);
  }
);

const getUserById = catchAsync(
  async (req: express.Request, res: express.Response) => {
    const user = await userService.getUserById(req.params.userId as string);

    if (!user) {
      throw new ApiError(httpStatus.NOT_FOUND, "No user found");
    }

    res.status(httpStatus.OK).send(user);
  }
);

const updateUserRoleById = catchAsync(
  async (req: express.Request, res: express.Response) => {
    const user = await userService.updateUserById(req.params.userId as string, req.body);

    if (!user) {
      throw new ApiError(httpStatus.NOT_FOUND, "No user found");
    }

    res.status(httpStatus.OK).send(user);
  }
);

export { getUsers, getMyProfile, getUserById, updateUserRoleById };
