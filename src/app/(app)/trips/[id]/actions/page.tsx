import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { SectionPageHeading } from "@/components/shared/section-page-heading";
import { getTrip } from "@/features/trips/queries";
import { TripActions } from "@/features/trips/trip-actions";
import { TripBackLink } from "@/features/trips/trip-back-link";
import { TripSections } from "@/features/trips/trip-sections";

export const metadata: Metadata = { title: "Trip actions" };

async function ActionsContent({
  params,
}: {
  params: PageProps<"/trips/[id]/actions">["params"];
}) {
  const { id } = await params;
  const trip = await getTrip(id);
  if (!trip) notFound();
  return (
    <>
      <TripBackLink href={`/trips/${trip.id}`} label={trip.name} />
      <SectionPageHeading
        title="Trip actions"
        drawerTitle={trip.name}
        sections={<TripSections tripId={trip.id} showTitle={false} />}
      />
      <TripActions trip={trip} />
    </>
  );
}

export default function TripActionsPage({
  params,
}: PageProps<"/trips/[id]/actions">) {
  return (
    <Suspense
      fallback={<p className="text-muted-foreground text-sm">Loading…</p>}
    >
      <ActionsContent params={params} />
    </Suspense>
  );
}
