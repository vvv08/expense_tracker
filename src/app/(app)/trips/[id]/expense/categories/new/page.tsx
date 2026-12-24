import type { Metadata } from "next";

import { createCategory } from "@/features/expenses/actions";
import {
  ExpensePage,
  NotAllowed,
  SETUP_NOT_COMPLETED,
} from "@/features/expenses/expense-page";
import { NameForm } from "@/features/expenses/name-form";

export const metadata: Metadata = { title: "Add category" };

export default function Page({
  params,
}: PageProps<"/trips/[id]/expense/categories/new">) {
  return (
    <ExpensePage
      params={params}
      title="Add category"
      back={{
        href: (id) => `/trips/${id}/expense/categories`,
        label: "Categories",
      }}
    >
      {(setup) =>
        setup.tripStatus === "completed" ? (
          <NotAllowed>{SETUP_NOT_COMPLETED}</NotAllowed>
        ) : (
          <NameForm
            question="What's the category called?"
            label="Category name"
            placeholder="e.g. Food"
            submitLabel="Add category"
            action={createCategory.bind(null, setup.tripId)}
          />
        )
      }
    </ExpensePage>
  );
}
