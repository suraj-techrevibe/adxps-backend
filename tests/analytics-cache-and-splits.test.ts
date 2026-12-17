import { beforeEach, describe, expect, it, vi } from "vitest";

const redisStore = new Map<string, string>();
let shouldRedisFail = false;
let shouldRedisSetFail = false;
let redisStatus: string | undefined = "ready";
let getCalls = 0;

vi.mock("../src/queues", () => ({
  getConnection: () => ({
    get status() {
      return redisStatus;
    },
    get: async (key: string) => {
      getCalls++;
      if (shouldRedisFail) throw new Error("Redis unavailable");
      return redisStore.get(key) ?? null;
    },
    set: async (key: string, value: string) => {
      if (shouldRedisFail || shouldRedisSetFail)
        throw new Error("Redis unavailable");
      redisStore.set(key, value);
      return "OK";
    },
    scan: async () => ["0", Array.from(redisStore.keys())],
    del: async (...keys: string[]) => {
      keys.forEach((k) => redisStore.delete(k));
      return keys.length;
    },
  }),
}));

import { getOrSetCache, invalidateCacheByPrefix } from "../src/utils/cache";
import { eventService, emailService } from "../src/services";
import * as eventController from "../src/controllers/event.controller";

describe("Analytics cache utility", () => {
  beforeEach(() => {
    redisStore.clear();
    shouldRedisFail = false;
    shouldRedisSetFail = false;
    redisStatus = "ready";
    getCalls = 0;
  });

  it("caches fetcher result on miss and serves cached value on hit", async () => {
    const fetcher = vi.fn().mockResolvedValue({ total: 42 });

    const first = await getOrSetCache("analytics:test:30d", fetcher, 300);
    const second = await getOrSetCache("analytics:test:30d", fetcher, 300);

    expect(first).toEqual({ total: 42 });
    expect(second).toEqual({ total: 42 });
    expect(fetcher).toHaveBeenCalledTimes(1);
  });

  it("falls back to fetcher when Redis throws", async () => {
    shouldRedisFail = true;
    const fetcher = vi.fn().mockResolvedValue({ total: 99 });

    const result = await getOrSetCache("analytics:test:fail", fetcher, 300);
    expect(result).toEqual({ total: 99 });
    expect(fetcher).toHaveBeenCalledTimes(1);
  });

  it("skips Redis entirely and serves live data when the connection is not ready", async () => {
    // Real ioredis queues (hangs) instead of rejecting when Redis is down,
    // so the cache must not issue any command at all in this state.
    redisStatus = "reconnecting";
    const fetcher = vi.fn().mockResolvedValue({ total: 7 });

    const result = await getOrSetCache("analytics:test:notready", fetcher, 300);

    expect(result).toEqual({ total: 7 });
    expect(getCalls).toBe(0);
    expect(fetcher).toHaveBeenCalledTimes(1);
    expect(redisStore.size).toBe(0);
  });

  it("still returns fresh data when the cache write fails mid-flight", async () => {
    shouldRedisSetFail = true;
    const fetcher = vi.fn().mockResolvedValue({ total: 5 });

    const result = await getOrSetCache("analytics:test:midflight", fetcher, 300);

    expect(result).toEqual({ total: 5 });
    expect(fetcher).toHaveBeenCalledTimes(1);
    expect(redisStore.size).toBe(0);
  });

  it("invalidates cached keys by prefix", async () => {
    redisStore.set("analytics:events:30d", JSON.stringify({ ok: true }));
    await invalidateCacheByPrefix("analytics:");
    expect(redisStore.size).toBe(0);
  });

  it("skips invalidation when Redis is not ready", async () => {
    redisStore.set("analytics:events:30d", JSON.stringify({ ok: true }));
    redisStatus = "close";
    await invalidateCacheByPrefix("analytics:");
    expect(redisStore.size).toBe(1);
  });
});

describe("Domain split barrel exports", () => {
  it("preserves event.service exports across all 5 domains", () => {
    expect(typeof eventService.createEvent).toBe("function");
    expect(typeof eventService.buyEventTickets).toBe("function");
    expect(typeof eventService.assignUserToEvent).toBe("function");
    expect(typeof eventService.addEventGalleryImage).toBe("function");
    expect(typeof eventService.createContactMessage).toBe("function");
  });

  it("preserves event.controller exports across all 5 domains", () => {
    expect(typeof eventController.createEvent).toBe("function");
    expect(typeof eventController.checkoutEventTickets).toBe("function");
    expect(typeof eventController.assignUserToEvent).toBe("function");
    expect(typeof eventController.addEventGalleryImage).toBe("function");
    expect(typeof eventController.createContactMessage).toBe("function");
  });

  it("preserves email.service exports across all 6 domains", () => {
    expect(typeof emailService.sendEmailWithSender).toBe("function");
    expect(typeof emailService.sendTaxFilingReportEmail).toBe("function");
    expect(typeof emailService.sendGeneralInquiryEmail).toBe("function");
    expect(typeof emailService.sendAccountVerificationEmail).toBe("function");
    expect(typeof emailService.sendEventBookingConfirmationEmail).toBe("function");
    expect(typeof emailService.sendKirtanSaanjhDonationReceiptEmail).toBe("function");
  });
});
