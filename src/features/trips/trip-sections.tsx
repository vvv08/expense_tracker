import { SectionNav } from "@/components/shared/section-nav";

import { getTrip } from "./queries";

/** One trip's sections: Overview, Participants, Trip actions. Nothing if the trip isn't visible. */
export async function TripSections({
  tripId,
  showTitle = true,
}: {
  tripId: string;
  showTitle?: boolean;
}) {
  const trip = await getTrip(tripId);
  if (!trip) return null;
  return (
    <SectionNav
      label="Trip sections"
      title={showTitle ? trip.name : undefined}
      items={[
        { href: `/trips/${trip.id}`, label: "Overview" },
        { href: `/trips/${trip.id}/participants`, label: "Participants" },
        {
          href: `/trips/${trip.id}/expense`,
          label: "Expense",
          match: "prefix",
        },
        { href: `/trips/${trip.id}/actions`, label: "Trip actions" },
      ]}
    />
  );
}
