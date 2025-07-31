import express from "express";
import mongoose from "mongoose";
import httpStatus, { HttpStatus } from "http-status";

import { logger } from "../utils/logger";
import { config } from "../constants/config";
import { ApiError } from "../utils/apiError";

function errorConverter(
  err: any,
  _req: express.Request,
  _res: express.Response,
  next: express.NextFunction
) {
  let error = err;

  if (!(error instanceof ApiError)) {
    console.log(typeof error);
    const statusCode =
      error.statusCode ||
      (error instanceof mongoose.Error
        ? httpStatus.BAD_REQUEST
        : httpStatus.INTERNAL_SERVER_ERROR);
    const message =
      error.message || httpStatus[statusCode as keyof typeof httpStatus];
    error = new ApiError(statusCode, message, err.stack);
  }

  next(error);
}

function errorHandler(
  err: ApiError,
  _req: express.Request,
  res: express.Response,
  _next: express.NextFunction
) {
  let { message, statusCode } = err;

  // if (config.env === "production" && !err.isOperational) {
  //   statusCode = httpStatus.INTERNAL_SERVER_ERROR;
  //   message = httpStatus[httpStatus.INTERNAL_SERVER_ERROR];
  // }

  res.locals.errorMessage = err.message;

  const response = {
    message,
    ...(config.env === "development" && { stack: err.stack }),
  };

  if (config.env === "development") {
    logger.error(err);
  }

  res.status(statusCode).send(response);
}

export { errorConverter, errorHandler };
