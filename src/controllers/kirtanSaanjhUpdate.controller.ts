import express from "express";
import httpStatus from "http-status";
import { ApiError } from "../utils/apiError";
import { catchAsync } from "../utils/catchAsync";
import { filterObject } from "../utils/filterObject";
import { kirtanSaanjhUpdateService } from "../services";
import { KirtanSaanjhUpdateStatusEnum } from "../lib/enums";

const getPublicUpdates = catchAsync(
  async (req: express.Request, res: express.Response) => {
    const options = filterObject(req.query, ["limit", "page"]);
    const result = await kirtanSaanjhUpdateService.queryUpdates(
      { status: KirtanSaanjhUpdateStatusEnum
        .PUBLISHED },
      { ...options, sortBy: "order:asc" }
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

const createKirtanSaanjhUpdate = catchAsync(
  async (req: express.Request, res: express.Response) => {
    const info = await kirtanSaanjhUpdateService.createUpdate(req.body);
    res.status(httpStatus.CREATED).send(info);
  }
);

const getKirtanSaanjhUpdates = catchAsync(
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

const getKirtanSaanjhUpdateById = catchAsync(
  async (req: express.Request, res: express.Response) => {
    const doc = await kirtanSaanjhUpdateService.getUpdateById(
      String(req.params.updateId)
    );

    if (!doc) {
      throw new ApiError(httpStatus.NOT_FOUND, "No update found");
    }

    res.status(httpStatus.OK).send(doc);
  }
);

const updateKirtanSaanjhUpdate = catchAsync(
  async (req: express.Request, res: express.Response) => {
    const doc = await kirtanSaanjhUpdateService.updateUpdateById(
      String(req.params.updateId),
      req.body
    );

    res.status(httpStatus.OK).send(doc);
  }
);

const deleteKirtanSaanjhUpdateById = catchAsync(
  async (req: express.Request, res: express.Response) => {
    const doc = await kirtanSaanjhUpdateService.deleteUpdateById(
      String(req.params.updateId)
    );

    res.status(httpStatus.OK).send(doc);
  }
);

export {
  createKirtanSaanjhUpdate,
  getKirtanSaanjhUpdates,
  getKirtanSaanjhUpdateById,
  updateKirtanSaanjhUpdate,
  deleteKirtanSaanjhUpdateById,
};
