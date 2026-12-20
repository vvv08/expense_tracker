import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { SignUpForm } from "./signup-form";

vi.mock("./actions", () => ({ signUp: vi.fn() }));

async function fill(
  user: ReturnType<typeof userEvent.setup>,
  values: Record<string, string>,
) {
  for (const [label, value] of Object.entries(values)) {
    await user.type(screen.getByLabelText(label), value);
  }
}

describe("SignUpForm", () => {
  it("shows field errors and does not submit invalid input", async () => {
    const user = userEvent.setup();
    const action = vi.fn();
    render(<SignUpForm action={action} />);

    await fill(user, {
      Email: "bad",
      Username: "ab",
      Password: "short",
      "Phone number": "123",
    });
    await user.click(screen.getByRole("button", { name: "Create account" }));

    expect(
      await screen.findByText("Enter a valid email address"),
    ).toBeInTheDocument();
    expect(
      screen.getByText("3–20 characters: lowercase letters, numbers or _", {
        selector: "[id$=-error]",
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByText("Password must be at least 8 characters"),
    ).toBeInTheDocument();
    expect(
      screen.getByText("Enter a 10-digit phone number"),
    ).toBeInTheDocument();
    expect(action).not.toHaveBeenCalled();
  });

  it("submits valid input and shows errors returned by the server", async () => {
    const user = userEvent.setup();
    const action = vi.fn().mockResolvedValue({
      ok: false,
      fieldErrors: {
        username: "This username is taken",
        phone: "This phone number is already registered",
      },
    });
    render(<SignUpForm action={action} />);

    await fill(user, {
      Email: "ravi@example.com",
      Username: "ravi",
      Password: "secret123",
      "Phone number": "9876543210",
    });
    await user.click(screen.getByRole("button", { name: "Create account" }));

    expect(action).toHaveBeenCalledWith({
      email: "ravi@example.com",
      username: "ravi",
      password: "secret123",
      phone: "9876543210",
    });
    expect(
      await screen.findByText("This username is taken"),
    ).toBeInTheDocument();
    expect(
      screen.getByText("This phone number is already registered"),
    ).toBeInTheDocument();
  });

  it("links to the login page", () => {
    render(<SignUpForm action={vi.fn()} />);
    expect(screen.getByRole("link", { name: "Log in" })).toHaveAttribute(
      "href",
      "/login",
    );
  });
});
