import type { Metadata } from "next";

import { ExpensePage } from "@/features/expenses/expense-page";
import { ExpenseReport } from "@/features/expenses/expense-report";
import { getExpenseReport } from "@/features/expenses/queries";

export const metadata: Metadata = { title: "Overall expense" };

export default function OverallExpensePage({
  params,
}: PageProps<"/trips/[id]/expense">) {
  return (
    <ExpensePage params={params} title="Overall expense">
      {async (setup) => {
        const report = await getExpenseReport(setup.tripId);
        if (!report) return null;
        const canRecord =
          setup.tripStatus !== "pending" && setup.members.length > 1;
        return (
          <ExpenseReport
            report={report}
            categoryHref={(categoryId) =>
              `/trips/${setup.tripId}/expense/by-category/${categoryId}`
            }
            recordPaymentHref={
              canRecord
                ? `/trips/${setup.tripId}/expense/payments/new`
                : undefined
            }
          />
        );
      }}
    </ExpensePage>
  );
}
