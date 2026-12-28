"use client";

import { ActionError } from "@/components/shared/action-error";
import { ConfirmButton } from "@/components/shared/confirm-button";
import { useAction } from "@/lib/use-action";

import { deleteExpense } from "./actions";

type ExpenseDeleteButtonProps = {
  expenseId: string;
  description: string;
  /** Shared expenses warn that everyone in the split is told. */
  shared: boolean;
};

/** Delete with confirmation; used on My expenses and category details. */
export function ExpenseDeleteButton({
  expenseId,
  description,
  shared,
}: ExpenseDeleteButtonProps) {
  const { isPending, error, run } = useAction();
  return (
    <span className="ml-auto grid justify-items-end gap-1">
      <ConfirmButton
        title={`Delete ${description}?`}
        description={
          shared
            ? "Everyone in the split will be told it was deleted. This can't be undone."
            : "This can't be undone."
        }
        confirmLabel="Delete expense"
        cancelLabel="Keep"
        destructive
        onConfirm={() => run(() => deleteExpense(expenseId))}
        triggerProps={{
          className: "h-10 px-3 text-destructive",
          disabled: isPending,
          "aria-label": `Delete ${description}`,
        }}
      >
        Delete
      </ConfirmButton>
      <ActionError error={error} />
    </span>
  );
}
