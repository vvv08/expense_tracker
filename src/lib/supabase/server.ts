import { createServerClient } from "@supabase/ssr";
import { io } from "next/cache";
import { cookies } from "next/headers";

import { supabaseKey, supabaseUrl } from "./env";

/** Supabase client for Server Components and Server Actions. */
export async function createClient() {
  const cookieStore = await cookies();
  // The auth client reads the clock (session expiry) as it starts. Tell Next
  // this is request-time work so it isn't flagged while prerendering.
  await io();

  return createServerClient(supabaseUrl, supabaseKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          for (const { name, value, options } of cookiesToSet) {
            cookieStore.set(name, value, options);
          }
        } catch {
          // Server Components can't set cookies; the proxy refreshes the session instead.
        }
      },
    },
  });
}
