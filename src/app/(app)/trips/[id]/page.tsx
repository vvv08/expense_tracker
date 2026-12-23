import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { SectionPageHeading } from "@/components/shared/section-page-heading";
import { getTrip } from "@/features/trips/queries";
import { TripBackLink } from "@/features/trips/trip-back-link";
import { TripSections } from "@/features/trips/trip-sections";
import { TripSummary } from "@/features/trips/trip-summary";

export const metadata: Metadata = { title: "Trip" };

async function TripContent({
  params,
}: {
  params: PageProps<"/trips/[id]">["params"];
}) {
  const { id } = await params;
  const trip = await getTrip(id);
  if (!trip) notFound();
  return (
    <>
      <SectionPageHeading
        title={trip.name}
        drawerTitle={trip.name}
        sections={<TripSections tripId={trip.id} showTitle={false} />}
      />
      <TripSummary trip={trip} />
    </>
  );
}

export default function TripPage({ params }: PageProps<"/trips/[id]">) {
  return (
    <>
      <TripBackLink href="/trips" label="Trips" />
      <Suspense
        fallback={<p className="text-muted-foreground text-sm">Loading…</p>}
      >
        <TripContent params={params} />
      </Suspense>
    </>
  );
}
