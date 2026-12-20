import { ChevronRight } from "lucide-react";
import Link from "next/link";

import type { TripSummary } from "./types";

export function tripCountsText(
  trip: Pick<TripSummary, "goingCount" | "pendingCount">,
) {
  const going = `${trip.goingCount} going`;
  return trip.pendingCount > 0
    ? `${going} · ${trip.pendingCount} pending`
    : going;
}

export function TripCard({ trip }: { trip: TripSummary }) {
  return (
    <li>
      <Link
        href={`/trips/${trip.id}`}
        className="hover:bg-muted/50 -mx-4 flex min-h-16 items-center gap-3 px-4 py-3"
      >
        <div className="min-w-0 flex-1">
          <p className="truncate font-medium">{trip.name}</p>
          <p className="text-muted-foreground text-sm">
            {trip.isCreator ? "Created by you" : `by ${trip.creatorUsername}`} ·{" "}
            {tripCountsText(trip)}
          </p>
        </div>
        <ChevronRight
          aria-hidden
          className="text-muted-foreground size-5 shrink-0"
        />
      </Link>
    </li>
  );
}
