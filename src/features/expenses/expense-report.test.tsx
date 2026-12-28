import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { ExpenseReport } from "./expense-report";
import type { ExpenseReport as Report } from "./types";

const report: Report = {
  sharedTotal: 40000,
  myIndividualTotal: 5000,
  myTotal: 25000,
  categories: [
    { id: "cat-food", name: "Food", shared: 30000, withMine: 35000 },
    { id: "cat-travel", name: "Travel", shared: 10000, withMine: 10000 },
  ],
  participants: [
    {
      userId: "a",
      username: "asha",
      isMe: false,
      paid: 30000,
      share: 10000,
      balance: 20000,
    },
    {
      userId: "b",
      username: "bob",
      isMe: false,
      paid: 10000,
      share: 10000,
      balance: 0,
    },
    {
      userId: "c",
      username: "carol",
      isMe: true,
      paid: 0,
      share: 20000,
      balance: -20000,
    },
  ],
};

describe("ExpenseReport", () => {
  it("shows the shared total and your total including individual spends", () => {
    render(<ExpenseReport report={report} />);
    expect(screen.getByText("₹400.00")).toBeInTheDocument();
    expect(screen.getByText("₹250.00")).toBeInTheDocument();
    expect(
      screen.getByText("Your share + your individual (₹50.00)"),
    ).toBeInTheDocument();
  });

  it("splits by category with your individual spends added", () => {
    render(<ExpenseReport report={report} />);
    const food = within(screen.getByRole("region", { name: "By category" }))
      .getByText("Food")
      .closest("tr")!;
    expect(food).toHaveTextContent("₹300.00₹350.00");
  });

  it("lists everyone's paid and share, balances and suggested payments", () => {
    render(
      <ExpenseReport
        report={report}
        recordPaymentHref="/trips/t/expense/payments/new"
      />,
    );
    const people = screen.getByRole("region", { name: "By participant" });
    expect(
      within(people).getByText("carol (you)").closest("tr"),
    ).toHaveTextContent("₹0.00₹200.00");
    const balances = screen.getByRole("region", { name: "Balances" });
    expect(balances).toHaveTextContent("is owed ₹200.00");
    expect(balances).toHaveTextContent("settled");
    expect(balances).toHaveTextContent("owes ₹200.00");
    expect(
      screen.getByRole("list", { name: "Suggested payments" }),
    ).toHaveTextContent("carol pays asha ₹200.00");
    expect(
      screen.getByRole("link", { name: "Record a payment" }),
    ).toHaveAttribute("href", "/trips/t/expense/payments/new");
  });

  it("says when everyone is settled and hides the button if not allowed", () => {
    render(
      <ExpenseReport
        report={{
          ...report,
          participants: report.participants.map((p) => ({ ...p, balance: 0 })),
        }}
      />,
    );
    expect(screen.getByText("Everyone is settled up.")).toBeInTheDocument();
    expect(
      screen.queryByRole("link", { name: "Record a payment" }),
    ).not.toBeInTheDocument();
  });

  it("links each category to its details page", () => {
    render(
      <ExpenseReport
        report={report}
        categoryHref={(id) => `/trips/t/expense/by-category/${id}`}
      />,
    );
    expect(
      screen.getByRole("link", { name: "Details for Food" }),
    ).toHaveAttribute("href", "/trips/t/expense/by-category/cat-food");
    expect(
      screen.getByRole("link", { name: "Details for Travel" }),
    ).toHaveAttribute("href", "/trips/t/expense/by-category/cat-travel");
  });
});
