import { ChevronLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { PageHeader } from "@/components/shared/page-header";
import { getTrip } from "@/features/trips/queries";
import { TripDetail } from "@/features/trips/trip-detail";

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
      <PageHeader title={trip.name} />
      <TripDetail trip={trip} />
    </>
  );
}

export default function TripPage({ params }: PageProps<"/trips/[id]">) {
  return (
    <>
      <Link
        href="/trips"
        className="text-muted-foreground hover:text-foreground mb-2 -ml-2 inline-flex min-h-11 items-center gap-1 px-2 text-sm"
      >
        <ChevronLeft aria-hidden className="size-4" />
        Trips
      </Link>
      <Suspense
        fallback={<p className="text-muted-foreground text-sm">Loading…</p>}
      >
        <TripContent params={params} />
      </Suspense>
    </>
  );
}
