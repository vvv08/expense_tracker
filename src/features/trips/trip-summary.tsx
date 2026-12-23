import { Badge } from "@/components/ui/badge";

import type { TripDetail, TripStatus } from "./types";

const TRIP_STATUS: Record<TripStatus, string> = {
  pending: "Participation pending",
  ongoing: "Ongoing",
  completed: "Completed",
};

/** Status badge and who created the trip. */
export function TripSummary({ trip }: { trip: TripDetail }) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <Badge variant={trip.status === "ongoing" ? "default" : "secondary"}>
        {TRIP_STATUS[trip.status]}
      </Badge>
      <span className="text-muted-foreground text-sm">
        Created by {trip.isCreator ? "you" : trip.creatorUsername}
      </span>
    </div>
  );
}
