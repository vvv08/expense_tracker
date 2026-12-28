import { PaginatedList } from "@/components/shared/paginated-list";
import { Badge } from "@/components/ui/badge";
import { formatDay, formatPaise } from "@/lib/money";

import { ExpenseDeleteButton } from "./expense-delete-button";
import { KIND_LABELS } from "./schemas";
import type { CategoryDetails } from "./types";

type CategoryExpenseListProps = {
  details: CategoryDetails;
  /** Your own expenses can be deleted while the trip is ongoing. */
  canDelete: boolean;
};

/** A category's shared expenses plus your own individual ones, newest first. */
export function CategoryExpenseList({
  details,
  canDelete,
}: CategoryExpenseListProps) {
  return (
    <div className="grid gap-4">
      <div className="grid grid-cols-2 gap-3">
        <div className="bg-card rounded-xl border px-4 py-3">
          <p className="text-muted-foreground text-xs">Shared</p>
          <p className="text-lg font-semibold">
            {formatPaise(details.sharedTotal)}
          </p>
        </div>
        <div className="bg-card rounded-xl border px-4 py-3">
          <p className="text-muted-foreground text-xs">Incl. yours</p>
          <p className="text-lg font-semibold">
            {formatPaise(details.withMine)}
          </p>
        </div>
      </div>

      {details.expenses.length === 0 ? (
        <p className="bg-card text-muted-foreground rounded-xl border px-4 py-8 text-center text-sm">
          No expenses in this category yet.
        </p>
      ) : (
        <PaginatedList
          label={details.name}
          className="bg-card divide-y rounded-xl border px-4"
          items={details.expenses.map((e) => (
            <li key={e.id} className="grid gap-1.5 py-3">
              <div className="flex items-start gap-3">
                <div className="min-w-0 flex-1">
                  <p className="font-medium">{e.description}</p>
                  <p className="text-muted-foreground text-sm">
                    {formatDay(e.spentOn)} · {e.paymentMode} · Paid by{" "}
                    {e.isMine ? "You" : e.paidBy}
                  </p>
                </div>
                <span className="shrink-0 font-semibold">
                  {formatPaise(e.amountPaise)}
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-2 text-sm">
                <Badge
                  variant={e.kind === "individual" ? "default" : "secondary"}
                >
                  {e.kind === "individual"
                    ? "Yours (individual)"
                    : KIND_LABELS[e.kind]}
                </Badge>
                {e.kind !== "individual" ? (
                  <span className="text-muted-foreground">
                    Split: {e.splitWith.join(", ")}
                  </span>
                ) : null}
                <span>Your share {formatPaise(e.myShare)}</span>
                {canDelete && e.isMine ? (
                  <ExpenseDeleteButton
                    expenseId={e.id}
                    description={e.description}
                    shared={e.kind !== "individual"}
                  />
                ) : null}
              </div>
            </li>
          ))}
        />
      )}
    </div>
  );
}
