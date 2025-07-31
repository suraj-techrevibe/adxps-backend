import express from "express";
import httpStatus from "http-status";

import { userService } from "../services";
import { catchAsync } from "../utils/catchAsync";
import { filterObject } from "../utils/filterObject";

const getUsers = catchAsync(
  async (req: express.Request, res: express.Response) => {
    const filter = filterObject(req.query, ["role"]);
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

export { getUsers, getMyProfile };
