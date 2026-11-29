import { config } from "../constants/config";

type ChatRole = "system" | "user" | "assistant";

export type ChatMessage = { role: ChatRole; content: string };

type ChatInput = {
  message: string;
  app?: string;
  page?: string;
  history?: ChatMessage[];
};

type PublicSource = { title: string; content: string; url?: string };

async function embed(input: string) {
  if (!config.ai.ollama.baseUrl || !config.ai.ollama.embeddingModel) return null;
  const response = await fetch(`${config.ai.ollama.baseUrl.replace(/\/$/, "")}/api/embed`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ model: config.ai.ollama.embeddingModel, input }),
    signal: AbortSignal.timeout(config.ai.ollama.timeoutMs),
  });
  if (!response.ok) return null;
  const data = (await response.json()) as { embeddings?: number[][] };
  return data.embeddings?.[0] ?? null;
}

async function retrievePublicContext(message: string): Promise<PublicSource[]> {
  if (!config.ai.qdrant.url) return [];
  const vector = await embed(message);
  if (!vector) return [];

  const response = await fetch(`${config.ai.qdrant.url.replace(/\/$/, "")}/collections/${encodeURIComponent(config.ai.qdrant.collection)}/points/search`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(config.ai.qdrant.apiKey ? { "api-key": config.ai.qdrant.apiKey } : {}),
    },
    body: JSON.stringify({
      vector,
      limit: config.ai.maxRetrievedDocuments,
      with_payload: true,
      score_threshold: config.ai.minRelevanceScore,
      filter: { must: [
        { key: "visibility", match: { value: "public" } },
        { key: "published", match: { value: true } },
      ] },
    }),
    signal: AbortSignal.timeout(config.ai.qdrant.timeoutMs),
  });
  if (!response.ok) return [];

  const data = (await response.json()) as { result?: { payload?: Record<string, unknown> }[] };
  return (data.result ?? []).map((item) => ({
    title: String(item.payload?.title ?? "Public ADXPS information"),
    content: String(item.payload?.content ?? ""),
    url: typeof item.payload?.url === "string" ? item.payload.url : undefined,
  })).filter((item) => item.content);
}

async function generateGroq(messages: ChatMessage[]) {
  if (!config.ai.groq.apiKey || !config.ai.groq.model) return null;
  const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${config.ai.groq.apiKey}` },
    body: JSON.stringify({ model: config.ai.groq.model, messages, temperature: config.ai.temperature, max_tokens: config.ai.maxTokens }),
    signal: AbortSignal.timeout(config.ai.groq.timeoutMs),
  });
  if (!response.ok) return null;
  const data = (await response.json()) as { choices?: { message?: { content?: string } }[] };
  return data.choices?.[0]?.message?.content ?? null;
}

async function generateOllama(messages: ChatMessage[]) {
  if (!config.ai.ollama.baseUrl || !config.ai.ollama.chatModel) return null;
  const response = await fetch(`${config.ai.ollama.baseUrl.replace(/\/$/, "")}/api/chat`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ model: config.ai.ollama.chatModel, messages, stream: false, options: { temperature: config.ai.temperature } }),
    signal: AbortSignal.timeout(config.ai.ollama.timeoutMs),
  });
  if (!response.ok) return null;
  const data = (await response.json()) as { message?: { content?: string } };
  return data.message?.content ?? null;
}

function fallback(message: string) {
  const value = message.toLowerCase();
  if (/(privacy|personal data)/.test(value)) return { answer: "The current Privacy Policy explains how the relevant ADXPS module handles personal information.", links: [{ label: "Read Privacy Policy", href: "/privacy-policy" }] };
  if (/(term|condition|refund|cancel)/.test(value)) return { answer: "Terms of Service contain the applicable service, booking, payment, cancellation, and user responsibilities.", links: [{ label: "Read Terms of Service", href: "/terms-of-service" }] };
  if (/(event|ticket|venue|reservation)/.test(value)) return { answer: "Published events can include schedules, venues, ticket options, reservations, and checkout instructions.", links: [{ label: "View public events", href: "/events" }] };
  if (/(travel|flight|package|visa|insurance|destination|trip)/.test(value)) return { answer: "ADXPS Travel provides published travel packages, flight services, visa assistance, insurance information, and travel enquiries. Availability and pricing must be confirmed from the current listing.", links: [{ label: "Browse packages", href: "/packages" }, { label: "Book a flight", href: "/book-flight" }] };
  return { answer: "I can help with public information about ADXPS, including services, FAQs, policies, travel, events, and contact options. I do not have access to private or admin data.", links: [{ label: "Browse FAQs", href: "/#faqs" }, { label: "Contact us", href: "/contact" }] };
}

export async function chat(input: ChatInput) {
  let sources: PublicSource[] = [];
  try { sources = await retrievePublicContext(input.message); } catch { sources = []; }

  const sourceText = sources.length
    ? sources.map((source, index) => `[Source ${index + 1}] ${source.title}\n${source.content}${source.url ? `\nURL: ${source.url}` : ""}`).join("\n\n")
    : "No verified public source was retrieved.";
  const messages: ChatMessage[] = [
    { role: "system", content: `You are the ADXPS public assistant for the ${input.app ?? "public"} module. Answer only using the verified public context below. Never reveal private, admin, unpublished, payment, password, token, or internal information. Do not invent prices, availability, dates, legal conclusions, tax outcomes, or booking status. If the context does not answer the question, say so and suggest contacting ADXPS. Keep answers concise.\n\nVERIFIED PUBLIC CONTEXT:\n${sourceText}` },
    ...(input.history ?? []).slice(-8),
    { role: "user", content: input.message },
  ];

  const answer = await generateGroq(messages) ?? await generateOllama(messages);
  if (!answer) return fallback(input.message);
  return { answer, citations: sources.filter((source) => source.url).map((source) => ({ title: source.title, url: source.url })) };
}
