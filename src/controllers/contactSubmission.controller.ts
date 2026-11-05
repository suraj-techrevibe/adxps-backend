import express from "express";
import httpStatus from "http-status";

import { HydratedUser } from "../models";
import { ApiError } from "../utils/apiError";
import { catchAsync } from "../utils/catchAsync";
import { filterObject } from "../utils/filterObject";
import {
  canAccessClientRecord,
  clientScopeFilter,
} from "../utils/clientScope";
import { contactSubmissionService } from "../services";

const createContactSubmission = catchAsync(
  async (req: express.Request, res: express.Response) => {
    const info = await contactSubmissionService.createContactSubmission(
      req.body,
      (req.user as HydratedUser | null)?.id ?? null
    );
    res.status(httpStatus.CREATED).send(info);
  }
);

const getContactSubmissions = catchAsync(
  async (req: express.Request, res: express.Response) => {
    const filters = filterObject(req.query, [
      "search",
      "module",
      "workflow_status",
      "fiscalYear",
    ]);
    const options = filterObject(req.query, ["sortBy", "limit", "page"]);

    if (filters.search) {
      const searchRegex = new RegExp(filters.search, "i");
      filters.$or = [
        { firstName: searchRegex },
        { lastName: searchRegex },
        { email: searchRegex },
        { phone: searchRegex },
        { purpose: searchRegex },
      ];
      delete filters.search;
    }

    if (filters.module) {
      const modules = Array.isArray(filters.module)
        ? filters.module
        : [filters.module];
      filters.module = { $in: modules };
    }

    if (filters.workflow_status) {
      const statuses = Array.isArray(filters.workflow_status)
        ? filters.workflow_status
        : [filters.workflow_status];
      filters["workflow.status"] = { $in: statuses };
      delete filters.workflow_status;
    }

    if (filters.fiscalYear) {
      const fiscalYearsList = Array.isArray(filters.fiscalYear)
        ? filters.fiscalYear
        : [filters.fiscalYear];

      const dateRanges = fiscalYearsList
        .map((fy: string) => {
          const [startYearStr, endYearStr] = fy.split("/");
          const startYear = parseInt(startYearStr, 10);
          const endYear = parseInt(endYearStr, 10);
          if (!isNaN(startYear) && !isNaN(endYear)) {
            return {
              $gte: new Date(`${startYear}-07-01T00:00:00.000Z`),
              $lte: new Date(`${endYear}-06-30T23:59:59.999Z`),
            };
          }
          return null;
        })
        .filter(Boolean);

      if (dateRanges.length === 1) {
        filters.createdAt = dateRanges[0];
      } else if (dateRanges.length > 1) {
        filters.$or = dateRanges.map((d) => ({ createdAt: d }));
      }
      delete filters.fiscalYear;
    }

    const clientScope = await clientScopeFilter(req);
    if (clientScope) {
      filters.userId = clientScope.userId;
    }

    const result = await contactSubmissionService.queryContactSubmissions(
      filters,
      options
    );
    res.status(httpStatus.OK).send(result);
  }
);

const getContactSubmissionById = catchAsync(
  async (req: express.Request, res: express.Response) => {
    const doc = await contactSubmissionService.getContactSubmissionById(
      String(req.params.contactSubmissionId)
    );

    if (!doc) {
      throw new ApiError(httpStatus.NOT_FOUND, "No contact submission found");
    }

    if (!(await canAccessClientRecord(req, doc.userId))) {
      throw new ApiError(httpStatus.NOT_FOUND, "No contact submission found");
    }

    res.status(httpStatus.OK).send(doc);
  }
);

const updateContactSubmissionWorkflowById = catchAsync(
  async (req: express.Request, res: express.Response) => {
    const doc =
      await contactSubmissionService.updateContactSubmissionWorkflowById(
        String(req.params.contactSubmissionId),
        req.body
      );

    res.status(httpStatus.OK).send(doc);
  }
);

const deleteContactSubmissionById = catchAsync(
  async (req: express.Request, res: express.Response) => {
    const doc = await contactSubmissionService.deleteContactSubmissionById(
      String(req.params.contactSubmissionId)
    );

    res.status(httpStatus.OK).send(doc);
  }
);

export {
  createContactSubmission,
  getContactSubmissions,
  getContactSubmissionById,
  updateContactSubmissionWorkflowById,
  deleteContactSubmissionById,
};
