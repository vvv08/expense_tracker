import { PaginatedList } from "@/components/shared/paginated-list";

import { TripCard } from "./trip-card";
import { TripRequestCard } from "./trip-request-card";
import type { TripRequest, TripSummary } from "./types";

function Empty({ children }: { children: React.ReactNode }) {
  return (
    <p className="bg-card text-muted-foreground rounded-xl border px-4 py-8 text-center text-sm">
      {children}
    </p>
  );
}

export function TripList({
  trips,
  empty,
}: {
  trips: TripSummary[];
  empty: string;
}) {
  if (trips.length === 0) return <Empty>{empty}</Empty>;
  return (
    <PaginatedList
      label="Trips"
      className="bg-card divide-y rounded-xl border px-4"
      items={trips.map((trip) => (
        <TripCard key={trip.id} trip={trip} />
      ))}
    />
  );
}

export function TripRequestList({ requests }: { requests: TripRequest[] }) {
  if (requests.length === 0) return <Empty>No trip requests.</Empty>;
  return (
    <PaginatedList
      label="Trip requests"
      className="bg-card divide-y rounded-xl border px-4"
      items={requests.map((request) => (
        <TripRequestCard key={request.id} request={request} />
      ))}
    />
  );
}
