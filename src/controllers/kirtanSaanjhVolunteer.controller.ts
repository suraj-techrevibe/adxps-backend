import express from "express";
import httpStatus from "http-status";

import { HydratedUser } from "../models";
import { ApiError } from "../utils/apiError";
import { catchAsync } from "../utils/catchAsync";
import { filterObject } from "../utils/filterObject";
import { kirtanSaanjhVolunteerService } from "../services";
import { dispatchDomainEmail } from "../queues/queues";

const createKirtanSaanjhVolunteer = catchAsync(
  async (req: express.Request, res: express.Response) => {
    const info = await kirtanSaanjhVolunteerService.createKirtanSaanjhVolunteer(
      req.body,
      (req.user as HydratedUser | null)?.id ?? null
    );
    await Promise.allSettled([
      dispatchDomainEmail("kirtan-saanjh-confirmation", {
        type: "volunteer-confirmation",
        data: info,
      }),
      dispatchDomainEmail("kirtan-saanjh-confirmation", {
        type: "volunteer-report",
        data: info,
      }),
    ]);
    res.status(httpStatus.CREATED).send(info);
  }
);

const getKirtanSaanjhVolunteers = catchAsync(
  async (req: express.Request, res: express.Response) => {
    const filters = filterObject(req.query, [
      "search",
      "helpArea",
      "workflow_status",
      "fiscalYear",
    ]);
    const options = filterObject(req.query, ["sortBy", "limit", "page"]);

    if (filters.search) {
      const searchRegex = new RegExp(filters.search, "i");
      filters.$or = [
        { firstName: searchRegex },
        { email: searchRegex },
        { contactNumber: searchRegex },
        { helpArea: searchRegex },
      ];
      delete filters.search;
    }

    if (filters.helpArea) {
      filters.helpArea = { $regex: filters.helpArea, $options: "i" };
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
      await kirtanSaanjhVolunteerService.queryKirtanSaanjhVolunteers(
        filters,
        options
      );
    res.status(httpStatus.OK).send(result);
  }
);

const getKirtanSaanjhVolunteerById = catchAsync(
  async (req: express.Request, res: express.Response) => {
    const doc =
      await kirtanSaanjhVolunteerService.getKirtanSaanjhVolunteerById(
        String(req.params.volunteerId)
      );

    if (!doc) {
      throw new ApiError(httpStatus.NOT_FOUND, "No volunteer found");
    }

    res.status(httpStatus.OK).send(doc);
  }
);

const updateKirtanSaanjhVolunteerWorkflowById = catchAsync(
  async (req: express.Request, res: express.Response) => {
    const doc =
      await kirtanSaanjhVolunteerService.updateKirtanSaanjhVolunteerWorkflowById(
        String(req.params.volunteerId),
        req.body
      );

    res.status(httpStatus.OK).send(doc);
  }
);

const deleteKirtanSaanjhVolunteerById = catchAsync(
  async (req: express.Request, res: express.Response) => {
    const doc =
      await kirtanSaanjhVolunteerService.deleteKirtanSaanjhVolunteerById(
        String(req.params.volunteerId)
      );

    res.status(httpStatus.OK).send(doc);
  }
);

export {
  createKirtanSaanjhVolunteer,
  getKirtanSaanjhVolunteers,
  getKirtanSaanjhVolunteerById,
  updateKirtanSaanjhVolunteerWorkflowById,
  deleteKirtanSaanjhVolunteerById,
};
