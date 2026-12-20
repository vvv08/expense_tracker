import { createClient } from "@/lib/supabase/server";

export type CurrentUser = {
  id: string;
  username: string;
};

/** The signed-in user's profile, or null when logged out. */
export async function getCurrentUser(): Promise<CurrentUser | null> {
  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  const userId = claims?.claims.sub;
  if (!userId) return null;

  const { data } = await supabase
    .from("profiles")
    .select("id, username")
    .eq("id", userId)
    .maybeSingle<CurrentUser>();
  return data;
}
