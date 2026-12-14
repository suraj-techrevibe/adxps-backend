import express from "express";
import httpStatus from "http-status";

import { careerService } from "../services";
import { ApiError } from "../utils/apiError";
import { catchAsync } from "../utils/catchAsync";
import { filterObject } from "../utils/filterObject";
import { CareerStatusEnum } from "../lib/enums";

const createCareer = catchAsync(
  async (req: express.Request, res: express.Response) => {
    const careerDoc = await careerService.createCareer(req.body);
    res.status(httpStatus.CREATED).send(careerDoc);
  }
);

const getCareers = catchAsync(
  async (req: express.Request, res: express.Response) => {
    const filters = filterObject(req.query, ["department", "status", "fiscalYear"]);
    const options = filterObject(req.query, ["sortBy", "limit", "page"]);

    const andQueries: Record<string, unknown>[] = [];

    if (filters.department) {
      const department: string[] = Array.isArray(filters.department)
        ? filters.department
        : filters.department.split(",");

      andQueries.push({ department: { $in: department } });
    }

    if (filters.status) {
      const status = Array.isArray(filters.status)
        ? filters.status
        : filters.status.split(",");

      andQueries.push({ status: { $in: status } });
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
        andQueries.push({ createdAt: dateRanges[0] });
      } else if (dateRanges.length > 1) {
        andQueries.push({
          $or: dateRanges.map((d) => ({ createdAt: d })),
        });
      }
    }

    const filterQueries =
      andQueries.length > 1 ? { $and: andQueries } : andQueries[0];

    const result = await careerService.queryCareers(filterQueries, options);
    res.status(httpStatus.OK).send(result);
  }
);

const getCareerById = catchAsync(
  async (req: express.Request, res: express.Response) => {
    const careerDoc = await careerService.getCareerById(req.params.careerId as string);

    if (!careerDoc) {
      throw new ApiError(httpStatus.NOT_FOUND, "No career found");
    }

    res.status(httpStatus.OK).send(careerDoc);
  }
);

const updateCareerById = catchAsync(
  async (req: express.Request, res: express.Response) => {
    const careerDoc = await careerService.updateCareerById(
      req.params.careerId as string,
      req.body
    );
    res.status(httpStatus.OK).send(careerDoc);
  }
);

const changeCareerStatusById = catchAsync(
  async (req: express.Request, res: express.Response) => {
    const careerDoc = await careerService.changeCareerStatusById(
      req.params.careerId as string,
      req.body
    );

    if (!careerDoc) {
      throw new ApiError(httpStatus.NOT_FOUND, "No career found");
    }

    res.status(httpStatus.OK).send(careerDoc);
  }
);

const getPublicCareers = catchAsync(
  async (req: express.Request, res: express.Response) => {
    const filters = filterObject(req.query, ["department"]);
    const options = filterObject(req.query, ["sortBy", "limit", "page"]);

    const andQueries: Record<string, unknown>[] = [{ status: CareerStatusEnum.PUBLISHED }];

    if (filters.department) {
      const department: string[] = Array.isArray(filters.department)
        ? filters.department
        : filters.department.split(",");

      andQueries.push({ department: { $in: department } });
    }

    const filterQueries =
      andQueries.length > 1 ? { $and: andQueries } : andQueries[0];

    const result = await careerService.queryCareers(filterQueries, options);
    res.status(httpStatus.OK).send(result);
  }
);

const getPublicCareerBySlug = catchAsync(
  async (req: express.Request, res: express.Response) => {
    const careerDoc = await careerService.getCareerBySlug(
      req.params.careerSlug as string
    );

    if (!careerDoc) {
      throw new ApiError(
        httpStatus.NOT_FOUND,
        "No career found with the provided slug"
      );
    }

    if (careerDoc.status !== CareerStatusEnum.PUBLISHED) {
      throw new ApiError(httpStatus.FORBIDDEN, "Career is not published");
    }

    res.status(httpStatus.OK).send(careerDoc);
  }
);

const deleteCareer = catchAsync(
  async (req: express.Request, res: express.Response) => {
    await careerService.deleteCareerById(req.params.careerId as string);
    res.status(httpStatus.NO_CONTENT).send();
  }
);

export {
  createCareer,
  getCareers,
  getCareerById,
  updateCareerById,
  changeCareerStatusById,
  getPublicCareers,
  getPublicCareerBySlug,
  deleteCareer,
};
