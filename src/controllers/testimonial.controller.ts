import express from "express";
import httpStatus from "http-status";

import { ApiError } from "../utils/apiError";
import { testimonialService } from "../services";
import { catchAsync } from "../utils/catchAsync";
import { filterObject } from "../utils/filterObject";
import { TestimonialStatusEnum } from "../lib/enums";

const getTestimonials = catchAsync(
  async (req: express.Request, res: express.Response) => {
    const filter = filterObject(req.query, ["status", "siteScopes", "fiscalYear"]);
    const options = filterObject(req.query, ["sortBy", "limit", "page"]);

    if (filter.fiscalYear) {
      const fiscalYearsList = Array.isArray(filter.fiscalYear)
        ? filter.fiscalYear
        : [filter.fiscalYear];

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
        filter.createdAt = dateRanges[0];
      } else if (dateRanges.length > 1) {
        filter.$or = dateRanges.map((d) => ({ createdAt: d }));
      }
      delete filter.fiscalYear;
    }

    const result = await testimonialService.queryTestimonials(filter, options);
    res.status(httpStatus.OK).send(result);
  }
);

const getTestimonial = catchAsync(
  async (req: express.Request, res: express.Response) => {
    const testimonialDoc = await testimonialService.getTestimonialById(
      req.params.testimonialId as string
    );

    if (!testimonialDoc) {
      throw new ApiError(httpStatus.NOT_FOUND, "No testimonial found");
    }

    res.status(httpStatus.OK).send(testimonialDoc);
  }
);

const getPublicTestimonials = catchAsync(
  async (req: express.Request, res: express.Response) => {
    const filter = filterObject(req.query, ["siteScopes"]);
    const options = filterObject(req.query, ["sortBy", "limit", "page"]);

    const result = await testimonialService.queryTestimonials(
      {
        ...filter,
        status: TestimonialStatusEnum.PUBLISHED,
      },
      options
    );
    res.status(httpStatus.OK).send(result);
  }
);

const getPublicTestimonial = catchAsync(
  async (req: express.Request, res: express.Response) => {
    const testimonialDoc = await testimonialService.getTestimonialById(
      req.params.testimonialId as string
    );

    if (!testimonialDoc) {
      throw new ApiError(httpStatus.NOT_FOUND, "No testimonial found");
    }

    if (testimonialDoc.status !== TestimonialStatusEnum.PUBLISHED) {
      throw new ApiError(httpStatus.FORBIDDEN, "Testimonial is not published");
    }

    res.status(httpStatus.OK).send(testimonialDoc);
  }
);

const createTestimonial = catchAsync(
  async (req: express.Request, res: express.Response) => {
    const testimonialDoc = await testimonialService.createTestimonial(req.body);
    res.status(httpStatus.CREATED).send(testimonialDoc);
  }
);

const updateTestimonial = catchAsync(
  async (req: express.Request, res: express.Response) => {
    const testimonialDoc = await testimonialService.updateTestimonialById(
      req.params.testimonialId as string,
      req.body
    );

    if (!testimonialDoc) {
      throw new ApiError(httpStatus.NOT_FOUND, "No testimonial found");
    }

    res.status(httpStatus.OK).send(testimonialDoc);
  }
);

const changeTestimonialStatus = catchAsync(
  async (req: express.Request, res: express.Response) => {
    const testimonialDoc = await testimonialService.changeTestimonialStatusById(
      req.params.testimonialId as string,
      req.body
    );

    if (!testimonialDoc) {
      throw new ApiError(httpStatus.NOT_FOUND, "No testimonial found");
    }

    res.status(httpStatus.OK).send(testimonialDoc);
  }
);

const deleteTestimonial = catchAsync(
  async (req: express.Request, res: express.Response) => {
    await testimonialService.deleteTestimonialById(req.params.testimonialId as string);
    res.status(httpStatus.NO_CONTENT).send();
  }
);

export {
  getTestimonials,
  getTestimonial,
  getPublicTestimonials,
  getPublicTestimonial,
  createTestimonial,
  updateTestimonial,
  changeTestimonialStatus,
  deleteTestimonial,
};
