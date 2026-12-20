import { describe, expect, it } from "vitest";

import { logInSchema, signUpSchema } from "./schemas";

const valid = {
  email: "Ravi@Example.com",
  username: "ravi_k",
  password: "secret12",
  phone: "9876543210",
};

describe("signUpSchema", () => {
  it("accepts valid input and normalises email and username", () => {
    const result = signUpSchema.parse({ ...valid, username: " Ravi_K " });
    expect(result.email).toBe("ravi@example.com");
    expect(result.username).toBe("ravi_k");
  });

  it.each([
    ["email", "not-an-email"],
    ["username", "ab"],
    ["username", "a".repeat(21)],
    ["username", "ravi-k"],
    ["username", "ravi k"],
    ["password", "short1"],
    ["phone", "987654321"],
    ["phone", "98765432101"],
    ["phone", "98765abc10"],
    ["phone", "+919876543210"],
  ])("rejects an invalid %s: %s", (field, value) => {
    const result = signUpSchema.safeParse({ ...valid, [field]: value });
    expect(result.success).toBe(false);
    expect(result.error?.issues[0]?.path).toEqual([field]);
  });

  it("accepts any 10-digit phone", () => {
    expect(
      signUpSchema.safeParse({ ...valid, phone: "0123456789" }).success,
    ).toBe(true);
  });
});

describe("logInSchema", () => {
  it("requires an email and a password", () => {
    expect(
      logInSchema.safeParse({ email: "a@b.co", password: "x" }).success,
    ).toBe(true);
    expect(
      logInSchema.safeParse({ email: "a@b.co", password: "" }).success,
    ).toBe(false);
    expect(
      logInSchema.safeParse({ email: "nope", password: "x" }).success,
    ).toBe(false);
  });
});
