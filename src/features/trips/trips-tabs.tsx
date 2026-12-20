"use client";

import type { ReactNode } from "react";

import { UrlTabs } from "@/components/shared/url-tabs";

import { parseTripsTab } from "./schemas";
import { TripCard } from "./trip-card";
import { TripRequestCard } from "./trip-request-card";
import type { MyTrips, TripRequest, TripSummary } from "./types";

type TripsTabsProps = {
  trips: MyTrips;
  requests: TripRequest[];
};

export function TripsTabs({ trips, requests }: TripsTabsProps) {
  return (
    <UrlTabs
      parse={parseTripsTab}
      tabs={[
        {
          value: "ongoing",
          label: "Ongoing",
          count: trips.ongoing.length,
          content: <TripList trips={trips.ongoing} empty="No ongoing trips." />,
        },
        {
          value: "pending",
          label: "Participation pending",
          count: trips.pending.length,
          content: (
            <TripList
              trips={trips.pending}
              empty="No trips waiting for people to respond."
            />
          ),
        },
        {
          value: "requests",
          label: "Trip requests",
          count: requests.length,
          highlight: true,
          content:
            requests.length === 0 ? (
              <Empty>No trip requests.</Empty>
            ) : (
              <ul className="divide-y">
                {requests.map((request) => (
                  <TripRequestCard key={request.id} request={request} />
                ))}
              </ul>
            ),
        },
        {
          value: "completed",
          label: "Completed",
          count: trips.completed.length,
          content: (
            <TripList trips={trips.completed} empty="No completed trips yet." />
          ),
        },
      ]}
    />
  );
}

function TripList({ trips, empty }: { trips: TripSummary[]; empty: string }) {
  if (trips.length === 0) return <Empty>{empty}</Empty>;
  return (
    <ul className="divide-y">
      {trips.map((trip) => (
        <TripCard key={trip.id} trip={trip} />
      ))}
    </ul>
  );
}

function Empty({ children }: { children: ReactNode }) {
  return (
    <p className="text-muted-foreground py-8 text-center text-sm">{children}</p>
  );
}
