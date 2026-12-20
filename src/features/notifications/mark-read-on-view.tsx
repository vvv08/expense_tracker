"use client";

import { useEffect } from "react";

import { markAllRead } from "./actions";

/** Marks every notification as read once the list has been shown. */
export function MarkReadOnView({ hasUnread }: { hasUnread: boolean }) {
  useEffect(() => {
    if (hasUnread) void markAllRead();
  }, [hasUnread]);
  return null;
}
