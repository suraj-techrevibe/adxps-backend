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
  authenticate(UserRightEnum.VIEW_AGENTS),
  organizerRequestController.getRequests
);

// Admin — get single request by ID
router.get(
  "/:requestId",
  authenticate(UserRightEnum.VIEW_AGENTS),
  organizerRequestController.getRequest
);

// Admin — delete a request
router.delete(
  "/:requestId",
  authenticate(UserRightEnum.MANAGE_AGENTS),
  organizerRequestController.deleteRequest
);

// Admin — approve a request (sets user role to EVENT_AGENT)
router.patch(
  "/:requestId/approve",
  authenticate(UserRightEnum.MANAGE_AGENTS),
  organizerRequestController.approveRequest
);

// Admin — reject a request
router.patch(
  "/:requestId/reject",
  authenticate(UserRightEnum.MANAGE_AGENTS),
  organizerRequestController.rejectRequest
);

export default router;
