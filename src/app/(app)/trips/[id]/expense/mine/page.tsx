import type { Metadata } from "next";

import {
  ActionLink,
  EXPENSES_ONLY_ONGOING,
  ExpensePage,
  NotAllowed,
} from "@/features/expenses/expense-page";
import { MyExpenseList } from "@/features/expenses/my-expense-list";
import { getMyExpenses } from "@/features/expenses/queries";

export const metadata: Metadata = { title: "My expenses" };

export default function MyExpensesPage({
  params,
}: PageProps<"/trips/[id]/expense/mine">) {
  return (
    <ExpensePage params={params} title="My expenses">
      {async (setup) => {
        const expenses = await getMyExpenses(setup.tripId);
        const ongoing = setup.tripStatus === "ongoing";
        return (
          <>
            {ongoing ? (
              <ActionLink href={`/trips/${setup.tripId}/expense/mine/new`}>
                Add expense
              </ActionLink>
            ) : (
              <NotAllowed>{EXPENSES_ONLY_ONGOING}</NotAllowed>
            )}
            <MyExpenseList expenses={expenses} canDelete={ongoing} />
          </>
        );
      }}
    </ExpensePage>
  );
}
