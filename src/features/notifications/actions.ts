"use server";

import { revalidatePath } from "next/cache";

import type { ActionResult } from "@/lib/action-result";
import { createClient } from "@/lib/supabase/server";

export async function markAllRead(): Promise<ActionResult> {
  const supabase = await createClient();
  const { error } = await supabase.rpc("mark_notifications_read");
  if (error) return { ok: false, error: "Could not update notifications" };
  revalidatePath("/", "layout");
  return { ok: true };
}
