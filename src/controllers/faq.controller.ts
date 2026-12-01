import express from "express";
import httpStatus from "http-status";

import { catchAsync } from "../utils/catchAsync";
import { filterObject } from "../utils/filterObject";
import { faqService } from "../services";
import { ContentScopeEnum } from "../lib/enums";
import { aiKnowledgeService } from "../services";

const list = catchAsync(async (req: express.Request, res: express.Response) => {
  const filters = filterObject(req.query, ["scope", "isPublished", "keywords"]);
  const options = filterObject(req.query, ["sortBy", "limit", "page"]);
  if (filters.keywords) {
    filters.$or = [
      { question: { $regex: filters.keywords, $options: "i" } },
      { answer: { $regex: filters.keywords, $options: "i" } },
    ];
    delete filters.keywords;
  }
  res.status(httpStatus.OK).send(await faqService.queryFaqs(filters, options));
});

const publicList = catchAsync(
  async (req: express.Request, res: express.Response) => {
    const scope = req.params.scope as ContentScopeEnum | undefined;
    res.status(httpStatus.OK).send(await faqService.getPublishedFaqs(scope));
  }
);

const get = catchAsync(async (req: express.Request, res: express.Response) => {
  res
    .status(httpStatus.OK)
    .send(await faqService.getFaqById(req.params.faqId as string));
});

const upsert = catchAsync(
  async (req: express.Request, res: express.Response) => {
    const faq = await faqService.upsertFaq(
      req.params.scope as ContentScopeEnum,
      req.params.legacyId as string,
      req.body
    );
    await aiKnowledgeService.syncFaq(faq);
    res.status(httpStatus.OK).send(faq);
  }
);

const remove = catchAsync(
  async (req: express.Request, res: express.Response) => {
    const faq = await faqService.deleteFaq(req.params.faqId as string);
    await aiKnowledgeService.removeFaq(faq);
    res.status(httpStatus.NO_CONTENT).send();
  }
);

export { list, publicList, get, upsert, remove };
