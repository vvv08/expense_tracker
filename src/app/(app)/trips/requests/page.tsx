import type { Metadata } from "next";
import { Suspense } from "react";

import { SectionPageHeading } from "@/components/shared/section-page-heading";
import { getTripRequests } from "@/features/trips/queries";
import { TripRequestList } from "@/features/trips/trip-lists";
import { TripsSections } from "@/features/trips/trips-sections";

export const metadata: Metadata = { title: "Trip requests" };

async function Requests() {
  return <TripRequestList requests={await getTripRequests()} />;
}

export default function TripRequestsPage() {
  return (
    <>
      <SectionPageHeading
        title="Trip requests"
        drawerTitle="Trips"
        sections={<TripsSections />}
      />
      <Suspense
        fallback={<p className="text-muted-foreground text-sm">Loading…</p>}
      >
        <Requests />
      </Suspense>
    </>
  );
}
