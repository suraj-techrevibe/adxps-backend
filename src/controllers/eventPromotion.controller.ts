import express from "express";
import httpStatus from "http-status";

import { catchAsync } from "../utils/catchAsync";
import { filterObject } from "../utils/filterObject";
import { eventPromotionService, eventService } from "../services";
import { HydratedUser, eventModel } from "../models";

const listPromotions = catchAsync(
  async (req: express.Request, res: express.Response) => {
    const filters = filterObject(req.query, [
      "eventId",
      "status",
      "type",
      "code",
    ]);
    const options = filterObject(req.query, ["sortBy", "limit", "page"]);
    const user = req.user as HydratedUser;
    const eventAccessibleIds = (req as { eventAccessibleIds?: string[] })
      .eventAccessibleIds;
    if (eventAccessibleIds?.length) {
      filters.eventId = { $in: eventAccessibleIds };
    } else if (user?.role === "ORGANISER") {
      filters.eventId = {
        $in: await eventModel
          .find({
            $or: [
              { createdBy: user.id },
              { "managementUsers.userId": user.id },
            ],
          })
          .distinct("_id"),
      };
    }
    const result = await eventPromotionService.queryPromotions(
      filters,
      options
    );
    res.status(httpStatus.OK).send(result);
  }
);

const getPromotionAnalytics = catchAsync(
  async (req: express.Request, res: express.Response) => {
    const filter: Record<string, unknown> = {};
    if (req.query.eventId) filter.eventId = req.query.eventId;
    const eventAccessibleIds = (req as { eventAccessibleIds?: string[] })
      .eventAccessibleIds;
    if (eventAccessibleIds?.length) {
      filter.eventId = { $in: eventAccessibleIds };
    } else if ((req.user as HydratedUser)?.role === "ORGANISER") {
      filter.eventId = {
        $in: await eventModel
          .find({
            $or: [
              { createdBy: (req.user as HydratedUser).id },
              { "managementUsers.userId": (req.user as HydratedUser).id },
            ],
          })
          .distinct("_id"),
      };
    }
    const result = await eventPromotionService.getPromotionAnalytics(filter);
    res.status(httpStatus.OK).send(result);
  }
);

const createPromotion = catchAsync(
  async (req: express.Request, res: express.Response) => {
    const user = req.user as HydratedUser;
    const result = await eventPromotionService.createPromotion(
      req.params.eventId as string,
      req.body,
      { id: user.id, role: user.role }
    );
    res.status(httpStatus.CREATED).send(result);
  }
);

const getPromotion = catchAsync(
  async (req: express.Request, res: express.Response) => {
    const result = await eventPromotionService.getPromotionById(
      req.params.promotionId as string
    );
    if (!result || result.eventId?.toString() !== req.params.eventId) {
      res.status(httpStatus.NOT_FOUND).send({ message: "Promotion not found" });
      return;
    }
    res.status(httpStatus.OK).send(result);
  }
);

const updatePromotion = catchAsync(
  async (req: express.Request, res: express.Response) => {
    const current = await eventPromotionService.getPromotionById(
      req.params.promotionId as string
    );
    if (!current || current.eventId?.toString() !== req.params.eventId) {
      res.status(httpStatus.NOT_FOUND).send({ message: "Promotion not found" });
      return;
    }
    const result = await eventPromotionService.updatePromotion(
      req.params.promotionId as string,
      req.body
    );
    res.status(httpStatus.OK).send(result);
  }
);

const changePromotionStatus = catchAsync(
  async (req: express.Request, res: express.Response) => {
    const current = await eventPromotionService.getPromotionById(
      req.params.promotionId as string
    );
    if (!current || current.eventId?.toString() !== req.params.eventId) {
      res.status(httpStatus.NOT_FOUND).send({ message: "Promotion not found" });
      return;
    }
    const result = await eventPromotionService.changePromotionStatus(
      req.params.promotionId as string,
      req.body.status
    );
    res.status(httpStatus.OK).send(result);
  }
);

const validatePromotion = catchAsync(
  async (req: express.Request, res: express.Response) => {
    const event = await eventService.getEventBySlug(
      req.params.eventSlug as string
    );
    if (!event) {
      res.status(httpStatus.NOT_FOUND).send({ message: "Event not found" });
      return;
    }
    const result = await eventPromotionService.calculatePromotion(
      event.id.toString(),
      req.body.code,
      req.body.tickets,
      (req.user as HydratedUser | undefined)?.id
    );
    res.status(httpStatus.OK).send({
      promotionId: result.promotion.id,
      code: result.promotion.code,
      subtotal: result.subtotal,
      discountAmount: result.discountAmount,
      total: result.subtotal - result.discountAmount,
      currency: result.promotion.currency,
    });
  }
);

export {
  listPromotions,
  createPromotion,
  getPromotion,
  updatePromotion,
  changePromotionStatus,
  validatePromotion,
  getPromotionAnalytics,
};
