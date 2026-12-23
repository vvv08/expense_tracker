import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { PageHeader } from "@/components/shared/page-header";
import { getTrip } from "@/features/trips/queries";
import { TripBackLink } from "@/features/trips/trip-back-link";
import { tripCountsText } from "@/features/trips/trip-card";
import { TripSectionLink } from "@/features/trips/trip-section-link";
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

  const counts = tripCountsText({
    goingCount:
      trip.participants.filter((p) => p.status === "accepted").length + 1,
    pendingCount: trip.participants.filter((p) => p.status === "invited")
      .length,
  });

  return (
    <>
      <PageHeader title={trip.name} />
      <div className="grid gap-4">
        <TripSummary trip={trip} />
        <ul className="bg-card divide-y overflow-hidden rounded-xl border">
          <TripSectionLink
            href={`/trips/${trip.id}/participants`}
            title="Participants"
            subtitle={counts}
          />
          <TripSectionLink
            href={`/trips/${trip.id}/actions`}
            title="Trip actions"
          />
        </ul>
      </div>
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
