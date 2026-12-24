import { Suspense } from "react";

import { ExpenseSections } from "@/features/expenses/expense-sections";
import { FriendsSections } from "@/features/friends/friends-sections";
import { TripSections } from "@/features/trips/trip-sections";
import { TripsSections } from "@/features/trips/trips-sections";

// Slot pages for the desktop sidebar. Each route under @sections re-exports one of these.

export function FriendsSlot() {
  return (
    <Suspense fallback={null}>
      <FriendsSections />
    </Suspense>
  );
}

export function TripsSlot() {
  return (
    <Suspense fallback={null}>
      <TripsSections />
    </Suspense>
  );
}

async function TripSectionsFromParams({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <TripSections tripId={id} />;
}

/** Inside one trip: only that trip's sections. */
export function TripSlot({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={null}>
      <TripSectionsFromParams params={params} />
    </Suspense>
  );
}

async function ExpenseSectionsFromParams({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <ExpenseSections tripId={id} />;
}

/** Inside a trip's Expense area: the Expense level. */
export function ExpenseSlot({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={null}>
      <ExpenseSectionsFromParams params={params} />
    </Suspense>
  );
}
