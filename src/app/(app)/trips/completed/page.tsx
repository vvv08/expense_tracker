import type { Metadata } from "next";
import { Suspense } from "react";

import { SectionPageHeading } from "@/components/shared/section-page-heading";
import { getMyTrips } from "@/features/trips/queries";
import { TripList } from "@/features/trips/trip-lists";
import { TripsSections } from "@/features/trips/trips-sections";

export const metadata: Metadata = { title: "Completed" };

async function Trips() {
  const trips = await getMyTrips();
  return <TripList trips={trips.completed} empty="No completed trips yet." />;
}

export default function Page() {
  return (
    <>
      <SectionPageHeading
        title="Completed"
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
