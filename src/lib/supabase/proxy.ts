import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

import {
  APP_ROUTES,
  GUEST_ROUTES,
  LAST_ACTIVE_COOKIE,
  lastActiveCookieOptions,
  matchesRoute,
} from "@/lib/session";

import { supabaseKey, supabaseUrl } from "./env";

/**
 * Refreshes the Supabase session, enforces the inactivity logout and
 * sends users to the right side of the app.
 */
export async function updateSession(request: NextRequest) {
  let response = NextResponse.next({ request });

  const supabase = createServerClient(supabaseUrl, supabaseKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet, headers) {
        for (const { name, value } of cookiesToSet) {
          request.cookies.set(name, value);
        }
        response = NextResponse.next({ request });
        for (const { name, value, options } of cookiesToSet) {
          response.cookies.set(name, value, options);
        }
        for (const [key, value] of Object.entries(headers ?? {})) {
          response.headers.set(key, value);
        }
      },
    },
  });

  const { data } = await supabase.auth.getClaims();
  const isLoggedIn = Boolean(data?.claims);
  const { pathname } = request.nextUrl;

  // Server Action requests (POST) must reach the action, e.g. logging in.
  const isPageRequest = request.method === "GET";

  if (isLoggedIn && !request.cookies.has(LAST_ACTIVE_COOKIE)) {
    // Inactive for longer than the limit: end the session.
    await supabase.auth.signOut({ scope: "local" });
    if (isPageRequest && !matchesRoute(pathname, GUEST_ROUTES)) {
      return redirectKeepingCookies(request, response, "/?expired=1");
    }
    return response;
  }

  if (isLoggedIn) {
    response.cookies.set(LAST_ACTIVE_COOKIE, "1", lastActiveCookieOptions);
    if (isPageRequest && matchesRoute(pathname, GUEST_ROUTES)) {
      return redirectKeepingCookies(request, response, "/friends");
    }
    return response;
  }

  if (isPageRequest && matchesRoute(pathname, APP_ROUTES)) {
    return redirectKeepingCookies(request, response, "/");
  }
  return response;
}

function redirectKeepingCookies(
  request: NextRequest,
  from: NextResponse,
  to: string,
) {
  const redirect = NextResponse.redirect(new URL(to, request.url));
  for (const cookie of from.cookies.getAll()) {
    redirect.cookies.set(cookie);
  }
  return redirect;
}
