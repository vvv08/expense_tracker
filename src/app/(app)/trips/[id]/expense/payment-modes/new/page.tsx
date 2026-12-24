import type { Metadata } from "next";

import { createPaymentMode } from "@/features/expenses/actions";
import {
  ExpensePage,
  NotAllowed,
  SETUP_NOT_COMPLETED,
} from "@/features/expenses/expense-page";
import { NameForm } from "@/features/expenses/name-form";

export const metadata: Metadata = { title: "Add payment mode" };

export default function Page({
  params,
}: PageProps<"/trips/[id]/expense/payment-modes/new">) {
  return (
    <ExpensePage
      params={params}
      title="Add payment mode"
      back={{
        href: (id) => `/trips/${id}/expense/payment-modes`,
        label: "Payment modes",
      }}
    >
      {(setup) =>
        setup.tripStatus === "completed" ? (
          <NotAllowed>{SETUP_NOT_COMPLETED}</NotAllowed>
        ) : (
          <NameForm
            question="What's the payment mode called?"
            label="Payment mode name"
            placeholder="e.g. UPI"
            submitLabel="Add payment mode"
            action={createPaymentMode.bind(null, setup.tripId)}
          />
        )
      }
    </ExpensePage>
  );
}
