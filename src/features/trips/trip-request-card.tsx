"use client";

import { ActionError } from "@/components/shared/action-error";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useAction } from "@/lib/use-action";

import { acceptTripInvite, rejectTripInvite } from "./actions";
import type { TripRequest } from "./types";

export function TripRequestCard({ request }: { request: TripRequest }) {
  const { isPending, error, run } = useAction();

  return (
    <li className="grid gap-3 py-4">
      <div>
        <p className="font-medium">{request.name}</p>
        <p className="text-muted-foreground text-sm">
          Invited by {request.creatorUsername}
        </p>
      </div>
      {request.participants.length > 0 ? (
        <ul aria-label="Other participants" className="flex flex-wrap gap-1.5">
          {request.participants.map((p) => (
            <li key={p.username}>
              <Badge
                variant={p.status === "accepted" ? "secondary" : "outline"}
              >
                {p.username} · {p.status === "accepted" ? "going" : "invited"}
              </Badge>
            </li>
          ))}
        </ul>
      ) : null}
      <div className="flex gap-2">
        <Button
          className="h-10 flex-1 sm:flex-none sm:px-6"
          disabled={isPending}
          aria-label={`Accept invite to ${request.name}`}
          onClick={() => run(() => acceptTripInvite(request.id))}
        >
          Accept
        </Button>
        <Button
          variant="outline"
          className="h-10 flex-1 sm:flex-none sm:px-6"
          disabled={isPending}
          aria-label={`Reject invite to ${request.name}`}
          onClick={() => run(() => rejectTripInvite(request.id))}
        >
          Reject
        </Button>
      </div>
      <ActionError error={error} />
    </li>
  );
}
