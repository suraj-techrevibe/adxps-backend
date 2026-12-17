import express from "express";
import httpStatus from "http-status";

import { eventValidation } from "../../validations";
import { catchAsync } from "../../utils/catchAsync";
import { filterObject } from "../../utils/filterObject";
import { eventService } from "../../services";

const addEventGalleryImage = catchAsync(
  async (req: express.Request, res: express.Response) => {
    const imageDoc = await eventService.addEventGalleryImage(req.body);
    res.status(httpStatus.CREATED).send(imageDoc);
  }
);

const getEventGalleryImages = catchAsync(
  async (req: express.Request, res: express.Response) => {
    const filters = filterObject(req.query, ["isActive"]);
    const options = filterObject(req.query, ["sortBy", "limit", "page"]);
    if (!options.sortBy) {
      options.sortBy = "rank:asc";
    }
    const galleryFilter: Record<string, unknown> = {};
    if (typeof filters.isActive === "boolean") {
      galleryFilter.isActive = filters.isActive;
    }
    const result = await eventService.queryEventGalleryImages(
      galleryFilter,
      options
    );
    res.status(httpStatus.OK).send(result);
  }
);

const getPublicEventGalleryImages = catchAsync(
  async (_req: express.Request, res: express.Response) => {
    const images = await eventService.getPublicEventGalleryImages();
    res.status(httpStatus.OK).send(images);
  }
);

const updateEventGalleryImageById = catchAsync(
  async (req: express.Request, res: express.Response) => {
    const imageDoc = await eventService.updateEventGalleryImageById(
      req.params.imageId as string,
      req.body
    );
    res.status(httpStatus.OK).send(imageDoc);
  }
);

const reorderEventGalleryImageById = catchAsync(
  async (req: express.Request, res: express.Response) => {
    const imageDoc = await eventService.reorderEventGalleryImageById(
      req.params.imageId as string,
      req.body.rank
    );
    res.status(httpStatus.OK).send(imageDoc);
  }
);

const reorderEventGalleryImages = catchAsync(
  async (req: express.Request, res: express.Response) => {
    const images = await eventService.reorderEventGalleryImages(req.body.ids);
    res.status(httpStatus.OK).send(images);
  }
);

const deleteEventGalleryImageById = catchAsync(
  async (req: express.Request, res: express.Response) => {
    await eventService.deleteEventGalleryImageById(
      req.params.imageId as string
    );
    res.status(httpStatus.NO_CONTENT).send();
  }
);


export {
  addEventGalleryImage,
  getEventGalleryImages,
  getPublicEventGalleryImages,
  updateEventGalleryImageById,
  reorderEventGalleryImageById,
  reorderEventGalleryImages,
  deleteEventGalleryImageById,
};
