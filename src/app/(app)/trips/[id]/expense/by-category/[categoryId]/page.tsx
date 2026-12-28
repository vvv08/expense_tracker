import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { CategoryExpenseList } from "@/features/expenses/category-expense-list";
import { ExpensePage } from "@/features/expenses/expense-page";
import { getCategoryExpenses } from "@/features/expenses/queries";

export const metadata: Metadata = { title: "Category details" };

export default function CategoryDetailsPage({
  params,
}: PageProps<"/trips/[id]/expense/by-category/[categoryId]">) {
  return (
    <ExpensePage
      params={params}
      title={async (setup) => {
        const { categoryId } = await params;
        return (
          setup.categories.find((c) => c.id === categoryId)?.name ?? "Category"
        );
      }}
      back={{ href: (id) => `/trips/${id}/expense`, label: "Overall expense" }}
    >
      {async (setup) => {
        const { categoryId } = await params;
        const details = await getCategoryExpenses(setup.tripId, categoryId);
        if (!details) notFound();
        return (
          <CategoryExpenseList
            details={details}
            canDelete={setup.tripStatus === "ongoing"}
          />
        );
      }}
    </ExpensePage>
  );
}
