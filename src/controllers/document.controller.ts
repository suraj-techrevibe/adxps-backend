import express from "express";
import httpStatus from "http-status";

import { documentService } from "../services";
import { catchAsync } from "../utils/catchAsync";

const uploadSingleDocument = catchAsync(
  async (req: express.Request, res: express.Response) => {
    const file = await documentService.uploadSingleDocument(req.file);
    res.status(httpStatus.CREATED).send(file);
  }
);

export { uploadSingleDocument };
