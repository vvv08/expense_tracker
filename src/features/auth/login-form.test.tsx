import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { LogInForm } from "./login-form";

vi.mock("./actions", () => ({ logIn: vi.fn() }));

describe("LogInForm", () => {
  it("requires email and password", async () => {
    const user = userEvent.setup();
    const action = vi.fn();
    render(<LogInForm action={action} />);

    await user.click(screen.getByRole("button", { name: "Log in" }));

    expect(
      await screen.findByText("Enter a valid email address"),
    ).toBeInTheDocument();
    expect(screen.getByText("Enter your password")).toBeInTheDocument();
    expect(action).not.toHaveBeenCalled();
  });

  it("shows the server error for wrong credentials", async () => {
    const user = userEvent.setup();
    const action = vi
      .fn()
      .mockResolvedValue({ ok: false, error: "Invalid email or password" });
    render(<LogInForm action={action} />);

    await user.type(screen.getByLabelText("Email"), "ravi@example.com");
    await user.type(screen.getByLabelText("Password"), "wrongpass");
    await user.click(screen.getByRole("button", { name: "Log in" }));

    expect(action).toHaveBeenCalledWith({
      email: "ravi@example.com",
      password: "wrongpass",
    });
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Invalid email or password",
    );
  });

  it("links to the sign-up page", () => {
    render(<LogInForm action={vi.fn()} />);
    expect(
      screen.getByRole("link", { name: "Create an account" }),
    ).toHaveAttribute("href", "/signup");
  });
});
