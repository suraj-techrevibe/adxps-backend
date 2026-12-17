import crypto from "node:crypto";

import { config } from "../constants/config";
import { SiteContentTypeEnum } from "../lib/enums";
import { faqModel, siteContentModel } from "../models";
import { logger } from "../utils/logger";

type KnowledgeDocument = {
  id: string;
  title: string;
  content: string;
  scope: string;
  sourceType: "SITE_CONTENT" | "FAQ";
  url: string;
  published: boolean;
};

function configured() {
  return Boolean(
    config.ai.ollama.baseUrl &&
    config.ai.ollama.embeddingModel &&
    config.ai.qdrant.url &&
    config.ai.qdrant.collection
  );
}

function qdrantUrl(path: string) {
  return `${config.ai.qdrant.url!.replace(/\/$/, "")}${path}`;
}

function pointId(sourceType: string, id: string, index: number) {
  const digest = crypto
    .createHash("md5")
    .update(`${sourceType}:${id}:${index}`)
    .digest("hex");
  return `${digest.slice(0, 8)}-${digest.slice(8, 12)}-${digest.slice(12, 16)}-${digest.slice(16, 20)}-${digest.slice(20)}`;
}

function plainText(value: string) {
  return value
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/\s+/g, " ")
    .trim();
}

function publicUrl(scope: string, slug: string) {
  const domains: Record<string, string | undefined> = {
    CORE: config.clientDomains.core,
    TRAVEL: config.clientDomains.travel,
    CONSULT: config.clientDomains.consult,
    EVENT: config.clientDomains.event,
    TAXATION: config.clientDomains.tax,
    KIRTAN_SAANJH: config.clientDomains.kirtan,
  };
  return `${domains[scope] ?? ""}/${slug.replace(/^\//, "")}`;
}

function chunks(value: string, maxLength = 1800) {
  const text = plainText(value);
  const result: string[] = [];
  for (let start = 0; start < text.length; start += maxLength) {
    result.push(text.slice(start, start + maxLength));
  }
  return result.length ? result : [text];
}

function networkError(label: string, url: string, error: unknown) {
  const cause = (error as { cause?: { code?: string; message?: string } })
    ?.cause;
  const detail =
    cause?.code ?? cause?.message ?? (error as Error)?.message ?? String(error);
  return new Error(`${label} request failed at ${url}: ${detail}`, {
    cause: error,
  });
}

async function embed(input: string) {
  const url = `${config.ai.ollama.baseUrl!.replace(/\/$/, "")}/api/embed`;
  let response: Response;
  try {
    response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ model: config.ai.ollama.embeddingModel, input }),
      signal: AbortSignal.timeout(config.ai.ollama.timeoutMs),
    });
  } catch (error) {
    throw networkError("Ollama embedding", url, error);
  }
  if (!response.ok)
    throw new Error(`Embedding request failed: ${response.status}`);
  const data = (await response.json()) as { embeddings?: number[][] };
  const vector = data.embeddings?.[0];
  if (!vector?.length)
    throw new Error("Embedding response did not contain a vector");
  return vector;
}

async function qdrantRequest(path: string, init: RequestInit) {
  const url = qdrantUrl(path);
  let response: Response;
  try {
    response = await fetch(url, {
      ...init,
      headers: {
        "Content-Type": "application/json",
        ...(config.ai.qdrant.apiKey
          ? { "api-key": config.ai.qdrant.apiKey }
          : {}),
        ...(init.headers ?? {}),
      },
      signal: AbortSignal.timeout(config.ai.qdrant.timeoutMs),
    });
  } catch (error) {
    throw networkError("Qdrant", url, error);
  }
  if (!response.ok)
    throw new Error(`Qdrant request failed: ${response.status}`);
  return response;
}

async function ensureCollection(vectorSize: number) {
  const url = qdrantUrl(
    `/collections/${encodeURIComponent(config.ai.qdrant.collection!)}`
  );
  let response: Response;
  try {
    response = await fetch(url, {
      headers: config.ai.qdrant.apiKey
        ? { "api-key": config.ai.qdrant.apiKey }
        : undefined,
      signal: AbortSignal.timeout(config.ai.qdrant.timeoutMs),
    });
  } catch (error) {
    throw networkError("Qdrant collection check", url, error);
  }
  if (response.ok) return;
  if (response.status !== 404)
    throw new Error(`Qdrant collection check failed: ${response.status}`);
  await qdrantRequest(
    `/collections/${encodeURIComponent(config.ai.qdrant.collection!)}`,
    {
      method: "PUT",
      body: JSON.stringify({
        vectors: { size: vectorSize, distance: "Cosine" },
      }),
    }
  );
}

async function removeSource(
  sourceType: KnowledgeDocument["sourceType"],
  id: string
) {
  if (!configured()) return;
  const url = qdrantUrl(
    `/collections/${encodeURIComponent(config.ai.qdrant.collection!)}/points/delete?wait=true`
  );
  let response: Response;
  try {
    response = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(config.ai.qdrant.apiKey
          ? { "api-key": config.ai.qdrant.apiKey }
          : {}),
      },
      body: JSON.stringify({
        filter: {
          must: [
            { key: "sourceType", match: { value: sourceType } },
            { key: "sourceId", match: { value: id } },
          ],
        },
      }),
      signal: AbortSignal.timeout(config.ai.qdrant.timeoutMs),
    });
  } catch (error) {
    throw networkError("Qdrant source removal", url, error);
  }
  if (!response.ok && response.status !== 404) {
    throw new Error(`Qdrant source removal failed: ${response.status}`);
  }
}

async function sync(document: KnowledgeDocument) {
  if (!configured()) return;
  if (!document.published) {
    await removeSource(document.sourceType, document.id);
    return;
  }

  const documentChunks = chunks(document.content);
  const points = [];
  for (const [index, content] of documentChunks.entries()) {
    const vector = await embed(content);
    if (index === 0) await ensureCollection(vector.length);
    points.push({
      id: pointId(document.sourceType, document.id, index),
      vector,
      payload: {
        title: document.title,
        content,
        url: document.url,
        visibility: "public",
        published: true,
        sourceType: document.sourceType,
        sourceId: document.id,
        scope: document.scope,
        chunkIndex: index,
      },
    });
  }

  await removeSource(document.sourceType, document.id);

  await qdrantRequest(
    `/collections/${encodeURIComponent(config.ai.qdrant.collection!)}/points?wait=true`,
    {
      method: "PUT",
      body: JSON.stringify({ points }),
    }
  );
}

async function safelySync(document: KnowledgeDocument) {
  try {
    await sync(document);
  } catch (error) {
    logger.error(
      `AI knowledge sync failed for ${document.sourceType}/${document.id}: ${String(error)}`
    );
  }
}

interface SiteContentDocInput {
  _id?: unknown;
  id?: string;
  title: string;
  body: string;
  scope: string;
  type?: string;
  slug?: string;
  isPublished?: boolean;
  isDeleted?: boolean;
}

interface FaqDocInput {
  _id?: unknown;
  id?: string;
  question: string;
  answer: string;
  scope: string;
  isPublished?: boolean;
  isDeleted?: boolean;
}

function siteContentDocument(doc: SiteContentDocInput): KnowledgeDocument {
  return {
    id: String(doc._id ?? doc.id),
    title: doc.title,
    content: doc.body,
    scope: doc.scope,
    sourceType: "SITE_CONTENT",
    url: publicUrl(doc.scope, doc.slug ?? ""),
    published: doc.isPublished === true && doc.isDeleted !== true,
  };
}

function faqDocument(doc: FaqDocInput): KnowledgeDocument {
  return {
    id: String(doc._id ?? doc.id),
    title: `FAQ: ${doc.question}`,
    content: `Question: ${doc.question}\nAnswer: ${doc.answer}`,
    scope: doc.scope,
    sourceType: "FAQ",
    url: `${publicUrl(doc.scope, "")}#faqs`,
    published: doc.isPublished === true && doc.isDeleted !== true,
  };
}

async function syncSiteContent(doc: SiteContentDocInput) {
  if (doc.type === SiteContentTypeEnum.CHATBOT_ICON) return;
  await safelySync(siteContentDocument(doc));
}

async function removeSiteContent(doc: SiteContentDocInput) {
  if (doc.type === SiteContentTypeEnum.CHATBOT_ICON) return;
  await safelySync({ ...siteContentDocument(doc), published: false });
}

async function syncFaq(doc: FaqDocInput) {
  await safelySync(faqDocument(doc));
}

async function removeFaq(doc: FaqDocInput) {
  await safelySync({ ...faqDocument(doc), published: false });
}

async function reindexPublishedKnowledge() {
  const [siteContents, faqs] = await Promise.all([
    siteContentModel
      .find({
        type: { $ne: SiteContentTypeEnum.CHATBOT_ICON },
        isPublished: true,
        isDeleted: { $ne: true },
      })
      .lean(),
    faqModel.find({ isPublished: true, isDeleted: { $ne: true } }).lean(),
  ]);
  const failures: string[] = [];
  for (const document of siteContents) {
    try {
      await sync(siteContentDocument(document));
    } catch (error) {
      const message = `SITE_CONTENT/${document._id}: ${String(error)}`;
      failures.push(message);
      logger.error(`AI knowledge reindex failed: ${message}`);
    }
  }
  for (const faq of faqs) {
    try {
      await sync(faqDocument(faq));
    } catch (error) {
      const message = `FAQ/${faq._id}: ${String(error)}`;
      failures.push(message);
      logger.error(`AI knowledge reindex failed: ${message}`);
    }
  }
  if (failures.length) {
    throw new Error(
      `AI knowledge reindex failed for ${failures.length} documents. First failure: ${failures[0]}`
    );
  }
  return { siteContents: siteContents.length, faqs: faqs.length };
}

export {
  syncSiteContent,
  removeSiteContent,
  syncFaq,
  removeFaq,
  reindexPublishedKnowledge,
};
