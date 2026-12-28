"use client";

import { Badge } from "@/components/ui/badge";
import { formatDay, formatPaise } from "@/lib/money";
import { PaginatedList } from "@/components/shared/paginated-list";

import { ExpenseDeleteButton } from "./expense-delete-button";
import { KIND_LABELS } from "./schemas";
import type { MyExpense } from "./types";

type MyExpenseListProps = {
  expenses: MyExpense[];
  /** Expenses can only be deleted while the trip is ongoing. */
  canDelete: boolean;
};

export function MyExpenseList({ expenses, canDelete }: MyExpenseListProps) {
  const total = expenses.reduce((sum, e) => sum + e.amountPaise, 0);

  return (
    <div className="grid gap-3">
      <div className="bg-card flex items-baseline justify-between rounded-xl border px-4 py-3">
        <span className="text-muted-foreground text-sm">Total you entered</span>
        <span className="text-lg font-semibold">{formatPaise(total)}</span>
      </div>
      {expenses.length === 0 ? (
        <p className="bg-card text-muted-foreground rounded-xl border px-4 py-8 text-center text-sm">
          You haven&apos;t added any expenses yet.
        </p>
      ) : (
        <PaginatedList
          label="My expenses"
          className="bg-card divide-y rounded-xl border px-4"
          items={expenses.map((expense) => (
            <ExpenseRow
              key={expense.id}
              expense={expense}
              canDelete={canDelete}
            />
          ))}
        />
      )}
    </div>
  );
}

function ExpenseRow({
  expense,
  canDelete,
}: {
  expense: MyExpense;
  canDelete: boolean;
}) {
  const people =
    expense.kind === "group"
      ? ["You", ...expense.splitWith]
      : expense.kind === "on_behalf"
        ? expense.splitWith
        : [];

  return (
    <li className="grid gap-1.5 py-3">
      <div className="flex items-start gap-3">
        <div className="min-w-0 flex-1">
          <p className="font-medium">{expense.description}</p>
          <p className="text-muted-foreground text-sm">
            {expense.category} · {expense.paymentMode} ·{" "}
            {formatDay(expense.spentOn)}
          </p>
        </div>
        <span className="shrink-0 font-semibold">
          {formatPaise(expense.amountPaise)}
        </span>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <Badge variant="secondary">{KIND_LABELS[expense.kind]}</Badge>
        {people.length > 0 ? (
          <span className="text-muted-foreground text-sm">
            {expense.kind === "group" ? "Split: " : "For: "}
            {people.join(", ")}
          </span>
        ) : null}
        {canDelete ? (
          <ExpenseDeleteButton
            expenseId={expense.id}
            description={expense.description}
            shared={people.length > 0}
          />
        ) : null}
      </div>
    </li>
  );
}
