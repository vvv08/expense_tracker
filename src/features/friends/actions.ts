"use server";

import { revalidatePath } from "next/cache";

import type { ActionResult } from "@/lib/action-result";
import { createClient } from "@/lib/supabase/server";

import { idSchema } from "./schemas";

async function callRpc(
  fn: string,
  args: Record<string, unknown>,
  failure: string,
): Promise<ActionResult> {
  const supabase = await createClient();
  const { error } = await supabase.rpc(fn, args);
  if (error) return { ok: false, error: failure };
  // Friends lists, search results and the notification badge all change.
  revalidatePath("/", "layout");
  return { ok: true };
}

function invalidId(): ActionResult {
  return {
    ok: false,
    error: "Something went wrong. Please refresh and try again.",
  };
}

export async function sendRequest(userId: string): Promise<ActionResult> {
  const id = idSchema.safeParse(userId);
  if (!id.success) return invalidId();
  return callRpc(
    "send_friend_request",
    { p_receiver_id: id.data },
    "Could not send the request. You may already be connected.",
  );
}

export async function acceptRequest(requestId: string): Promise<ActionResult> {
  const id = idSchema.safeParse(requestId);
  if (!id.success) return invalidId();
  return callRpc(
    "respond_to_friend_request",
    { p_request_id: id.data, p_accept: true },
    "Could not accept the request. It may have been cancelled.",
  );
}

export async function rejectRequest(requestId: string): Promise<ActionResult> {
  const id = idSchema.safeParse(requestId);
  if (!id.success) return invalidId();
  return callRpc(
    "respond_to_friend_request",
    { p_request_id: id.data, p_accept: false },
    "Could not reject the request. It may have been cancelled.",
  );
}

export async function cancelRequest(requestId: string): Promise<ActionResult> {
  const id = idSchema.safeParse(requestId);
  if (!id.success) return invalidId();
  return callRpc(
    "cancel_friend_request",
    { p_request_id: id.data },
    "Could not cancel the request. It may already have been answered.",
  );
}

export async function removeFriend(userId: string): Promise<ActionResult> {
  const id = idSchema.safeParse(userId);
  if (!id.success) return invalidId();
  return callRpc(
    "remove_friend",
    { p_user_id: id.data },
    "Could not remove this friend.",
  );
}
