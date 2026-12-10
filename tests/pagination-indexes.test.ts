import { describe, expect, it } from "vitest";

import { eventBookingModel, eventModel, userModel } from "../src/models";

describe("pagination and query indexes", () => {
  it("returns lean API-shaped pages without private fields", async () => {
    await userModel.create([
      {
        name: "First User",
        email: "first@example.com",
        phone: "0400000001",
        password: "secret-one",
      },
      {
        name: "Second User",
        email: "second@example.com",
        phone: "0400000002",
        password: "secret-two",
      },
    ]);

    const page = await userModel.paginate({}, { page: 1, limit: 1 });
    const result = page.results[0] as any;

    expect(page.totalResults).toBe(2);
    expect(page.totalPages).toBe(2);
    expect(page.results).toHaveLength(1);
    expect(result.id).toEqual(expect.any(String));
    expect(result._id).toBeUndefined();
    expect(result.password).toBeUndefined();
    expect(result.save).toBeUndefined();
  });

  it("caps requested page sizes", async () => {
    const page = await userModel.paginate({}, { page: 1, limit: 10_000 });
    expect(page.limit).toBe(100);
  });

  it("declares indexes for the event and booking list query patterns", () => {
    const eventIndexes = eventModel.schema.indexes().map(([fields]) => fields);
    const bookingIndexes = eventBookingModel.schema
      .indexes()
      .map(([fields]) => fields);

    expect(eventIndexes).toContainEqual({ status: 1, createdAt: -1 });
    expect(eventIndexes).toContainEqual({ createdBy: 1, createdAt: -1 });
    expect(bookingIndexes).toContainEqual({ createdAt: -1 });
    expect(bookingIndexes).toContainEqual({ eventId: 1, createdAt: -1 });
    expect(bookingIndexes).toContainEqual({
      eventId: 1,
      "payment.status": 1,
      createdAt: -1,
    });
  });
});
