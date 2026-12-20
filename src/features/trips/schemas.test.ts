import { describe, expect, it } from "vitest";

import { createTripSchema, parseTripsTab } from "./schemas";

const FRIEND = "11111111-1111-4111-8111-111111111111";

describe("createTripSchema", () => {
  it("trims the name and allows no participants", () => {
    expect(
      createTripSchema.parse({ name: "  Goa 🌴 ", participantIds: [] }),
    ).toEqual({
      name: "Goa 🌴",
      participantIds: [],
    });
  });

  it("rejects an empty or too-long name", () => {
    expect(
      createTripSchema.safeParse({ name: "   ", participantIds: [] }).success,
    ).toBe(false);
    expect(
      createTripSchema.safeParse({ name: "x".repeat(51), participantIds: [] })
        .success,
    ).toBe(false);
    expect(
      createTripSchema.safeParse({ name: "x".repeat(50), participantIds: [] })
        .success,
    ).toBe(true);
  });

  it("only accepts uuids as participants", () => {
    expect(
      createTripSchema.safeParse({ name: "Goa", participantIds: [FRIEND] })
        .success,
    ).toBe(true);
    expect(
      createTripSchema.safeParse({ name: "Goa", participantIds: ["bob"] })
        .success,
    ).toBe(false);
  });
});

describe("parseTripsTab", () => {
  it("falls back to Ongoing", () => {
    expect(parseTripsTab("requests")).toBe("requests");
    expect(parseTripsTab("nope")).toBe("ongoing");
  });
});
