import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { PageHeader } from "@/components/shared/page-header";
import { getTrip } from "@/features/trips/queries";
import { TripActions } from "@/features/trips/trip-actions";
import { TripBackLink } from "@/features/trips/trip-back-link";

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
      <PageHeader title="Trip actions" />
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
