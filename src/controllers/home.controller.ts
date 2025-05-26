import express from "express";
import httpStatus from "http-status";

import { catchAsync } from "../utils/catchAsync";

const getHome = catchAsync(
  async (_req: express.Request, res: express.Response) => {
    res.status(httpStatus.OK).send({
      message: "API is up and running",
    });
  }
);

export { getHome };
