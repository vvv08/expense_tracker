import { createClient } from "@/lib/supabase/server";

import { searchQuerySchema } from "./schemas";
import type {
  FriendInfo,
  FriendsPanelData,
  PanelEntry,
  Relationship,
  SearchResult,
} from "./types";

type PanelRow = {
  request_id: string;
  user_id: string;
  username: string;
  status: "pending" | "accepted";
  direction: "sent" | "received";
  created_at: string;
};

type SearchRow = {
  user_id: string;
  username: string;
  relationship: Relationship;
};

export async function getFriendsPanel(): Promise<FriendsPanelData> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("get_friends_panel");
  if (error) throw new Error("Could not load your friends");

  const panel: FriendsPanelData = { friends: [], pending: [], sent: [] };
  for (const row of (data ?? []) as PanelRow[]) {
    const entry: PanelEntry = {
      requestId: row.request_id,
      userId: row.user_id,
      username: row.username,
      since: row.created_at,
    };
    if (row.status === "accepted") panel.friends.push(entry);
    else if (row.direction === "received") panel.pending.push(entry);
    else panel.sent.push(entry);
  }
  return panel;
}

/** Returns [] for an empty or invalid query. */
export async function searchUsers(
  query: string,
  panel: FriendsPanelData,
): Promise<SearchResult[]> {
  const parsed = searchQuerySchema.safeParse(query);
  if (!parsed.success) return [];

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("search_users", {
    p_query: parsed.data,
  });
  if (error) throw new Error("Search failed");

  // Pending requests need their id so they can be answered or cancelled from the results.
  const pendingIds = new Map(
    [...panel.pending, ...panel.sent].map((entry) => [
      entry.userId,
      entry.requestId,
    ]),
  );
  return ((data ?? []) as SearchRow[]).map((row) => ({
    userId: row.user_id,
    username: row.username,
    relationship: row.relationship,
    requestId: pendingIds.get(row.user_id),
  }));
}

type FriendInfoRow = {
  username: string;
  email: string;
  phone: string;
  friends_since: string;
};

/** Null unless the signed-in user and this user are accepted friends. */
export async function getFriendInfo(
  userId: string,
): Promise<FriendInfo | null> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("get_friend_info", {
    p_user_id: userId,
  });
  if (error) throw new Error("Could not load this friend's info");
  const row = ((data ?? []) as FriendInfoRow[])[0];
  if (!row) return null;
  return {
    username: row.username,
    email: row.email,
    phone: row.phone,
    friendsSince: row.friends_since,
  };
}
