import type { Metadata } from "next";

import {
  ActionLink,
  ExpensePage,
  NotAllowed,
  SETUP_NOT_COMPLETED,
} from "@/features/expenses/expense-page";
import { NamedList } from "@/features/expenses/named-list";

export const metadata: Metadata = { title: "Payment modes" };

export default function Page({
  params,
}: PageProps<"/trips/[id]/expense/payment-modes">) {
  return (
    <ExpensePage params={params} title="Payment modes">
      {(setup) => (
        <>
          {setup.tripStatus === "completed" ? (
            <NotAllowed>{SETUP_NOT_COMPLETED}</NotAllowed>
          ) : (
            <ActionLink
              href={`/trips/${setup.tripId}/expense/payment-modes/new`}
            >
              Add payment mode
            </ActionLink>
          )}
          <NamedList
            label="Payment modes"
            items={setup.paymentModes}
            empty="No payment modes yet."
          />
        </>
      )}
    </ExpensePage>
  );
}
