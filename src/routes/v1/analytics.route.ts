import express from "express";

import {
  authenticate,
} from "../../middlewares";
import { UserRightEnum } from "../../lib/enums";
import { analyticsController } from "../../controllers";

const router = express.Router();

// Dashboard analytics - accessible to all authenticated admin users
router
  .route("/dashboard")
  .get(
    // authenticate(UserRightEnum.GET_DASHBOARD_ANALYTICS),
    analyticsController.getDashboardAnalytics
  );

// Event analytics
router
  .route("/events/analytics")
  .get(
    // authenticate(UserRightEnum.GET_EVENT_ANALYTICS),
    analyticsController.getEventAnalytics
  );

// Travel analytics
router
  .route("/travel/analytics")
  .get(
    // authenticate(UserRightEnum.GET_TRAVEL_ANALYTICS),
    analyticsController.getTravelAnalytics
  );

// Consult analytics
router
  .route("/consult/analytics")
  .get(
    // authenticate(UserRightEnum.GET_CONSULT_ANALYTICS),
    analyticsController.getConsultAnalytics
  );

// Taxation analytics
router
  .route("/taxation/analytics")
  .get(
    // authenticate(UserRightEnum.GET_TAXATION_ANALYTICS),
    analyticsController.getTaxationAnalytics
  );

export default router;
