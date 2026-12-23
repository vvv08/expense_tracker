"use client";

import { ActionError } from "@/components/shared/action-error";
import { ConfirmButton } from "@/components/shared/confirm-button";
import { useAction } from "@/lib/use-action";

import { completeTrip, deleteTrip } from "./actions";
import type { TripDetail } from "./types";

function Message({ children }: { children: React.ReactNode }) {
  return (
    <p className="bg-card text-muted-foreground rounded-xl border px-4 py-6 text-center text-sm">
      {children}
    </p>
  );
}

/** Creator-only actions: mark as completed (ongoing trips) and delete (not completed). */
export function TripActions({ trip }: { trip: TripDetail }) {
  const { isPending, error, run } = useAction();

  if (!trip.isCreator) {
    return (
      <Message>
        Only {trip.creatorUsername} can complete or delete this trip.
      </Message>
    );
  }
  if (trip.status === "completed") {
    return <Message>This trip is completed. No actions available.</Message>;
  }

  return (
    <div className="grid gap-3">
      {trip.status === "ongoing" ? (
        <ConfirmButton
          title={`Mark ${trip.name} as completed?`}
          description="It moves to Completed for everyone. This can't be undone."
          confirmLabel="Mark as completed"
          onConfirm={() => run(() => completeTrip(trip.id))}
          triggerProps={{
            variant: "default",
            className: "h-12 text-base",
            disabled: isPending,
          }}
        >
          Mark as completed
        </ConfirmButton>
      ) : null}
      <ConfirmButton
        title={`Delete ${trip.name}?`}
        description="Everyone invited or going will be told the trip was deleted. This can't be undone."
        confirmLabel="Delete trip"
        cancelLabel="Keep trip"
        destructive
        onConfirm={() => run(() => deleteTrip(trip.id))}
        triggerProps={{
          className: "h-12 text-base text-destructive",
          disabled: isPending,
        }}
      >
        Delete trip
      </ConfirmButton>
      <ActionError error={error} className="text-sm" />
    </div>
  );
}
