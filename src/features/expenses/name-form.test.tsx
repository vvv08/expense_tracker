import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { NameForm } from "./name-form";

describe("NameForm", () => {
  it("asks the name, reviews it and submits", async () => {
    const action = vi.fn().mockResolvedValue({ ok: true });
    render(
      <NameForm
        question="What's the category called?"
        label="Category name"
        submitLabel="Add category"
        action={action}
      />,
    );
    expect(screen.getByText("Step 1 of 2")).toBeInTheDocument();
    await userEvent.type(screen.getByLabelText("Category name"), " Food ");
    await userEvent.click(screen.getByRole("button", { name: "Next" }));
    expect(await screen.findByText("Food")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Add category" }));
    expect(action).toHaveBeenCalledWith({ name: "Food" });
  });

  it("goes back to the name when the server says it's taken", async () => {
    const action = vi.fn().mockResolvedValue({
      ok: false,
      fieldErrors: {
        name: "This trip already has a category with that name",
      },
    });
    render(
      <NameForm
        question="Q"
        label="Category name"
        submitLabel="Add category"
        action={action}
      />,
    );
    await userEvent.type(screen.getByLabelText("Category name"), "Food");
    await userEvent.click(screen.getByRole("button", { name: "Next" }));
    await userEvent.click(
      await screen.findByRole("button", { name: "Add category" }),
    );
    expect(
      await screen.findByText(
        "This trip already has a category with that name",
      ),
    ).toBeInTheDocument();
    expect(screen.getByText("Step 1 of 2")).toBeInTheDocument();
  });

  it("rejects names over 30 characters", async () => {
    render(
      <NameForm
        question="Q"
        label="Category name"
        submitLabel="Add"
        action={vi.fn()}
      />,
    );
    const input = screen.getByLabelText("Category name");
    input.removeAttribute("maxLength");
    await userEvent.type(input, "x".repeat(31));
    await userEvent.click(screen.getByRole("button", { name: "Next" }));
    expect(
      await screen.findByText("Use 30 characters or fewer"),
    ).toBeInTheDocument();
  });
});
