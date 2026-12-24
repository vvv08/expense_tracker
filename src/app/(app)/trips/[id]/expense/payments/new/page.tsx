import type { Metadata } from "next";

import { recordSettlement } from "@/features/expenses/actions";
import { ExpensePage, NotAllowed } from "@/features/expenses/expense-page";
import { SettlementForm } from "@/features/expenses/settlement-form";

export const metadata: Metadata = { title: "Record a payment" };

export default function RecordPaymentPage({
  params,
}: PageProps<"/trips/[id]/expense/payments/new">) {
  return (
    <ExpensePage
      params={params}
      title="Record a payment"
      back={{ href: (id) => `/trips/${id}/expense`, label: "Overall expense" }}
    >
      {(setup) =>
        setup.tripStatus === "pending" ? (
          <NotAllowed>
            Payments can be recorded once the trip is ongoing.
          </NotAllowed>
        ) : (
          <SettlementForm
            others={setup.members.filter((m) => !m.isMe)}
            action={recordSettlement.bind(null, setup.tripId)}
          />
        )
      }
    </ExpensePage>
  );
}
