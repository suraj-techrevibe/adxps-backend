import express from "express";

import { authenticate, validate } from "../../middlewares";
import { UserRightEnum } from "../../lib/enums";
import { faqController } from "../../controllers";
import { faqValidation } from "../../validations";

const router = express.Router();

router.get(
  "/public/:scope",
  validate(faqValidation.getPublicFaqs),
  faqController.publicList
);
router.get("/public", faqController.publicList);
router.get(
  "/",
  authenticate(UserRightEnum.GET_SITE_CONTENT),
  validate(faqValidation.listFaqs),
  faqController.list
);
router.get(
  "/:faqId",
  authenticate(UserRightEnum.GET_SITE_CONTENT),
  validate(faqValidation.getFaq),
  faqController.get
);
router.patch(
  "/:scope/:legacyId",
  authenticate(UserRightEnum.MANAGE_SITE_CONTENT),
  validate(faqValidation.upsertFaq),
  faqController.upsert
);
router.delete(
  "/:faqId",
  authenticate(UserRightEnum.MANAGE_SITE_CONTENT),
  validate(faqValidation.getFaq),
  faqController.remove
);

export default router;
