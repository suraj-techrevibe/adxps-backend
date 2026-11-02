import express from "express";
import { ZodSchema } from "zod";
import httpStatus from "http-status";

import { ApiError } from "../utils/apiError";

function validate(schema: ZodSchema) {
  return (
    req: express.Request,
    _res: express.Response,
    next: express.NextFunction
  ) => {
    const { data, error, success } = schema.safeParse(req);

    if (!success) {
      const errorMessage = error.issues
        .map((details) => details.message)
        .join(", ");
      return next(new ApiError(httpStatus.BAD_REQUEST, errorMessage));
    }

    if ("body" in data) {
      req["body"] = data.body;
    }

    if ("params" in data) {
      req["params"] = data.params;
    }

    if ("query" in data) {
      Object.defineProperty(req, "query", {
        value: data.query,
        writable: false,
        configurable: true,
        enumerable: true,
      });
    }

    return next();
  };
}

export { validate };
