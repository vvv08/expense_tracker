import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense, type ReactNode } from "react";

import { SectionPageHeading } from "@/components/shared/section-page-heading";
import { buttonVariants } from "@/components/ui/button";
import { TripBackLink } from "@/features/trips/trip-back-link";
import { cn } from "@/lib/utils";

import { ExpenseSections } from "./expense-sections";
import { getExpenseSetup } from "./queries";
import type { ExpenseSetup } from "./types";

type ExpensePageProps = {
  params: Promise<{ id: string }>;
  /** Page heading; a function when it depends on the trip's data (e.g. a category name). */
  title: string | ((setup: ExpenseSetup) => string | Promise<string>);
  /** Defaults to "‹ {trip name}" back to the trip. */
  back?: { href: (tripId: string) => string; label: string };
  children: (setup: ExpenseSetup) => ReactNode | Promise<ReactNode>;
};

async function Content({ params, title, back, children }: ExpensePageProps) {
  const { id } = await params;
  const setup = await getExpenseSetup(id);
  if (!setup) notFound();
  const heading = typeof title === "function" ? await title(setup) : title;
  return (
    <>
      <TripBackLink
        href={back ? back.href(setup.tripId) : `/trips/${setup.tripId}`}
        label={back ? back.label : setup.tripName}
      />
      <SectionPageHeading
        title={heading}
        drawerTitle="Expense"
        sections={<ExpenseSections tripId={setup.tripId} showTitle={false} />}
      />
      {await children(setup)}
    </>
  );
}

/** Frame shared by every Expense page: back link, heading with the sections drawer, content. */
export function ExpensePage(props: ExpensePageProps) {
  return (
    <Suspense
      fallback={<p className="text-muted-foreground text-sm">Loading…</p>}
    >
      <Content {...props} />
    </Suspense>
  );
}

/** Full-width link button used for "Add category", "Add expense" and so on. */
export function ActionLink({
  href,
  children,
}: {
  href: string;
  children: ReactNode;
}) {
  return (
    <Link
      href={href}
      className={cn(
        buttonVariants(),
        "mb-4 h-11 w-full text-base sm:w-auto sm:px-6",
      )}
    >
      {children}
    </Link>
  );
}

/** Shown in place of an add button or wizard when the trip's status doesn't allow it. */
export function NotAllowed({ children }: { children: ReactNode }) {
  return (
    <p className="bg-card text-muted-foreground mb-4 rounded-xl border px-4 py-3 text-sm">
      {children}
    </p>
  );
}

export const EXPENSES_ONLY_ONGOING =
  "Expenses can only be added while the trip is ongoing.";
export const SETUP_NOT_COMPLETED =
  "This trip is completed, so nothing new can be added.";
