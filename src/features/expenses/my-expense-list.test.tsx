import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import * as actions from "./actions";
import { MyExpenseList } from "./my-expense-list";
import type { MyExpense } from "./types";

vi.mock("./actions", () => ({
  deleteExpense: vi.fn().mockResolvedValue({ ok: true }),
}));

const expenses: MyExpense[] = [
  {
    id: "e1",
    description: "Dinner",
    amountPaise: 30000,
    kind: "group",
    spentOn: "2026-12-24",
    category: "Food",
    paymentMode: "UPI",
    splitWith: ["bob", "carol"],
  },
  {
    id: "e2",
    description: "Taxi",
    amountPaise: 10000,
    kind: "on_behalf",
    spentOn: "2026-12-23",
    category: "Travel",
    paymentMode: "Cash",
    splitWith: ["carol"],
  },
  {
    id: "e3",
    description: "Souvenir",
    amountPaise: 5050,
    kind: "individual",
    spentOn: "2026-12-22",
    category: "Shopping",
    paymentMode: "Card",
    splitWith: [],
  },
];

describe("MyExpenseList", () => {
  it("shows the total and each expense's details", () => {
    render(<MyExpenseList expenses={expenses} canDelete />);
    expect(screen.getByText("₹450.50")).toBeInTheDocument();
    const rows = screen.getAllByRole("listitem");
    expect(rows[0]).toHaveTextContent("Dinner");
    expect(rows[0]).toHaveTextContent("Food · UPI · 24 Dec 2026");
    expect(rows[0]).toHaveTextContent("Split: You, bob, carol");
    expect(rows[1]).toHaveTextContent("For: carol");
    expect(within(rows[2]!).getByText("Individual")).toBeInTheDocument();
  });

  it("deletes after confirming", async () => {
    render(<MyExpenseList expenses={expenses} canDelete />);
    await userEvent.click(
      screen.getByRole("button", { name: "Delete Dinner" }),
    );
    expect(actions.deleteExpense).not.toHaveBeenCalled();
    await userEvent.click(
      await screen.findByRole("button", { name: "Delete expense" }),
    );
    expect(actions.deleteExpense).toHaveBeenCalledWith("e1");
  });

  it("hides Delete when the trip isn't ongoing", () => {
    render(<MyExpenseList expenses={expenses} canDelete={false} />);
    expect(
      screen.queryByRole("button", { name: /Delete/ }),
    ).not.toBeInTheDocument();
  });

  it("totals every expense even when the list is paged", () => {
    const many: MyExpense[] = Array.from({ length: 12 }, (_, i) => ({
      ...expenses[2]!,
      id: `m${i}`,
      description: `Snack ${i + 1}`,
      amountPaise: 1000,
    }));
    render(<MyExpenseList expenses={many} canDelete={false} />);
    expect(screen.getByText("₹120.00")).toBeInTheDocument();
    expect(screen.getAllByRole("listitem")).toHaveLength(10);
    expect(screen.getByText("1–10 of 12")).toBeInTheDocument();
  });
});
