"use server";

import { redirect } from "next/navigation";

import type { ActionResult } from "@/lib/action-result";
import { runRpcAction, runRpcWrite } from "@/lib/supabase/rpc-action";

import {
  createTripSchema,
  tripIdSchema,
  type CreateTripInput,
} from "./schemas";

const INVALID: ActionResult = {
  ok: false,
  error: "Something went wrong. Please refresh and try again.",
};

export async function createTrip(
  input: CreateTripInput,
): Promise<ActionResult<keyof CreateTripInput>> {
  const parsed = createTripSchema.safeParse(input);
  if (!parsed.success)
    return { ok: false, error: "Please fix the highlighted fields." };

  const result = await runRpcAction(
    "create_trip",
    { p_name: parsed.data.name, p_participant_ids: parsed.data.participantIds },
    "Could not create the trip. Make sure everyone selected is still your friend.",
  );
  if (!result.ok) return result;
  const tripId = tripIdSchema.safeParse(result.data);
  redirect(tripId.success ? `/trips/${tripId.data}` : "/trips");
}

export async function acceptTripInvite(tripId: string): Promise<ActionResult> {
  const id = tripIdSchema.safeParse(tripId);
  if (!id.success) return INVALID;
  return runRpcWrite(
    "respond_to_trip_invite",
    { p_trip_id: id.data, p_accept: true },
    "Could not accept. The invite may have been cancelled.",
  );
}

export async function rejectTripInvite(tripId: string): Promise<ActionResult> {
  const id = tripIdSchema.safeParse(tripId);
  if (!id.success) return INVALID;
  return runRpcWrite(
    "respond_to_trip_invite",
    { p_trip_id: id.data, p_accept: false },
    "Could not reject. The invite may have been cancelled.",
  );
}

export async function cancelTripInvite(
  tripId: string,
  userId: string,
): Promise<ActionResult> {
  const trip = tripIdSchema.safeParse(tripId);
  const user = tripIdSchema.safeParse(userId);
  if (!trip.success || !user.success) return INVALID;
  return runRpcWrite(
    "cancel_trip_invite",
    { p_trip_id: trip.data, p_user_id: user.data },
    "Could not cancel the invite. It may already have been answered.",
  );
}

export async function completeTrip(tripId: string): Promise<ActionResult> {
  const id = tripIdSchema.safeParse(tripId);
  if (!id.success) return INVALID;
  const result = await runRpcWrite(
    "complete_trip",
    { p_trip_id: id.data },
    "Could not complete the trip.",
  );
  if (!result.ok) return result;
  redirect(`/trips/${id.data}`);
}

export async function deleteTrip(tripId: string): Promise<ActionResult> {
  const id = tripIdSchema.safeParse(tripId);
  if (!id.success) return INVALID;
  const result = await runRpcWrite(
    "delete_trip",
    { p_trip_id: id.data },
    "Could not delete the trip.",
  );
  if (!result.ok) return result;
  redirect("/trips");
}
