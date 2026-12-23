import type { Metadata } from "next";
import { Suspense } from "react";

import { SectionPageHeading } from "@/components/shared/section-page-heading";
import { getMyTrips } from "@/features/trips/queries";
import { TripList } from "@/features/trips/trip-lists";
import { TripsSections } from "@/features/trips/trips-sections";

export const metadata: Metadata = { title: "Participation pending" };

async function Trips() {
  const trips = await getMyTrips();
  return (
    <TripList
      trips={trips.pending}
      empty="No trips waiting for people to respond."
    />
  );
}

export default function Page() {
  return (
    <>
      <SectionPageHeading
        title="Participation pending"
        drawerTitle="Trips"
        sections={<TripsSections />}
      />
      <Suspense
        fallback={<p className="text-muted-foreground text-sm">Loading…</p>}
      >
        <Trips />
      </Suspense>
    </>
  );
}
