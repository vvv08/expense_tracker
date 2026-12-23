import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi, type Mock } from "vitest";

import { SignUpForm } from "./signup-form";

vi.mock("./actions", () => ({
  signUp: vi.fn(),
  checkEmailAvailable: vi.fn(),
  checkUsernameAvailable: vi.fn(),
  checkPhoneAvailable: vi.fn(),
}));

type Check = (value: string) => Promise<string | undefined>;
const ok = () => vi.fn<Check>().mockResolvedValue(undefined);

function setup(
  overrides: Partial<Record<"email" | "username" | "phone", Mock<Check>>> = {},
) {
  const action = vi.fn().mockResolvedValue({ ok: true });
  const checks = { email: ok(), username: ok(), phone: ok(), ...overrides };
  render(<SignUpForm action={action} checks={checks} />);
  return { action, checks };
}

async function answer(label: string, value: string) {
  await userEvent.type(await screen.findByLabelText(label), value);
  await userEvent.click(screen.getByRole("button", { name: "Next" }));
}

describe("SignUpForm", () => {
  it("asks email, username, password and phone one at a time, then reviews and submits", async () => {
    const { action, checks } = setup();
    expect(screen.getByText("Step 1 of 5")).toBeInTheDocument();

    await answer("Email", "ravi@example.com");
    expect(checks.email).toHaveBeenCalledWith("ravi@example.com");
    await answer("Username", "ravi");
    await answer("Password", "secret123");
    await answer("Phone number", "9876543210");

    expect(
      await screen.findByRole("heading", { name: "Review your answers" }),
    ).toBeInTheDocument();
    expect(screen.getByText("••••••••")).toBeInTheDocument();
    expect(screen.queryByText("secret123")).not.toBeInTheDocument();

    await userEvent.click(
      screen.getByRole("button", { name: "Create account" }),
    );
    expect(action).toHaveBeenCalledWith({
      email: "ravi@example.com",
      username: "ravi",
      password: "secret123",
      phone: "9876543210",
    });
  });

  it("stops at the email step when the email is taken", async () => {
    setup({
      email: vi
        .fn()
        .mockResolvedValue("An account with this email already exists"),
    });
    await answer("Email", "ravi@example.com");
    expect(
      await screen.findByText("An account with this email already exists"),
    ).toBeInTheDocument();
    expect(screen.getByText("Step 1 of 5")).toBeInTheDocument();
  });

  it("stops at the username and phone steps when taken", async () => {
    setup({
      username: vi.fn<Check>().mockResolvedValue("This username is taken"),
    });
    await answer("Email", "ravi@example.com");
    await answer("Username", "ravi");
    expect(
      await screen.findByText("This username is taken"),
    ).toBeInTheDocument();
    expect(screen.getByText("Step 2 of 5")).toBeInTheDocument();
  });

  it("checks formats before asking the server", async () => {
    const { checks } = setup();
    await answer("Email", "not-an-email");
    expect(
      await screen.findByText("Enter a valid email address"),
    ).toBeInTheDocument();
    expect(checks.email).not.toHaveBeenCalled();
  });

  it("links to the login page", () => {
    setup();
    expect(screen.getByRole("link", { name: "Log in" })).toHaveAttribute(
      "href",
      "/login",
    );
  });
});
