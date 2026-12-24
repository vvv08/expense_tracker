import { describe, expect, it } from "vitest";

import {
  formatDay,
  formatPaise,
  istToday,
  parseRupees,
  splitEqually,
} from "./money";

describe("parseRupees", () => {
  it.each([
    ["0", 0],
    ["1", 100],
    ["1.5", 150],
    ["1.05", 105],
    ["1,234.50", 123450],
    ["10,00,000", 100000000],
    [" ₹ 250 ", 25000],
  ])("%s → %d paise", (input, expected) => {
    expect(parseRupees(input)).toBe(expected);
  });

  it.each(["", "abc", "1.001", "-5", "1.2.3", "1e3", "."])(
    "rejects %s",
    (input) => {
      expect(parseRupees(input)).toBeNull();
    },
  );
});

describe("formatPaise", () => {
  it("uses Indian grouping and two decimals", () => {
    expect(formatPaise(123450)).toBe("₹1,234.50");
    expect(formatPaise(100000000)).toBe("₹10,00,000.00");
    expect(formatPaise(1)).toBe("₹0.01");
  });
});

describe("istToday", () => {
  it("uses India time, not UTC", () => {
    // 20:00 UTC on 24 Dec is 01:30 on 25 Dec in India.
    expect(istToday(new Date("2026-12-24T20:00:00Z"))).toBe("2026-12-25");
    expect(istToday(new Date("2026-12-24T10:00:00Z"))).toBe("2026-12-24");
  });
});

describe("formatDay", () => {
  it("shows a date without shifting it", () => {
    expect(formatDay("2026-12-24")).toBe("24 Dec 2026");
  });
});

describe("splitEqually", () => {
  it("gives leftover paise to the first people", () => {
    expect(splitEqually(10000, 3)).toEqual([3334, 3333, 3333]);
    expect(splitEqually(2000, 1)).toEqual([2000]);
    expect(splitEqually(5, 2)).toEqual([3, 2]);
  });
});
