import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { ExpenseForm } from "./expense-form";
import type { ExpenseSetup } from "./types";

vi.mock("./actions", () => ({}));

const ME = "00000000-0000-4000-8000-000000000001";
const BOB = "00000000-0000-4000-8000-000000000002";
const CAROL = "00000000-0000-4000-8000-000000000003";

const setup = (overrides: Partial<ExpenseSetup> = {}): ExpenseSetup => ({
  tripId: "00000000-0000-4000-8000-0000000000aa",
  tripName: "Goa",
  tripStatus: "ongoing",
  minDate: "2026-12-20",
  today: "2026-12-24",
  categories: [{ id: "cat-food", name: "Food", createdBy: "asha" }],
  paymentModes: [{ id: "mode-upi", name: "UPI", createdBy: "bob" }],
  members: [
    { userId: ME, username: "asha", isMe: true },
    { userId: BOB, username: "bob", isMe: false },
    { userId: CAROL, username: "carol", isMe: false },
  ],
  ...overrides,
});

const next = () =>
  userEvent.click(screen.getByRole("button", { name: "Next" }));

async function fillUntilType(kind: RegExp) {
  await userEvent.click(screen.getByRole("radio", { name: "Food" }));
  await next();
  await userEvent.type(await screen.findByLabelText("Description"), "Dinner");
  await next();
  await userEvent.type(await screen.findByLabelText("Amount (₹)"), "100");
  await next();
  await userEvent.click(await screen.findByRole("radio", { name: "UPI" }));
  await next();
  await userEvent.click(await screen.findByRole("radio", { name: kind }));
  await next();
}

describe("ExpenseForm", () => {
  it("adds an individual expense with no split step", async () => {
    const action = vi.fn().mockResolvedValue({ ok: true });
    render(<ExpenseForm setup={setup()} action={action} />);
    expect(screen.getByText("Step 1 of 7")).toBeInTheDocument();

    await fillUntilType(/^Individual/);
    expect(await screen.findByLabelText("Date")).toHaveValue("2026-12-24");
    expect(screen.getByLabelText("Date")).toHaveAttribute("max", "2026-12-24");
    expect(screen.getByLabelText("Date")).toHaveAttribute("min", "2026-12-20");
    await next();

    expect(
      await screen.findByRole("heading", { name: "Review your answers" }),
    ).toBeInTheDocument();
    expect(screen.getByText("₹100.00")).toBeInTheDocument();
    expect(screen.getByText("24 Dec 2026")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Add expense" }));
    expect(action).toHaveBeenCalledWith({
      categoryId: "cat-food",
      description: "Dinner",
      amount: "100",
      paymentModeId: "mode-upi",
      kind: "individual",
      participantIds: [],
      spentOn: "2026-12-24",
    });
  });

  it("asks who to split with for a group expense, with All and a 1-letter filter", async () => {
    const action = vi.fn().mockResolvedValue({ ok: true });
    render(<ExpenseForm setup={setup()} action={action} />);
    await fillUntilType(/^Group expense/);

    expect(await screen.findByText("Step 6 of 8")).toBeInTheDocument();
    expect(
      screen.queryByRole("checkbox", { name: "asha" }),
    ).not.toBeInTheDocument();
    await next();
    expect(
      await screen.findByText("Choose at least one person"),
    ).toBeInTheDocument();

    await userEvent.type(
      screen.getByRole("searchbox", { name: "Filter participants" }),
      "c",
    );
    expect(
      screen.queryByRole("checkbox", { name: "bob" }),
    ).not.toBeInTheDocument();
    expect(screen.getByRole("checkbox", { name: "carol" })).toBeInTheDocument();
    await userEvent.clear(
      screen.getByRole("searchbox", { name: "Filter participants" }),
    );

    await userEvent.click(screen.getByRole("checkbox", { name: "All" }));
    expect(screen.getByText("2 selected")).toBeInTheDocument();
    await next();
    await next(); // date

    expect(
      await screen.findByText(/You, bob, carol · ₹33\.33–₹33\.34 each/),
    ).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Add expense" }));
    expect(action.mock.calls[0]?.[0]).toMatchObject({
      kind: "group",
      participantIds: [BOB, CAROL],
    });
  });

  it("labels paid-on-behalf splits without the payer", async () => {
    render(<ExpenseForm setup={setup()} action={vi.fn()} />);
    await fillUntilType(/^Paid on behalf/);
    expect(
      await screen.findByRole("heading", { name: "Who did you pay for?" }),
    ).toBeInTheDocument();
    await userEvent.click(screen.getByRole("checkbox", { name: "bob" }));
    await next();
    await next();
    expect(await screen.findByText("bob · ₹100.00 each")).toBeInTheDocument();
  });

  it("checks the amount format and range", async () => {
    render(<ExpenseForm setup={setup()} action={vi.fn()} />);
    await userEvent.click(screen.getByRole("radio", { name: "Food" }));
    await next();
    await userEvent.type(await screen.findByLabelText("Description"), "Dinner");
    await next();
    const amount = await screen.findByLabelText("Amount (₹)");
    await userEvent.type(amount, "12.345");
    await next();
    expect(
      await screen.findByText("Enter an amount like 250 or 250.50"),
    ).toBeInTheDocument();
    await userEvent.clear(amount);
    await userEvent.type(amount, "1000001");
    await next();
    expect(
      await screen.findByText("Amount can be at most ₹10,00,000"),
    ).toBeInTheDocument();
  });

  it("links to create a category when the trip has none", () => {
    render(<ExpenseForm setup={setup({ categories: [] })} action={vi.fn()} />);
    expect(
      screen.getByRole("link", { name: "Add a category" }),
    ).toHaveAttribute(
      "href",
      "/trips/00000000-0000-4000-8000-0000000000aa/expense/categories/new",
    );
  });

  it("pages a long split list, with the filter and All covering everyone", async () => {
    const many = Array.from({ length: 12 }, (_, i) => ({
      userId: `00000000-0000-4000-8000-1000000000${String(i).padStart(2, "0")}`,
      username: `friend${String(i + 1).padStart(2, "0")}`,
      isMe: false,
    }));
    const action = vi.fn().mockResolvedValue({ ok: true });
    render(
      <ExpenseForm
        setup={setup({
          members: [{ userId: ME, username: "asha", isMe: true }, ...many],
        })}
        action={action}
      />,
    );
    await fillUntilType(/^Group expense/);

    expect(await screen.findByText("1–10 of 12")).toBeInTheDocument();
    expect(
      screen.queryByRole("checkbox", { name: "friend11" }),
    ).not.toBeInTheDocument();
    const pager = screen.getByRole("navigation", {
      name: "Participants pages",
    });
    await userEvent.click(within(pager).getByRole("button", { name: "Next" }));
    expect(
      screen.getByRole("checkbox", { name: "friend11" }),
    ).toBeInTheDocument();

    // Filtering goes back to page 1 of the matches (friend10–12 fit on one page).
    await userEvent.type(
      screen.getByRole("searchbox", { name: "Filter participants" }),
      "friend1",
    );
    expect(
      screen.getAllByRole("checkbox", { name: /^friend1\d$/ }),
    ).toHaveLength(3);
    expect(
      screen.queryByRole("navigation", { name: "Participants pages" }),
    ).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole("checkbox", { name: "All" }));
    expect(screen.getByText("12 selected")).toBeInTheDocument();
  });
});
