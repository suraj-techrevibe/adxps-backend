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
import { loanInquiryService } from "../services";
import { dispatchGoogleSheetUpdate } from "../queues/queues";

const createLoanInquiry = catchAsync(
  async (req: express.Request, res: express.Response) => {
    const loanInquiryInfo = await loanInquiryService.createLoanInquiry(
      req.body,
      (req.user as HydratedUser | null)?.id ?? null
    );
    await dispatchGoogleSheetUpdate({
      sheet: "loan-inquiry",
      data: req.body,
    });

    res.status(httpStatus.CREATED).send(loanInquiryInfo);
  }
);

const getLoanInquiries = catchAsync(
  async (req: express.Request, res: express.Response) => {
    const filters = filterObject(req.query, [
      "search",
      "name",
      "source",
      "loanType",
      "workflow_status",
      "fiscalYear",
    ]);
    const options = filterObject(req.query, ["sortBy", "limit", "page"]);

    const searchTerm = filters.search || filters.name;

    if (searchTerm) {
      const searchRegex = new RegExp(searchTerm, "i");
      filters.$or = [
        { name: searchRegex },
        { email: searchRegex },
        { phone: searchRegex },
        { loanType: searchRegex },
      ];
      delete filters.search;
      delete filters.name;
    }

    if (filters.source) {
      const sources = Array.isArray(filters.source)
        ? filters.source
        : [filters.source];
      filters.source = { $in: sources };
    }

    if (filters.loanType) {
      const loanTypes = Array.isArray(filters.loanType)
        ? filters.loanType
        : [filters.loanType];
      filters.loanType = { $in: loanTypes };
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

    const result = await loanInquiryService.queryLoanInquiries(
      filters,
      options
    );
    res.status(httpStatus.OK).send(result);
  }
);

const getLoanInquiryById = catchAsync(
  async (req: express.Request, res: express.Response) => {
    const loanInquiryDoc = await loanInquiryService.getLoanInquiryById(
      String(req.params.loanInquiryId)
    );

    if (!loanInquiryDoc) {
      throw new ApiError(httpStatus.NOT_FOUND, "No loan inquiry found");
    }

    if (!(await canAccessClientRecord(req, loanInquiryDoc.userId))) {
      throw new ApiError(httpStatus.NOT_FOUND, "No loan inquiry found");
    }

    res.status(httpStatus.OK).send(loanInquiryDoc);
  }
);

const updateLoanInquiryWorkflowById = catchAsync(
  async (req: express.Request, res: express.Response) => {
    const loanInquiryDoc =
      await loanInquiryService.updateLoanInquiryWorkflowById(
        String(req.params.loanInquiryId),
        req.body
      );

    res.status(httpStatus.OK).send(loanInquiryDoc);
  }
);

const deleteLoanInquiry = catchAsync(
  async (req: express.Request, res: express.Response) => {
    await loanInquiryService.deleteLoanInquiryById(String(req.params.loanInquiryId));
    res.status(httpStatus.NO_CONTENT).send();
  }
);

export {
  createLoanInquiry,
  getLoanInquiries,
  getLoanInquiryById,
  updateLoanInquiryWorkflowById,
  deleteLoanInquiry,
};
