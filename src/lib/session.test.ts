import { describe, expect, it } from "vitest";

import { APP_ROUTES, GUEST_ROUTES, matchesRoute } from "./session";

describe("matchesRoute", () => {
  it("matches app routes and their sub-paths", () => {
    expect(matchesRoute("/friends", APP_ROUTES)).toBe(true);
    expect(matchesRoute("/trips/123", APP_ROUTES)).toBe(true);
    expect(matchesRoute("/friendsx", APP_ROUTES)).toBe(false);
  });

  it("matches the homepage only exactly", () => {
    expect(matchesRoute("/", GUEST_ROUTES)).toBe(true);
    expect(matchesRoute("/login", GUEST_ROUTES)).toBe(true);
    expect(matchesRoute("/friends", GUEST_ROUTES)).toBe(false);
  });
});
