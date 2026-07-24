import express from "express";
import httpStatus from "http-status";

import { HydratedUser } from "../models";
import { ApiError } from "../utils/apiError";
import { catchAsync } from "../utils/catchAsync";
import { filterObject } from "../utils/filterObject";
import { kirtanSaanjhPartnerService } from "../services";
import { dispatchDomainEmail } from "../queues/queues";

const createKirtanSaanjhPartner = catchAsync(
  async (req: express.Request, res: express.Response) => {
    const info = await kirtanSaanjhPartnerService.createKirtanSaanjhPartner(
      req.body,
      (req.user as HydratedUser | null)?.id ?? null
    );
    await Promise.allSettled([
      dispatchDomainEmail("kirtan-saanjh-confirmation", {
        type: "partner-confirmation",
        data: info,
      }),
      dispatchDomainEmail("kirtan-saanjh-confirmation", {
        type: "partner-report",
        data: info,
      }),
    ]);
    res.status(httpStatus.CREATED).send(info);
  }
);

const getKirtanSaanjhPartners = catchAsync(
  async (req: express.Request, res: express.Response) => {
    const filters = filterObject(req.query, [
      "search",
      "partnerType",
      "workflow_status",
      "fiscalYear",
    ]);
    const options = filterObject(req.query, ["sortBy", "limit", "page"]);

    if (filters.search) {
      const searchRegex = new RegExp(filters.search, "i");
      filters.$or = [
        { firstName: searchRegex },
        { email: searchRegex },
        { organisationName: searchRegex },
        { partnerType: searchRegex },
      ];
      delete filters.search;
    }

    if (filters.partnerType) {
      filters.partnerType = { $regex: filters.partnerType, $options: "i" };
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

    const result =
      await kirtanSaanjhPartnerService.queryKirtanSaanjhPartners(
        filters,
        options
      );
    res.status(httpStatus.OK).send(result);
  }
);

const getKirtanSaanjhPartnerById = catchAsync(
  async (req: express.Request, res: express.Response) => {
    const doc =
      await kirtanSaanjhPartnerService.getKirtanSaanjhPartnerById(
        String(req.params.partnerId)
      );

    if (!doc) {
      throw new ApiError(httpStatus.NOT_FOUND, "No partner found");
    }

    res.status(httpStatus.OK).send(doc);
  }
);

const updateKirtanSaanjhPartnerWorkflowById = catchAsync(
  async (req: express.Request, res: express.Response) => {
    const doc =
      await kirtanSaanjhPartnerService.updateKirtanSaanjhPartnerWorkflowById(
        String(req.params.partnerId),
        req.body
      );

    res.status(httpStatus.OK).send(doc);
  }
);

const deleteKirtanSaanjhPartnerById = catchAsync(
  async (req: express.Request, res: express.Response) => {
    const doc =
      await kirtanSaanjhPartnerService.deleteKirtanSaanjhPartnerById(
        String(req.params.partnerId)
      );

    res.status(httpStatus.OK).send(doc);
  }
);

export {
  createKirtanSaanjhPartner,
  getKirtanSaanjhPartners,
  getKirtanSaanjhPartnerById,
  updateKirtanSaanjhPartnerWorkflowById,
  deleteKirtanSaanjhPartnerById,
};
