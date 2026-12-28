import { render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { CategoryExpenseList } from "./category-expense-list";
import type { CategoryDetails } from "./types";

vi.mock("./actions", () => ({
  deleteExpense: vi.fn().mockResolvedValue({ ok: true }),
}));

const details: CategoryDetails = {
  name: "Food",
  sharedTotal: 40000,
  withMine: 45000,
  expenses: [
    {
      id: "e3",
      description: "Souvenir",
      spentOn: "2026-12-26",
      amountPaise: 5000,
      kind: "individual",
      paymentMode: "Cash",
      paidBy: "carol",
      isMine: true,
      myShare: 5000,
      splitWith: ["carol"],
    },
    {
      id: "e2",
      description: "Taxi",
      spentOn: "2026-12-25",
      amountPaise: 10000,
      kind: "on_behalf",
      paymentMode: "UPI",
      paidBy: "bob",
      isMine: false,
      myShare: 0,
      splitWith: ["dev"],
    },
    {
      id: "e1",
      description: "Dinner",
      spentOn: "2026-12-24",
      amountPaise: 30000,
      kind: "group",
      paymentMode: "UPI",
      paidBy: "carol",
      isMine: true,
      myShare: 10000,
      splitWith: ["asha", "bob", "carol"],
    },
  ],
};

describe("CategoryExpenseList", () => {
  it("shows the category totals", () => {
    render(<CategoryExpenseList details={details} canDelete />);
    expect(screen.getByText("₹400.00")).toBeInTheDocument();
    expect(screen.getByText("₹450.00")).toBeInTheDocument();
  });

  it("shows each expense with payer, share, type and split", () => {
    render(<CategoryExpenseList details={details} canDelete />);
    const [souvenir, taxi, dinner] = screen.getAllByRole("listitem");
    expect(souvenir).toHaveTextContent("26 Dec 2026 · Cash · Paid by You");
    expect(
      within(souvenir!).getByText("Yours (individual)"),
    ).toBeInTheDocument();
    expect(souvenir).not.toHaveTextContent("Split:");
    expect(taxi).toHaveTextContent("Paid by bob");
    expect(taxi).toHaveTextContent("Paid on behalf of others");
    expect(taxi).toHaveTextContent("Split: dev");
    expect(taxi).toHaveTextContent("Your share ₹0.00");
    expect(dinner).toHaveTextContent("Split: asha, bob, carol");
    expect(dinner).toHaveTextContent("Your share ₹100.00");
  });

  it("offers Delete only on your own expenses, only while ongoing", () => {
    const { rerender } = render(
      <CategoryExpenseList details={details} canDelete />,
    );
    expect(
      screen.getByRole("button", { name: "Delete Souvenir" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Delete Dinner" }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Delete Taxi" }),
    ).not.toBeInTheDocument();
    rerender(<CategoryExpenseList details={details} canDelete={false} />);
    expect(
      screen.queryByRole("button", { name: /Delete/ }),
    ).not.toBeInTheDocument();
  });

  it("says when the category has no expenses", () => {
    render(
      <CategoryExpenseList
        details={{ ...details, sharedTotal: 0, withMine: 0, expenses: [] }}
        canDelete
      />,
    );
    expect(
      screen.getByText("No expenses in this category yet."),
    ).toBeInTheDocument();
  });
});
