import express from "express";
import httpStatus from "http-status";

import { taxationService } from "../services";
import { catchAsync } from "../utils/catchAsync";

const createTaxation = catchAsync(
  async (req: express.Request, res: express.Response) => {
    const taxation = await taxationService.createTaxation(req.body);
    res.status(httpStatus.CREATED).send(taxation);
  }
);

export { createTaxation };
