import type { Metadata } from "next";

import { createExpense } from "@/features/expenses/actions";
import { ExpenseForm } from "@/features/expenses/expense-form";
import {
  EXPENSES_ONLY_ONGOING,
  ExpensePage,
  NotAllowed,
} from "@/features/expenses/expense-page";

export const metadata: Metadata = { title: "Add expense" };

export default function AddExpensePage({
  params,
}: PageProps<"/trips/[id]/expense/mine/new">) {
  return (
    <ExpensePage
      params={params}
      title="Add expense"
      back={{ href: (id) => `/trips/${id}/expense/mine`, label: "My expenses" }}
    >
      {(setup) =>
        setup.tripStatus !== "ongoing" ? (
          <NotAllowed>{EXPENSES_ONLY_ONGOING}</NotAllowed>
        ) : (
          <ExpenseForm
            setup={setup}
            action={createExpense.bind(null, setup.tripId)}
          />
        )
      }
    </ExpensePage>
  );
}
