import { Plus } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { PageHeader } from "@/components/shared/page-header";
import { buttonVariants } from "@/components/ui/button";
import { getMyTrips, getTripRequests } from "@/features/trips/queries";
import { TripsTabs } from "@/features/trips/trips-tabs";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Trips" };

async function TripsContent() {
  const [trips, requests] = await Promise.all([
    getMyTrips(),
    getTripRequests(),
  ]);
  return <TripsTabs trips={trips} requests={requests} />;
}

export default function TripsPage() {
  return (
    <>
      <div className="flex items-start justify-between gap-4">
        <PageHeader title="Trips" />
        <Link
          href="/trips/new"
          className={cn(buttonVariants(), "h-11 px-4 text-base")}
        >
          <Plus aria-hidden />
          Create trip
        </Link>
      </div>
      <Suspense
        fallback={<p className="text-muted-foreground text-sm">Loading…</p>}
      >
        <TripsContent />
      </Suspense>
    </>
  );
}
