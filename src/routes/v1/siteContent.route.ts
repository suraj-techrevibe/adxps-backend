import express from "express";

import {
  authenticate,
  validate,
} from "../../middlewares";
import { UserRightEnum } from "../../lib/enums";
import { siteContentController } from "../../controllers";
import { siteContentValidation } from "../../validations";

const router = express.Router();

router
  .route("/public/:scope/:type")
  .get(
    validate(siteContentValidation.getPublicContent),
    siteContentController.getPublicContent
  );

router
  .route("/")
  .get(
    authenticate(UserRightEnum.GET_SITE_CONTENT),
    validate(siteContentValidation.listSiteContents),
    siteContentController.list
  );

router
  .route("/:scope/:type")
  .get(
    authenticate(UserRightEnum.GET_SITE_CONTENT),
    validate(siteContentValidation.getSiteContentByScopeType),
    siteContentController.get
  )
  .patch(
    authenticate(UserRightEnum.MANAGE_SITE_CONTENT),
    validate(siteContentValidation.upsertSiteContent),
    siteContentController.upsert
  )
  .delete(
    authenticate(UserRightEnum.MANAGE_SITE_CONTENT),
    validate(siteContentValidation.getSiteContentByScopeType),
    siteContentController.remove
  );

export default router;
