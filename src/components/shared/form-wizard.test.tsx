import { zodResolver } from "@hookform/resolvers/zod";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useForm } from "react-hook-form";
import { describe, expect, it, vi } from "vitest";
import { z } from "zod";

import { FormField } from "./form-field";
import { FormWizard, type WizardSubmitResult } from "./form-wizard";

const schema = z.object({
  name: z.string().min(2, "Too short"),
  city: z.string().min(1, "Enter a city"),
});
type Values = z.infer<typeof schema>;

function Wizard({
  onSubmit = vi.fn().mockResolvedValue({ ok: true }),
  checkName,
  withReview = true,
}: {
  onSubmit?: (v: Values) => Promise<WizardSubmitResult<Values>>;
  checkName?: (v: Values) => Promise<string | undefined>;
  withReview?: boolean;
}) {
  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { name: "", city: "" },
  });
  const { errors } = form.formState;
  return (
    <FormWizard
      form={form}
      steps={[
        {
          id: "name",
          title: "Your name?",
          fields: ["name"],
          check: checkName,
          render: () => (
            <FormField
              id="name"
              label="Name"
              error={errors.name?.message}
              {...form.register("name")}
            />
          ),
        },
        {
          id: "city",
          title: "Your city?",
          fields: ["city"],
          render: () => (
            <FormField
              id="city"
              label="City"
              error={errors.city?.message}
              {...form.register("city")}
            />
          ),
        },
      ]}
      review={
        withReview
          ? [
              { label: "Name", stepId: "name", value: (v) => v.name },
              { label: "City", stepId: "city", value: (v) => v.city },
            ]
          : undefined
      }
      submitLabel="Save"
      submittingLabel="Saving…"
      onSubmit={onSubmit}
    />
  );
}

describe("FormWizard", () => {
  it("asks one question at a time with progress", async () => {
    render(<Wizard />);
    expect(screen.getByText("Step 1 of 3")).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "Your name?" }),
    ).toBeInTheDocument();
    expect(screen.queryByLabelText("City")).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Back" }),
    ).not.toBeInTheDocument();
  });

  it("blocks Next on a format error", async () => {
    render(<Wizard />);
    await userEvent.type(screen.getByLabelText("Name"), "a");
    await userEvent.click(screen.getByRole("button", { name: "Next" }));
    expect(await screen.findByText("Too short")).toBeInTheDocument();
    expect(screen.getByText("Step 1 of 3")).toBeInTheDocument();
  });

  it("blocks Next when the server check fails", async () => {
    const checkName = vi.fn().mockResolvedValue("Name is taken");
    render(<Wizard checkName={checkName} />);
    await userEvent.type(screen.getByLabelText("Name"), "Asha");
    await userEvent.click(screen.getByRole("button", { name: "Next" }));
    expect(checkName).toHaveBeenCalledWith({ name: "Asha", city: "" });
    expect(await screen.findByText("Name is taken")).toBeInTheDocument();
    expect(screen.getByText("Step 1 of 3")).toBeInTheDocument();
  });

  it("does not move on when Enter is pressed", async () => {
    render(<Wizard />);
    await userEvent.type(screen.getByLabelText("Name"), "Asha{Enter}");
    expect(screen.getByText("Step 1 of 3")).toBeInTheDocument();
  });

  it("keeps answers when going back", async () => {
    render(<Wizard />);
    await userEvent.type(screen.getByLabelText("Name"), "Asha");
    await userEvent.click(screen.getByRole("button", { name: "Next" }));
    expect(await screen.findByText("Step 2 of 3")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Back" }));
    expect(screen.getByLabelText("Name")).toHaveValue("Asha");
  });

  it("reviews answers, edits one, returns to review and submits once", async () => {
    const onSubmit = vi.fn().mockResolvedValue({ ok: true });
    render(<Wizard onSubmit={onSubmit} />);
    await userEvent.type(screen.getByLabelText("Name"), "Asha");
    await userEvent.click(screen.getByRole("button", { name: "Next" }));
    await userEvent.type(await screen.findByLabelText("City"), "Pune");
    await userEvent.click(screen.getByRole("button", { name: "Next" }));

    expect(
      await screen.findByRole("heading", { name: "Review your answers" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Pune")).toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "Edit name" }));
    const name = screen.getByLabelText("Name");
    await userEvent.clear(name);
    await userEvent.type(name, "Ravi");
    await userEvent.click(screen.getByRole("button", { name: "Next" }));
    expect(
      await screen.findByRole("heading", { name: "Review your answers" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Ravi")).toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "Save" }));
    expect(onSubmit).toHaveBeenCalledTimes(1);
    expect(onSubmit.mock.calls[0]?.[0]).toEqual({ name: "Ravi", city: "Pune" });
  });

  it("submits from the last question when there is no review", async () => {
    const onSubmit = vi.fn().mockResolvedValue({ ok: true });
    render(<Wizard onSubmit={onSubmit} withReview={false} />);
    expect(screen.getByText("Step 1 of 2")).toBeInTheDocument();
    await userEvent.type(screen.getByLabelText("Name"), "Asha");
    await userEvent.click(screen.getByRole("button", { name: "Next" }));
    await userEvent.type(await screen.findByLabelText("City"), "Pune");
    await userEvent.click(screen.getByRole("button", { name: "Save" }));
    expect(onSubmit).toHaveBeenCalledTimes(1);
  });

  it("jumps to the step of a field the server rejected on submit", async () => {
    const onSubmit = vi.fn().mockResolvedValue({
      ok: false,
      fieldErrors: { name: "Name was just taken" },
    });
    render(<Wizard onSubmit={onSubmit} />);
    await userEvent.type(screen.getByLabelText("Name"), "Asha");
    await userEvent.click(screen.getByRole("button", { name: "Next" }));
    await userEvent.type(await screen.findByLabelText("City"), "Pune");
    await userEvent.click(screen.getByRole("button", { name: "Next" }));
    await userEvent.click(await screen.findByRole("button", { name: "Save" }));

    expect(await screen.findByText("Name was just taken")).toBeInTheDocument();
    expect(screen.getByText("Step 1 of 3")).toBeInTheDocument();
  });
});
