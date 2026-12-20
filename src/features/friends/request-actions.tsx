"use client";

import { ActionError } from "@/components/shared/action-error";
import { ConfirmButton } from "@/components/shared/confirm-button";
import { Button } from "@/components/ui/button";
import { useAction } from "@/lib/use-action";

import * as actions from "./actions";
import type { Relationship } from "./types";

const touch = "h-10 px-4 text-sm";

type RequestActionsProps = {
  username: string;
  userId: string;
  relationship: Relationship;
  requestId?: string;
  /** Called after an action succeeds. */
  onDone?: () => void;
};

/** The buttons that fit how the signed-in user is related to this user. */
export function RequestActions({
  username,
  userId,
  relationship,
  requestId,
  onDone,
}: RequestActionsProps) {
  const { isPending, error, run } = useAction(onDone);

  let buttons;
  if (relationship === "none") {
    buttons = (
      <Button
        className={touch}
        disabled={isPending}
        onClick={() => run(() => actions.sendRequest(userId))}
      >
        Add friend
      </Button>
    );
  } else if (relationship === "request_sent" && requestId) {
    buttons = (
      <Button
        variant="outline"
        className={touch}
        disabled={isPending}
        aria-label={`Cancel request to ${username}`}
        onClick={() => run(() => actions.cancelRequest(requestId))}
      >
        Cancel
      </Button>
    );
  } else if (relationship === "request_received" && requestId) {
    buttons = (
      <>
        <Button
          className={touch}
          disabled={isPending}
          aria-label={`Accept request from ${username}`}
          onClick={() => run(() => actions.acceptRequest(requestId))}
        >
          Accept
        </Button>
        <Button
          variant="outline"
          className={touch}
          disabled={isPending}
          aria-label={`Reject request from ${username}`}
          onClick={() => run(() => actions.rejectRequest(requestId))}
        >
          Reject
        </Button>
      </>
    );
  } else if (relationship === "friend") {
    buttons = (
      <RemoveFriendButton
        username={username}
        disabled={isPending}
        onConfirm={() => run(() => actions.removeFriend(userId))}
      />
    );
  }

  return (
    <div className="flex flex-wrap items-center justify-end gap-2">
      {relationship === "request_sent" ? (
        <span className="text-muted-foreground text-sm">Requested</span>
      ) : null}
      {buttons}
      <ActionError error={error} className="basis-full text-right" />
    </div>
  );
}

function RemoveFriendButton({
  username,
  disabled,
  onConfirm,
}: {
  username: string;
  disabled: boolean;
  onConfirm: () => void;
}) {
  return (
    <ConfirmButton
      title={`Remove ${username}?`}
      description="You will no longer be friends. You can send a new request later."
      confirmLabel="Remove"
      cancelLabel="Keep"
      destructive
      onConfirm={onConfirm}
      triggerProps={{
        className: touch,
        disabled,
        "aria-label": `Remove ${username}`,
      }}
    >
      Remove
    </ConfirmButton>
  );
}
