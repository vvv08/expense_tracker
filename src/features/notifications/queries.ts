import { createClient } from "@/lib/supabase/server";

import type { AppNotification, NotificationType } from "./types";

type NotificationRow = {
  id: string;
  type: NotificationType;
  actor_username: string;
  trip_name: string | null;
  expense_description: string | null;
  amount_paise: number | null;
  created_at: string;
  read_at: string | null;
};

export async function getNotifications(): Promise<AppNotification[]> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("get_notifications");
  if (error) throw new Error("Could not load notifications");
  return ((data ?? []) as NotificationRow[]).map((row) => ({
    id: row.id,
    type: row.type,
    actorUsername: row.actor_username,
    tripName: row.trip_name,
    expenseDescription: row.expense_description,
    amountPaise: row.amount_paise,
    createdAt: row.created_at,
    read: row.read_at !== null,
  }));
}

export async function getUnreadCount(): Promise<number> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("unread_notification_count");
  if (error) return 0;
  return typeof data === "number" ? data : 0;
}
