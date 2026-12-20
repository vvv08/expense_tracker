"use client";

import { useState, useTransition } from "react";

import type { ActionResult } from "@/lib/action-result";

/** Runs a Server Action in a transition and keeps its error message. */
export function useAction(onSuccess?: () => void) {
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string>();
  const run = (action: () => Promise<ActionResult>) => {
    setError(undefined);
    startTransition(async () => {
      const result = await action();
      if (result.ok) onSuccess?.();
      else setError(result.error);
    });
  };
  return { isPending, error, run };
}
