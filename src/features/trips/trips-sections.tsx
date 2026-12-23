import { SectionNav } from "@/components/shared/section-nav";

import { getMyTrips, getTripRequests } from "./queries";

/** Create trip, Ongoing, Participation pending, Trip requests, Completed, with counts. */
export async function TripsSections() {
  const [trips, requests] = await Promise.all([
    getMyTrips(),
    getTripRequests(),
  ]);
  return (
    <SectionNav
      label="Trips sections"
      items={[
        { href: "/trips/new", label: "Create trip" },
        { href: "/trips", label: "Ongoing", count: trips.ongoing.length },
        {
          href: "/trips/pending",
          label: "Participation pending",
          count: trips.pending.length,
        },
        {
          href: "/trips/requests",
          label: "Trip requests",
          count: requests.length,
        },
        {
          href: "/trips/completed",
          label: "Completed",
          count: trips.completed.length,
        },
      ]}
    />
  );
}
