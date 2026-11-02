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

const uploadMultipleAssets = catchAsync(
  async (req: express.Request, res: express.Response) => {
    const files = req.files as Express.Multer.File[] | undefined;
    const assets = await assetService.uploadMultipleAssets(files);
    res.status(httpStatus.CREATED).send(assets);
  }
);

const deleteAsset = catchAsync(
  async (req: express.Request, res: express.Response) => {
    const { url } = req.body;
    const result = await assetService.deleteAsset(url);
    res.status(httpStatus.OK).send(result);
  }
);

export { uploadSingleAsset, uploadMultipleAssets, deleteAsset };
