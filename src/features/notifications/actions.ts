"use server";

import type { ActionResult } from "@/lib/action-result";
import { runRpcWrite } from "@/lib/supabase/rpc-action";

export async function markAllRead(): Promise<ActionResult> {
  return runRpcWrite(
    "mark_notifications_read",
    {},
    "Could not update notifications",
  );
}
