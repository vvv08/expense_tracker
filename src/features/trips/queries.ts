import { createClient } from "@/lib/supabase/server";

import {
  requestParticipantsSchema,
  tripIdSchema,
  tripParticipantsSchema,
} from "./schemas";
import type { MyTrips, TripDetail, TripRequest, TripStatus } from "./types";

type MyTripRow = {
  trip_id: string;
  name: string;
  status: TripStatus;
  creator_username: string;
  is_creator: boolean;
  accepted_count: number;
  pending_count: number;
};

type TripRequestRow = {
  trip_id: string;
  name: string;
  creator_username: string;
  participants: unknown;
};

type TripRow = {
  trip_id: string;
  name: string;
  status: TripStatus;
  creator_username: string;
  is_creator: boolean;
  participants: unknown;
};

export async function getMyTrips(): Promise<MyTrips> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("get_my_trips");
  if (error) throw new Error("Could not load your trips");

  const trips: MyTrips = { pending: [], ongoing: [], completed: [] };
  for (const row of (data ?? []) as MyTripRow[]) {
    trips[row.status].push({
      id: row.trip_id,
      name: row.name,
      status: row.status,
      creatorUsername: row.creator_username,
      isCreator: row.is_creator,
      goingCount: row.accepted_count + 1,
      pendingCount: row.pending_count,
    });
  }
  return trips;
}

export async function getTripRequests(): Promise<TripRequest[]> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("get_trip_requests");
  if (error) throw new Error("Could not load trip requests");

  return ((data ?? []) as TripRequestRow[]).map((row) => ({
    id: row.trip_id,
    name: row.name,
    creatorUsername: row.creator_username,
    participants: requestParticipantsSchema.parse(row.participants),
  }));
}

/** Null when the trip doesn't exist or the user may not see it. */
export async function getTrip(id: string): Promise<TripDetail | null> {
  const tripId = tripIdSchema.safeParse(id);
  if (!tripId.success) return null;

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("get_trip", {
    p_trip_id: tripId.data,
  });
  if (error) throw new Error("Could not load this trip");

  const row = ((data ?? []) as TripRow[])[0];
  if (!row) return null;
  return {
    id: row.trip_id,
    name: row.name,
    status: row.status,
    creatorUsername: row.creator_username,
    isCreator: row.is_creator,
    participants: tripParticipantsSchema.parse(row.participants).map((p) => ({
      userId: p.user_id,
      username: p.username,
      status: p.status,
    })),
  };
}
