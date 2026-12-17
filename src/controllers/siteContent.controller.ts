import express from "express";
import httpStatus from "http-status";
import sanitizeHtml from "sanitize-html";

import { catchAsync } from "../utils/catchAsync";
import { filterObject } from "../utils/filterObject";
import { aiKnowledgeService, siteContentService } from "../services";
import { ContentScopeEnum, SiteContentTypeEnum } from "../lib/enums";

const sanitizedPolicyOptions: sanitizeHtml.IOptions = {
  allowedTags: [
    "h1",
    "h2",
    "h3",
    "h4",
    "h5",
    "h6",
    "p",
    "ul",
    "ol",
    "li",
    "a",
    "strong",
    "em",
    "u",
    "blockquote",
    "hr",
    "code",
    "table",
    "thead",
    "tbody",
    "tr",
    "th",
    "td",
    "img",
    "br",
    "div",
  ],
  allowedAttributes: {
    a: ["href", "target", "rel", "title"],
    img: ["src", "alt", "title", "width", "height"],
    "*": ["class"],
  },
  disallowedTagsMode: "escape",
};

function sanitizeBody(body: string): string {
  return sanitizeHtml(body ?? "", sanitizedPolicyOptions);
}

const getPublicContent = catchAsync(
  async (req: express.Request, res: express.Response) => {
    const { scope, type } = req.params as {
      scope: string;
      type: string;
    };

    const doc = await siteContentService.getPublishedByScopeAndType(
      scope as ContentScopeEnum,
      type as SiteContentTypeEnum
    );

    const sanitized = {
      ...doc.toObject(),
      body: sanitizeBody(doc.body),
    };

    res.status(httpStatus.OK).send(sanitized);
  }
);

const list = catchAsync(async (req: express.Request, res: express.Response) => {
  const filters = filterObject(req.query, ["scope", "type", "isPublished"]);
  const options = filterObject(req.query, ["sortBy", "limit", "page"]);

  const result = await siteContentService.queryContents(filters, options);
  res.status(httpStatus.OK).send(result);
});

const get = catchAsync(async (req: express.Request, res: express.Response) => {
  const { scope, type } = req.params as { scope: string; type: string };
  const doc = await siteContentService.getByScopeAndType(
    scope as ContentScopeEnum,
    type as SiteContentTypeEnum
  );
  res.status(httpStatus.OK).send(doc);
});

const upsert = catchAsync(
  async (req: express.Request, res: express.Response) => {
    const { scope, type } = req.params as { scope: string; type: string };
    const doc = await siteContentService.upsertContent(
      scope as ContentScopeEnum,
      type as SiteContentTypeEnum,
      {
        ...req.body,
      }
    );
    await aiKnowledgeService.syncSiteContent(doc);
    res.status(httpStatus.OK).send(doc);
  }
);

const remove = catchAsync(
  async (req: express.Request, res: express.Response) => {
    const { scope, type } = req.params as { scope: string; type: string };
    const doc = await siteContentService.softDeleteByScopeAndType(
      scope as ContentScopeEnum,
      type as SiteContentTypeEnum
    );
    await aiKnowledgeService.removeSiteContent(doc);
    res.status(httpStatus.OK).send(doc);
  }
);

export { getPublicContent, list, get, upsert, remove };
