import express from "express";
import httpStatus from "http-status";

import { assetService } from "../services";
import { catchAsync } from "../utils/catchAsync";

const uploadSingleAsset = catchAsync(
  async (req: express.Request, res: express.Response) => {
    const asset = await assetService.uploadSingleAsset(req.file);
    res.status(httpStatus.CREATED).send(asset);
  }
);

export { uploadSingleAsset };
