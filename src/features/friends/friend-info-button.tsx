"use client";

import { Check, Copy } from "lucide-react";
import { useEffect, useState, useTransition } from "react";

import { UserInitial } from "@/components/shared/person-row";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

import { getFriendInfoAction } from "./actions";
import type { FriendInfo } from "./types";

type FriendInfoButtonProps = {
  userId: string;
  username: string;
  load?: typeof getFriendInfoAction;
};

type InfoState =
  | { status: "loading" }
  | { status: "loaded"; info: FriendInfo }
  | { status: "unavailable" };

/** "Info" button on a friend's row; loads their details only when opened. */
export function FriendInfoButton({
  userId,
  username,
  load = getFriendInfoAction,
}: FriendInfoButtonProps) {
  const [state, setState] = useState<InfoState>({ status: "loading" });
  const [, startTransition] = useTransition();

  const onOpenChange = (open: boolean) => {
    if (!open) return;
    setState({ status: "loading" });
    startTransition(async () => {
      try {
        const info = await load(userId);
        setState(info ? { status: "loaded", info } : { status: "unavailable" });
      } catch {
        setState({ status: "unavailable" });
      }
    });
  };

  return (
    <Dialog onOpenChange={onOpenChange}>
      <DialogTrigger
        render={
          <Button
            variant="outline"
            className="h-10 px-3"
            aria-label={`View info for ${username}`}
          />
        }
      >
        Info
      </DialogTrigger>
      <DialogContent className="top-auto bottom-0 max-w-full translate-y-0 rounded-b-none p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] sm:top-1/2 sm:bottom-auto sm:max-w-sm sm:-translate-y-1/2 sm:rounded-b-xl">
        <DialogHeader className="flex-row items-center gap-3">
          <UserInitial username={username} />
          <div className="grid gap-0.5 text-left">
            <DialogTitle>{username}</DialogTitle>
            <DialogDescription>Friend details</DialogDescription>
          </div>
        </DialogHeader>
        {state.status === "loading" ? (
          <p className="text-muted-foreground">Loading…</p>
        ) : state.status === "unavailable" ? (
          <p role="alert" className="text-destructive">
            This info isn&apos;t available. {username} may no longer be your
            friend.
          </p>
        ) : (
          <dl className="grid gap-3">
            <InfoRow label="Username" value={state.info.username} />
            <InfoRow label="Email" value={state.info.email} copyable />
            <InfoRow label="Phone number" value={state.info.phone} copyable />
            <InfoRow
              label="Friends since"
              value={<FriendsSince iso={state.info.friendsSince} />}
            />
          </dl>
        )}
      </DialogContent>
    </Dialog>
  );
}

function InfoRow({
  label,
  value,
  copyable = false,
}: {
  label: string;
  value: React.ReactNode;
  copyable?: boolean;
}) {
  return (
    <div className="flex min-h-11 items-center gap-3">
      <div className="min-w-0 flex-1">
        <dt className="text-muted-foreground text-xs">{label}</dt>
        <dd className="truncate text-base">{value}</dd>
      </div>
      {copyable && typeof value === "string" ? (
        <CopyButton label={label} value={value} />
      ) : null}
    </div>
  );
}

function CopyButton({ label, value }: { label: string; value: string }) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 2000);
    return () => clearTimeout(timer);
  }, [copied]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
    } catch {
      // Clipboard can be blocked (e.g. insecure context); the value is still visible.
    }
  };

  return (
    <Button
      variant="outline"
      className="h-10 px-3"
      aria-label={copied ? `${label} copied` : `Copy ${label.toLowerCase()}`}
      onClick={copy}
    >
      {copied ? <Check aria-hidden /> : <Copy aria-hidden />}
      {copied ? "Copied" : "Copy"}
    </Button>
  );
}

/** Date in the user's own locale and time zone, e.g. "21 Dec 2026". */
function FriendsSince({ iso }: { iso: string }) {
  return (
    <time dateTime={iso}>
      {new Date(iso).toLocaleDateString(undefined, {
        day: "numeric",
        month: "short",
        year: "numeric",
      })}
    </time>
  );
}
