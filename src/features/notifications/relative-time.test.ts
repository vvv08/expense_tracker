import { describe, expect, it } from "vitest";

import { formatRelative } from "./relative-time";

const now = new Date("2026-12-20T12:00:00Z").getTime();

describe("formatRelative", () => {
  it.each([
    ["2026-12-20T11:59:30Z", "just now"],
    ["2026-12-20T11:55:00Z", "5 minutes ago"],
    ["2026-12-20T10:00:00Z", "2 hours ago"],
    ["2026-12-19T12:00:00Z", "yesterday"],
    ["2026-12-10T12:00:00Z", "last week"],
  ])("formats %s as %s", (iso, expected) => {
    expect(formatRelative(iso, now)).toBe(expected);
  });
});
