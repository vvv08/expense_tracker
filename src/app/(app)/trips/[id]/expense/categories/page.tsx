import type { Metadata } from "next";

import {
  ActionLink,
  ExpensePage,
  NotAllowed,
  SETUP_NOT_COMPLETED,
} from "@/features/expenses/expense-page";
import { NamedList } from "@/features/expenses/named-list";

export const metadata: Metadata = { title: "Categories" };

export default function Page({
  params,
}: PageProps<"/trips/[id]/expense/categories">) {
  return (
    <ExpensePage params={params} title="Categories">
      {(setup) => (
        <>
          {setup.tripStatus === "completed" ? (
            <NotAllowed>{SETUP_NOT_COMPLETED}</NotAllowed>
          ) : (
            <ActionLink href={`/trips/${setup.tripId}/expense/categories/new`}>
              Add category
            </ActionLink>
          )}
          <NamedList
            label="Categories"
            items={setup.categories}
            empty="No categories yet."
          />
        </>
      )}
    </ExpensePage>
  );
}
