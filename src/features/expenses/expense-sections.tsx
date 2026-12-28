import { SectionNav } from "@/components/shared/section-nav";

import { getExpenseSetup } from "./queries";

/** The Expense level: back to the trip, then its four sections. */
export async function ExpenseSections({
  tripId,
  showTitle = true,
}: {
  tripId: string;
  showTitle?: boolean;
}) {
  const setup = await getExpenseSetup(tripId);
  if (!setup) return null;
  const base = `/trips/${tripId}/expense`;
  return (
    <SectionNav
      label="Expense sections"
      title={showTitle ? "Expense" : undefined}
      items={[
        { href: `/trips/${tripId}`, label: `‹ ${setup.tripName}` },
        { href: `${base}/categories`, label: "Categories", match: "prefix" },
        {
          href: `${base}/payment-modes`,
          label: "Payment modes",
          match: "prefix",
        },
        { href: `${base}/mine`, label: "My expenses", match: "prefix" },
        {
          href: base,
          label: "Overall expense",
          activeOn: [`${base}/by-category`],
        },
      ]}
    />
  );
}
