import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { SectionPageHeading } from "@/components/shared/section-page-heading";
import { getTrip } from "@/features/trips/queries";
import { TripBackLink } from "@/features/trips/trip-back-link";
import { TripSections } from "@/features/trips/trip-sections";
import { TripParticipants } from "@/features/trips/trip-participants";

export const metadata: Metadata = { title: "Participants" };

async function ParticipantsContent({
  params,
}: {
  params: PageProps<"/trips/[id]/participants">["params"];
}) {
  const { id } = await params;
  const trip = await getTrip(id);
  if (!trip) notFound();
  return (
    <>
      <TripBackLink href={`/trips/${trip.id}`} label={trip.name} />
      <SectionPageHeading
        title="Participants"
        drawerTitle={trip.name}
        sections={<TripSections tripId={trip.id} showTitle={false} />}
      />
      <TripParticipants trip={trip} />
    </>
  );
}

export default function TripParticipantsPage({
  params,
}: PageProps<"/trips/[id]/participants">) {
  return (
    <Suspense
      fallback={<p className="text-muted-foreground text-sm">Loading…</p>}
    >
      <ParticipantsContent params={params} />
    </Suspense>
  );
}
