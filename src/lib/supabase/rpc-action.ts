import { revalidatePath } from "next/cache";

import type { ActionResult } from "@/lib/action-result";

import { createClient } from "./server";

export type RpcActionResult =
  { ok: true; data: unknown } | { ok: false; error: string };

/**
 * Runs a write RPC for a Server Action. On success, refreshes every page,
 * since lists and the notification badge may all change.
 */
export async function runRpcAction(
  fn: string,
  args: Record<string, unknown>,
  failureMessage: string,
): Promise<RpcActionResult> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc(fn, args);
  if (error) return { ok: false, error: failureMessage };
  revalidatePath("/", "layout");
  return { ok: true, data: data as unknown };
}

/** Same as runRpcAction, for writes whose result isn't needed. */
export async function runRpcWrite(
  fn: string,
  args: Record<string, unknown>,
  failureMessage: string,
): Promise<ActionResult> {
  const result = await runRpcAction(fn, args, failureMessage);
  return result.ok ? { ok: true } : result;
}
