"use client";

import { ActionError } from "@/components/shared/action-error";
import { ConfirmButton } from "@/components/shared/confirm-button";
import { PersonRow } from "@/components/shared/person-row";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useAction } from "@/lib/use-action";

import { cancelTripInvite, completeTrip, deleteTrip } from "./actions";
import type {
  ParticipantStatus,
  TripDetail as Trip,
  TripStatus,
} from "./types";

const TRIP_STATUS: Record<TripStatus, string> = {
  pending: "Participation pending",
  ongoing: "Ongoing",
  completed: "Completed",
};

const PARTICIPANT_STATUS: Record<ParticipantStatus, string> = {
  accepted: "Going",
  invited: "Pending",
  rejected: "Rejected",
};

export function TripDetail({ trip }: { trip: Trip }) {
  const { isPending, error, run } = useAction();
  const canDelete = trip.isCreator && trip.status !== "completed";
  const canComplete = trip.isCreator && trip.status === "ongoing";

  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap items-center gap-2">
        <Badge variant={trip.status === "ongoing" ? "default" : "secondary"}>
          {TRIP_STATUS[trip.status]}
        </Badge>
        <span className="text-muted-foreground text-sm">
          Created by {trip.isCreator ? "you" : trip.creatorUsername}
        </span>
      </div>

      <section
        aria-labelledby="participants-heading"
        className="bg-card rounded-xl border px-4 py-3"
      >
        <h2
          id="participants-heading"
          className="text-muted-foreground text-sm font-medium"
        >
          Participants
        </h2>
        <ul className="divide-y">
          <PersonRow username={trip.creatorUsername}>
            <Badge variant="secondary">Creator</Badge>
          </PersonRow>
          {trip.participants.map((p) => (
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
          ))}
        </ul>
        {trip.participants.length === 0 ? (
          <p className="text-muted-foreground pb-2 text-sm">
            Just you on this trip.
          </p>
        ) : null}
      </section>

      {canComplete || canDelete ? (
        <div className="grid gap-2 sm:flex">
          {canComplete ? (
            <ConfirmButton
              title={`Mark ${trip.name} as completed?`}
              description="It moves to Completed for everyone. This can't be undone."
              confirmLabel="Mark as completed"
              onConfirm={() => run(() => completeTrip(trip.id))}
              triggerProps={{
                variant: "default",
                className: "h-11",
                disabled: isPending,
              }}
            >
              Mark as completed
            </ConfirmButton>
          ) : null}
          {canDelete ? (
            <ConfirmButton
              title={`Delete ${trip.name}?`}
              description="Everyone invited or going will be told the trip was deleted. This can't be undone."
              confirmLabel="Delete trip"
              cancelLabel="Keep trip"
              destructive
              onConfirm={() => run(() => deleteTrip(trip.id))}
              triggerProps={{
                className: "h-11 text-destructive",
                disabled: isPending,
              }}
            >
              Delete trip
            </ConfirmButton>
          ) : null}
        </div>
      ) : null}
      <ActionError error={error} className="text-sm" />
    </div>
  );
}
