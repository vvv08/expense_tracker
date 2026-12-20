import { describe, expect, it } from "vitest";

import { idSchema, parseFriendsTab, searchQuerySchema } from "./schemas";

describe("friends schemas", () => {
  it("trims search queries and rejects empty or long ones", () => {
    expect(searchQuerySchema.parse("  bob ")).toBe("bob");
    expect(searchQuerySchema.safeParse("   ").success).toBe(false);
    expect(searchQuerySchema.safeParse(" b ").success).toBe(false);
    expect(searchQuerySchema.safeParse("bo").success).toBe(true);
    expect(searchQuerySchema.safeParse("x".repeat(101)).success).toBe(false);
  });

  it("only accepts uuids as ids", () => {
    expect(
      idSchema.safeParse("11111111-1111-4111-8111-111111111111").success,
    ).toBe(true);
    expect(idSchema.safeParse("1; drop table").success).toBe(false);
  });

  it("falls back to the Friends tab for unknown values", () => {
    expect(parseFriendsTab("pending")).toBe("pending");
    expect(parseFriendsTab("nope")).toBe("friends");
    expect(parseFriendsTab(null)).toBe("friends");
  });
});
