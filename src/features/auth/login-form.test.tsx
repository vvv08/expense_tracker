import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { LogInForm } from "./login-form";

vi.mock("./actions", () => ({ logIn: vi.fn(), checkEmailRegistered: vi.fn() }));

describe("LogInForm", () => {
  it("asks for the email, checks it has an account, then the password, with no review", async () => {
    const action = vi
      .fn()
      .mockResolvedValue({ ok: false, error: "Invalid email or password" });
    const checkEmail = vi.fn().mockResolvedValue(undefined);
    render(<LogInForm action={action} checkEmail={checkEmail} />);

    expect(screen.getByText("Step 1 of 2")).toBeInTheDocument();
    await userEvent.type(screen.getByLabelText("Email"), "ravi@example.com");
    await userEvent.click(screen.getByRole("button", { name: "Next" }));
    expect(checkEmail).toHaveBeenCalledWith("ravi@example.com");

    await userEvent.type(await screen.findByLabelText("Password"), "wrongpass");
    await userEvent.click(screen.getByRole("button", { name: "Log in" }));
    expect(action).toHaveBeenCalledWith({
      email: "ravi@example.com",
      password: "wrongpass",
    });
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Invalid email or password",
    );
  });

  it("says when there is no account with the email", async () => {
    const checkEmail = vi.fn().mockResolvedValue("No account with this email");
    render(<LogInForm action={vi.fn()} checkEmail={checkEmail} />);
    await userEvent.type(screen.getByLabelText("Email"), "nobody@example.com");
    await userEvent.click(screen.getByRole("button", { name: "Next" }));
    expect(
      await screen.findByText("No account with this email"),
    ).toBeInTheDocument();
    expect(screen.queryByLabelText("Password")).not.toBeInTheDocument();
  });

  it("links to the sign-up page", () => {
    render(<LogInForm action={vi.fn()} checkEmail={vi.fn()} />);
    expect(
      screen.getByRole("link", { name: "Create an account" }),
    ).toHaveAttribute("href", "/signup");
  });
});
