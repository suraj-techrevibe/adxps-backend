import { Router } from "express";
import { authenticate } from "../../middlewares";
import { UserRightEnum } from "../../lib/enums/userRight.enum";
import * as organizerRequestController from "../../controllers/organizerRequest.controller";

const router = Router();

// Public — anyone can submit an application
router.post("/", organizerRequestController.submitRequest);

// Admin — list all requests
router.get(
  "/",
  authenticate(UserRightEnum.GET_EVENTS),
  organizerRequestController.getRequests
);

// Admin — get single request by ID
router.get(
  "/:requestId",
  authenticate(UserRightEnum.GET_EVENTS),
  organizerRequestController.getRequest
);

// Admin — delete a request
router.delete(
  "/:requestId",
  authenticate(UserRightEnum.MANAGE_EVENTS),
  organizerRequestController.deleteRequest
);

// Admin — approve a request
router.patch(
  "/:requestId/approve",
  authenticate(UserRightEnum.MANAGE_EVENTS),
  organizerRequestController.approveRequest
);

// Admin — reject a request
router.patch(
  "/:requestId/reject",
  authenticate(UserRightEnum.MANAGE_EVENTS),
  organizerRequestController.rejectRequest
);

export default router;
