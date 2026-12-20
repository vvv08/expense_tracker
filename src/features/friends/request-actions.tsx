"use client";

import { useState, useTransition } from "react";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import type { ActionResult } from "@/lib/action-result";

import * as actions from "./actions";
import type { Relationship } from "./types";

const touch = "h-10 px-4 text-sm";

function useAction() {
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string>();
  const run = (action: () => Promise<ActionResult>) => {
    setError(undefined);
    startTransition(async () => {
      const result = await action();
      if (!result.ok) setError(result.error);
    });
  };
  return { isPending, error, run };
}

function ErrorText({ error }: { error?: string }) {
  return error ? (
    <p role="alert" className="text-destructive basis-full text-right text-xs">
      {error}
    </p>
  ) : null;
}

type RequestActionsProps = {
  username: string;
  userId: string;
  relationship: Relationship;
  requestId?: string;
};

/** The buttons that fit how the signed-in user is related to this user. */
export function RequestActions({
  username,
  userId,
  relationship,
  requestId,
}: RequestActionsProps) {
  const { isPending, error, run } = useAction();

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
      <ErrorText error={error} />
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
    <AlertDialog>
      <AlertDialogTrigger
        render={
          <Button
            variant="outline"
            className={touch}
            disabled={disabled}
            aria-label={`Remove ${username}`}
          />
        }
      >
        Remove
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Remove {username}?</AlertDialogTitle>
          <AlertDialogDescription>
            You will no longer be friends. You can send a new request later.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel className="h-10">Keep</AlertDialogCancel>
          <AlertDialogAction
            variant="destructive"
            className="h-10"
            onClick={onConfirm}
          >
            Remove
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
