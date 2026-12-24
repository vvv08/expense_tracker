"use client";

import { ActionError } from "@/components/shared/action-error";
import { PersonRow } from "@/components/shared/person-row";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useAction } from "@/lib/use-action";
import { PaginatedList } from "@/components/shared/paginated-list";

import { cancelTripInvite } from "./actions";
import type { ParticipantStatus, TripDetail } from "./types";

const PARTICIPANT_STATUS: Record<ParticipantStatus, string> = {
  accepted: "Going",
  invited: "Pending",
  rejected: "Rejected",
};

/** The creator and everyone invited, with the creator's Cancel invite button. */
export function TripParticipants({ trip }: { trip: TripDetail }) {
  const { isPending, error, run } = useAction();

  return (
    <section
      aria-label="Participants"
      className="bg-card rounded-xl border px-4 py-1"
    >
      <PaginatedList
        label="Participants"
        className="divide-y"
        items={[
          <PersonRow key="creator" username={trip.creatorUsername}>
            <Badge variant="secondary">Creator</Badge>
          </PersonRow>,
          ...trip.participants.map((p) => (
            <PersonRow key={p.userId} username={p.username}>
              <Badge
                variant={p.status === "rejected" ? "outline" : "secondary"}
              >
                {PARTICIPANT_STATUS[p.status]}
              </Badge>
              {trip.isCreator && p.status === "invited" ? (
                <Button
                  variant="outline"
                  className="h-10 px-3"
                  disabled={isPending}
                  aria-label={`Cancel invite for ${p.username}`}
                  onClick={() => run(() => cancelTripInvite(trip.id, p.userId))}
                >
                  Cancel invite
                </Button>
              ) : null}
            </PersonRow>
          )),
        ]}
      />
      {trip.participants.length === 0 ? (
        <p className="text-muted-foreground pb-3 text-sm">
          Just you on this trip.
        </p>
      ) : null}
      <ActionError error={error} className="pb-3 text-sm" />
    </section>
  );
}
