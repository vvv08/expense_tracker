"use server";

import type { ActionResult } from "@/lib/action-result";
import { runRpcWrite } from "@/lib/supabase/rpc-action";

import { idSchema } from "./schemas";

function invalidId(): ActionResult {
  return {
    ok: false,
    error: "Something went wrong. Please refresh and try again.",
  };
}

export async function sendRequest(userId: string): Promise<ActionResult> {
  const id = idSchema.safeParse(userId);
  if (!id.success) return invalidId();
  return runRpcWrite(
    "send_friend_request",
    { p_receiver_id: id.data },
    "Could not send the request. You may already be connected.",
  );
}

export async function acceptRequest(requestId: string): Promise<ActionResult> {
  const id = idSchema.safeParse(requestId);
  if (!id.success) return invalidId();
  return runRpcWrite(
    "respond_to_friend_request",
    { p_request_id: id.data, p_accept: true },
    "Could not accept the request. It may have been cancelled.",
  );
}

export async function rejectRequest(requestId: string): Promise<ActionResult> {
  const id = idSchema.safeParse(requestId);
  if (!id.success) return invalidId();
  return runRpcWrite(
    "respond_to_friend_request",
    { p_request_id: id.data, p_accept: false },
    "Could not reject the request. It may have been cancelled.",
  );
}

export async function cancelRequest(requestId: string): Promise<ActionResult> {
  const id = idSchema.safeParse(requestId);
  if (!id.success) return invalidId();
  return runRpcWrite(
    "cancel_friend_request",
    { p_request_id: id.data },
    "Could not cancel the request. It may already have been answered.",
  );
}

export async function removeFriend(userId: string): Promise<ActionResult> {
  const id = idSchema.safeParse(userId);
  if (!id.success) return invalidId();
  return runRpcWrite(
    "remove_friend",
    { p_user_id: id.data },
    "Could not remove this friend.",
  );
}
