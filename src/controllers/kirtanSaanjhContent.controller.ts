import express from "express";
import httpStatus from "http-status";

import { ApiError } from "../utils/apiError";
import { catchAsync } from "../utils/catchAsync";
import { filterObject } from "../utils/filterObject";
import { kirtanSaanjhContentService } from "../services";
import { sectionContentSchemas } from "../validations/kirtanSaanjhContent.validation";

const getKirtanSaanjhContentBySection = catchAsync(
  async (req: express.Request, res: express.Response) => {
    const doc = await kirtanSaanjhContentService.getContentBySection(
      String(req.params.sectionId)
    );
    res.status(httpStatus.OK).send(doc);
  }
);

const updateKirtanSaanjhContent = catchAsync(
  async (req: express.Request, res: express.Response) => {
    const sectionId = String(req.params.sectionId);
    const { data } = req.body;

    const schema = sectionContentSchemas[sectionId];
    if (schema) {
      const result = schema.safeParse(data);
      if (!result.success) {
        const errorMessage = result.error.issues
          .map((details) => details.message)
          .join(", ");
        throw new ApiError(httpStatus.BAD_REQUEST, errorMessage);
      }
    }

    const doc = await kirtanSaanjhContentService.upsertContent(sectionId, data);
    res.status(httpStatus.OK).send(doc);
  }
);

const getKirtanSaanjhContents = catchAsync(
  async (req: express.Request, res: express.Response) => {
    const filters = filterObject(req.query, []);
    const options = filterObject(req.query, ["sortBy", "limit", "page"]);

    const result = await kirtanSaanjhContentService.queryContents(
      filters,
      options
    );
    res.status(httpStatus.OK).send(result);
  }
);

const deleteKirtanSaanjhContentBySection = catchAsync(
  async (req: express.Request, res: express.Response) => {
    const doc = await kirtanSaanjhContentService.deleteContentBySection(
      String(req.params.sectionId)
    );
    res.status(httpStatus.OK).send(doc);
  }
);

export {
  getKirtanSaanjhContentBySection,
  updateKirtanSaanjhContent,
  getKirtanSaanjhContents,
  deleteKirtanSaanjhContentBySection,
};
