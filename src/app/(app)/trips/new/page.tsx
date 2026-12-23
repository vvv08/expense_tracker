import type { Metadata } from "next";
import { Suspense } from "react";

import { SectionPageHeading } from "@/components/shared/section-page-heading";
import { getFriendsPanel } from "@/features/friends/queries";
import { CreateTripForm } from "@/features/trips/create-trip-form";
import { TripsSections } from "@/features/trips/trips-sections";

export const metadata: Metadata = { title: "Create trip" };

async function CreateTripContent() {
  const { friends } = await getFriendsPanel();
  return (
    <CreateTripForm
      friends={friends.map(({ userId, username }) => ({ userId, username }))}
    />
  );
}

export default function NewTripPage() {
  return (
    <>
      <SectionPageHeading
        title="Create trip"
        drawerTitle="Trips"
        sections={<TripsSections />}
      />
      <Suspense
        fallback={<p className="text-muted-foreground text-sm">Loading…</p>}
      >
        <CreateTripContent />
      </Suspense>
    </>
  );
}
