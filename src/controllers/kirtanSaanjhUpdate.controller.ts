import express from "express";
import httpStatus from "http-status";
import { catchAsync } from "../utils/catchAsync";
import { filterObject } from "../utils/filterObject";
import { kirtanSaanjhUpdateService } from "../services";
import { KirtanSaanjhUpdateStatusEnum } from "../models/kirtanSaanjhUpdate.model";

const getPublicUpdates = catchAsync(
  async (_req: express.Request, res: express.Response) => {
    const result = await kirtanSaanjhUpdateService.queryUpdates(
      { status: KirtanSaanjhUpdateStatusEnum.PUBLISHED },
      { sortBy: "order:asc" }
    );
    res.status(httpStatus.OK).send(result);
  }
);

const getUpdates = catchAsync(
  async (req: express.Request, res: express.Response) => {
    const filters = filterObject(req.query, ["status"]);
    const options = filterObject(req.query, ["sortBy", "limit", "page"]);
    const result = await kirtanSaanjhUpdateService.queryUpdates(
      filters,
      options
    );
    res.status(httpStatus.OK).send(result);
  }
);

const getUpdateById = catchAsync(
  async (req: express.Request, res: express.Response) => {
    const update = await kirtanSaanjhUpdateService.getUpdateById(
      String(req.params.updateId)
    );
    if (!update) {
      return res
        .status(httpStatus.NOT_FOUND)
        .send({ message: "Update not found" });
    }
    res.status(httpStatus.OK).send(update);
  }
);

const createUpdate = catchAsync(
  async (req: express.Request, res: express.Response) => {
    const update = await kirtanSaanjhUpdateService.createUpdate(req.body);
    res.status(httpStatus.CREATED).send(update);
  }
);

const updateUpdate = catchAsync(
  async (req: express.Request, res: express.Response) => {
    const update = await kirtanSaanjhUpdateService.updateUpdateById(
      String(req.params.updateId),
      req.body
    );
    res.status(httpStatus.OK).send(update);
  }
);

const deleteUpdate = catchAsync(
  async (req: express.Request, res: express.Response) => {
    await kirtanSaanjhUpdateService.deleteUpdateById(
      String(req.params.updateId)
    );
    res.status(httpStatus.NO_CONTENT).send();
  }
);

export {
  getPublicUpdates,
  getUpdates,
  getUpdateById,
  createUpdate,
  updateUpdate,
  deleteUpdate,
};
