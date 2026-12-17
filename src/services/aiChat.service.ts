import { config } from "../constants/config";
import { eventBookingModel, eventModel } from "../models";
import { EventStatusEnum } from "../lib/enums";
import { logger } from "../utils/logger";

type ChatRole = "system" | "user" | "assistant";

export type ChatMessage = { role: ChatRole; content: string };

type ChatInput = {
  message: string;
  app?: string;
  page?: string;
  history?: ChatMessage[];
  userId?: string;
};

type PublicSource = {
  title: string;
  content: string;
  url?: string;
  sourceType?: "KNOWLEDGE" | "LIVE_EVENT" | "MY_EVENT_BOOKING";
};

const EVENT_QUERY_TERMS =
  /\b(event|events|ticket|tickets|venue|schedule|when|where|concert|workshop|festival|booking|booked|reservation|reserved)\b/i;
// Only retrieve private booking data when the user clearly asks about their
// own booking. Generic public questions often contain words such as
// "booking", "ticket", or "purchase" and must still use public knowledge.
const OWN_BOOKING_QUERY_TERMS =
  /(?:\b(?:my|mine|own)\b[\s\S]*\b(?:booking|reservation|ticket|order|purchase)\b|\b(?:booking|reservation|ticket|order|purchase)\b[\s\S]*\b(?:my|mine|own)\b|\b(?:i\s+(?:booked|purchased|reserved)|show\s+me\s+my)\b)/i;

async function embed(input: string) {
  if (!config.ai.ollama.baseUrl || !config.ai.ollama.embeddingModel) {
    throw new Error("Ollama embedding URL or model is not configured");
  }
  const response = await fetch(
    `${config.ai.ollama.baseUrl.replace(/\/$/, "")}/api/embed`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ model: config.ai.ollama.embeddingModel, input }),
      signal: AbortSignal.timeout(config.ai.ollama.timeoutMs),
    }
  );
  if (!response.ok) {
    throw new Error(`Ollama embedding request failed: ${response.status}`);
  }
  const data = (await response.json()) as { embeddings?: number[][] };
  const vector = data.embeddings?.[0];
  if (!vector?.length) {
    throw new Error("Ollama embedding response did not contain a vector");
  }
  return vector;
}

async function retrievePublicContext(message: string): Promise<PublicSource[]> {
  if (!config.ai.qdrant.url || !config.ai.qdrant.collection) {
    throw new Error("Qdrant URL or collection is not configured");
  }
  const vector = await embed(message);
  if (!vector) return [];

  const response = await fetch(
    `${config.ai.qdrant.url.replace(/\/$/, "")}/collections/${encodeURIComponent(config.ai.qdrant.collection)}/points/search`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(config.ai.qdrant.apiKey
          ? { "api-key": config.ai.qdrant.apiKey }
          : {}),
      },
      body: JSON.stringify({
        vector,
        limit: config.ai.maxRetrievedDocuments,
        with_payload: true,
        score_threshold: config.ai.minRelevanceScore,
        filter: {
          must: [
            { key: "visibility", match: { value: "public" } },
            { key: "published", match: { value: true } },
          ],
        },
      }),
      signal: AbortSignal.timeout(config.ai.qdrant.timeoutMs),
    }
  );
  if (!response.ok) {
    throw new Error(`Qdrant search request failed: ${response.status}`);
  }

  const data = (await response.json()) as {
    result?: { payload?: Record<string, unknown> }[];
  };
  return (data.result ?? [])
    .map((item) => ({
      title: String(item.payload?.title ?? "Public ADXPS information"),
      content: String(item.payload?.content ?? ""),
      url: typeof item.payload?.url === "string" ? item.payload.url : undefined,
      sourceType: "KNOWLEDGE" as const,
    }))
    .filter((item) => item.content);
}

function eventPublicUrl(slug: string) {
  return `${config.clientDomains.event ?? ""}/events/${slug}`;
}

interface PublicEventSourceInput {
  slug: string;
  title: string;
  description?: string;
  categories?: string[];
  currency?: string | null;
  isFree?: boolean;
  minimumAge?: number | null;
  isTransferable?: boolean | null;
  venue?: {
    name?: string;
    streetAddress?: string;
    city?: string;
    state?: string;
    country?: string;
  };
  location?: { venueName?: string; address?: { formattedAddress?: string } };
  schedule?: { occurrences?: Array<{ start?: unknown; end?: unknown }> };
  tickets?: Array<{
    variant?: string;
    price?: number;
    isLimited?: boolean;
    total?: number;
    sold?: number;
  }>;
}

function formatEventSource(event: PublicEventSourceInput): PublicSource {
  const occurrences = event.schedule?.occurrences ?? [];
  const schedule = occurrences
    .slice(0, 5)
    .map((occurrence) => `${String(occurrence.start)} to ${String(occurrence.end)}`)
    .join("; ");
  const tickets = (event.tickets ?? [])
    .map((ticket) => {
      const remaining = ticket.isLimited
        ? Math.max(0, Number(ticket.total ?? 0) - Number(ticket.sold ?? 0))
        : "unlimited";
      return `${ticket.variant}: ${ticket.price} ${event.currency ?? ""} (${remaining} remaining)`;
    })
    .join("; ");

  return {
    title: `Live event: ${event.title}`,
    content: [
      `Title: ${event.title}`,
      `Description: ${event.description}`,
      `Categories: ${(event.categories ?? []).join(", ") || "Not specified"}`,
      `Venue: ${event.venue?.name ?? "Not specified"}, ${event.venue?.city ?? ""}, ${event.venue?.state ?? ""}, ${event.venue?.country ?? ""}`,
      `Schedule: ${schedule || "Not specified"}`,
      `Pricing: ${event.isFree ? "Free" : tickets || "Contact the event listing"}`,
      `Minimum age: ${event.minimumAge ?? "Not specified"}`,
      `Transferable: ${event.isTransferable === true ? "Yes" : event.isTransferable === false ? "No" : "Not specified"}`,
    ].join("\n"),
    url: eventPublicUrl(event.slug),
    sourceType: "LIVE_EVENT",
  };
}

async function retrievePublicEvents(
  message: string,
  app?: string
): Promise<PublicSource[]> {
  if (app?.toLowerCase() !== "event" && !EVENT_QUERY_TERMS.test(message)) {
    return [];
  }

  const stopWords = new Set([
    "about",
    "and",
    "are",
    "booked",
    "booking",
    "bookings",
    "for",
    "my",
    "own",
    "reserved",
    "reservation",
    "the",
    "what",
    "when",
    "where",
  ]);
  const terms =
    message
      .toLowerCase()
      .match(/[a-z0-9][a-z0-9'-]{2,}/g)
      ?.filter((term) => !stopWords.has(term))
      .slice(0, 8) ?? [];
  const searchFilter = terms.length
    ? {
        $or: terms.flatMap((term) => [
          { title: { $regex: term, $options: "i" } },
          { description: { $regex: term, $options: "i" } },
          { tags: { $regex: term, $options: "i" } },
          { "venue.city": { $regex: term, $options: "i" } },
          { "venue.country": { $regex: term, $options: "i" } },
        ]),
      }
    : {};
  const upcomingFilter =
    /\b(upcoming|coming up|next|future|soon|happening)\b/i.test(message)
      ? { "schedule.occurrences.0.start": { $gte: new Date() } }
      : {};
  const events = await eventModel
    .find({
      status: EventStatusEnum.PUBLISHED,
      isDeleted: { $ne: true },
      ...upcomingFilter,
      ...searchFilter,
    })
    .select(
      "slug title description categories venue schedule isFree currency tickets minimumAge isTransferable"
    )
    .sort({ "schedule.occurrences.0.start": 1 })
    .limit(8)
    .lean();

  return events.map(formatEventSource);
}

async function retrieveOwnEventBookings(
  userId: string | undefined,
  message: string
): Promise<PublicSource[]> {
  if (!userId || !OWN_BOOKING_QUERY_TERMS.test(message)) return [];

  const bookings = await eventBookingModel
    .find({ userId, isDeleted: { $ne: true } })
    .select(
      "referenceNumber eventId customer tickets currency totalAmount payment createdAt"
    )
    .sort({ createdAt: -1 })
    .limit(10)
    .lean();
  const events = await eventModel
    .find({ _id: { $in: bookings.map((booking) => booking.eventId) } })
    .select("title slug")
    .lean();
  const eventById = new Map(events.map((event) => [String(event._id), event]));

  return bookings.map((booking) => {
    const event = eventById.get(String(booking.eventId));
    return {
      title: `My booking: ${booking.referenceNumber}`,
      content: [
        `Reference: ${booking.referenceNumber}`,
        `Event: ${event?.title ?? "Event no longer available"}`,
        `Tickets: ${(booking.tickets ?? []).map((ticket: any) => `${ticket.variant} (${ticket.status})`).join(", ") || "None"}`,
        `Total: ${booking.totalAmount} ${booking.currency ?? ""}`,
        `Payment status: ${booking.payment?.status ?? "Unknown"}`,
        `Booked at: ${booking.createdAt ?? "Unknown"}`,
      ].join("\n"),
      url: event?.slug ? eventPublicUrl(event.slug) : undefined,
      sourceType: "MY_EVENT_BOOKING",
    };
  });
}

async function generateGroq(messages: ChatMessage[]) {
  if (!config.ai.groq.apiKey || !config.ai.groq.model) return null;
  const response = await fetch(
    "https://api.groq.com/openai/v1/chat/completions",
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${config.ai.groq.apiKey}`,
      },
      body: JSON.stringify({
        model: config.ai.groq.model,
        messages,
        temperature: config.ai.temperature,
        max_tokens: config.ai.maxTokens,
      }),
      signal: AbortSignal.timeout(config.ai.groq.timeoutMs),
    }
  );
  if (!response.ok) return null;
  const data = (await response.json()) as {
    choices?: { message?: { content?: string } }[];
  };
  return data.choices?.[0]?.message?.content ?? null;
}

async function generateOllama(messages: ChatMessage[]) {
  if (!config.ai.ollama.baseUrl || !config.ai.ollama.chatModel) return null;
  const response = await fetch(
    `${config.ai.ollama.baseUrl.replace(/\/$/, "")}/api/chat`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        model: config.ai.ollama.chatModel,
        messages,
        stream: false,
        options: { temperature: config.ai.temperature },
      }),
      signal: AbortSignal.timeout(config.ai.ollama.timeoutMs),
    }
  );
  if (!response.ok) return null;
  const data = (await response.json()) as { message?: { content?: string } };
  return data.message?.content ?? null;
}

function fallback(message: string, sources: PublicSource[], userId?: string) {
  const bookingSources = sources.filter(
    (source) => source.sourceType === "MY_EVENT_BOOKING"
  );
  if (OWN_BOOKING_QUERY_TERMS.test(message)) {
    if (!userId) {
      return {
        answer: "Please sign in so I can look up your event bookings.",
        citations: [],
      };
    }
    if (!bookingSources.length) {
      return {
        answer: "I could not find any event bookings linked to your account.",
        citations: [],
      };
    }
    return {
      answer: bookingSources.map((source) => source.content).join("\n\n"),
      citations: bookingSources
        .filter((source) => source.url)
        .map((source) => ({
          title: source.title,
          url: source.url,
          sourceType: source.sourceType,
        })),
    };
  }

  const eventSources = sources.filter(
    (source) => source.sourceType === "LIVE_EVENT"
  );
  if (eventSources.length) {
    return {
      answer: eventSources.map((source) => source.content).join("\n\n"),
      citations: eventSources
        .filter((source) => source.url)
        .map((source) => ({
          title: source.title,
          url: source.url,
          sourceType: source.sourceType,
        })),
    };
  }

  const value = message.toLowerCase();
  if (/(privacy|personal data)/.test(value))
    return {
      answer:
        "The current Privacy Policy explains how the relevant ADXPS module handles personal information.",
      links: [{ label: "Read Privacy Policy", href: "/privacy-policy" }],
    };
  if (/(term|condition|refund|cancel)/.test(value))
    return {
      answer:
        "Terms of Service contain the applicable service, booking, payment, cancellation, and user responsibilities.",
      links: [{ label: "Read Terms of Service", href: "/terms-of-service" }],
    };
  if (/(event|ticket|venue|reservation)/.test(value))
    return {
      answer:
        "Published events can include schedules, venues, ticket options, reservations, and checkout instructions.",
      links: [{ label: "View public events", href: "/events" }],
    };
  if (/(travel|flight|package|visa|insurance|destination|trip)/.test(value))
    return {
      answer:
        "ADXPS Travel provides published travel packages, flight services, visa assistance, insurance information, and travel enquiries. Availability and pricing must be confirmed from the current listing.",
      links: [
        { label: "Browse packages", href: "/packages" },
        { label: "Book a flight", href: "/book-flight" },
      ],
    };
  return {
    answer:
      "I can help with public information about ADXPS, including services, FAQs, policies, travel, events, and contact options. I do not have access to private or admin data.",
    links: [
      { label: "Browse FAQs", href: "/#faqs" },
      { label: "Contact us", href: "/contact" },
    ],
  };
}

export async function chat(input: ChatInput) {
  let sources: PublicSource[] = [];
  try {
    const [knowledgeSources, eventSources, bookingSources] = await Promise.all([
      retrievePublicContext(input.message).catch((error) => {
        logger.error(`AI public knowledge retrieval failed: ${String(error)}`);
        return [];
      }),
      retrievePublicEvents(input.message, input.app).catch(() => []),
      retrieveOwnEventBookings(input.userId, input.message).catch(() => []),
    ]);
    // Keep public context available even when the authenticated user has
    // many bookings. Private sources are deliberately capped and appended.
    const publicSources = [...eventSources, ...knowledgeSources].slice(0, 8);
    sources = [...publicSources, ...bookingSources.slice(0, 4)];
  } catch {
    sources = [];
  }

  const sourceText = sources.length
    ? sources
        .map(
          (source, index) =>
            `[Source ${index + 1}] ${source.title}\n${source.content}${source.url ? `\nURL: ${source.url}` : ""}`
        )
        .join("\n\n")
    : "No verified public source was retrieved.";
  const messages: ChatMessage[] = [
    {
      role: "system",
      content: `You are the AD AI assistant for the ${input.app ?? "public"} module. 
      Answer only using the verified context below. Live event sources are public. 
      Booking sources contain only the authenticated user's own event bookings and must never be described as another person's data. 
      Never reveal admin, organizer, unpublished, payment instrument, password, token, or internal information. Do not invent prices, 
      availability, dates, legal conclusions, tax outcomes, or booking status. 
      If the context does not answer the question, say so and suggest contacting ADXPS. Keep answers concise.\n\nVERIFIED CONTEXT:\n${sourceText}`,
    },
    ...(input.history ?? []).slice(-8),
    { role: "user", content: input.message },
  ];

  const answer =
    (await generateGroq(messages)) ?? (await generateOllama(messages));
  if (!answer) return fallback(input.message, sources, input.userId);
  return {
    answer,
    citations: sources
      .filter((source) => source.url)
      .map((source) => ({
        title: source.title,
        url: source.url,
        sourceType: source.sourceType,
      })),
  };
}
