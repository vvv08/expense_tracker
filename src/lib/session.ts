/** Users are logged out after this long without activity. */
export const INACTIVITY_LIMIT_MS = 6 * 60 * 60 * 1000;

/** httpOnly cookie that exists only while the user has been active within the limit. */
export const LAST_ACTIVE_COOKIE = "last_active";

export const lastActiveCookieOptions = {
  httpOnly: true,
  sameSite: "lax",
  secure: process.env.NODE_ENV === "production",
  path: "/",
  maxAge: INACTIVITY_LIMIT_MS / 1000,
} as const;

/** Routes that need a logged-in user. */
export const APP_ROUTES = ["/friends", "/trips", "/notifications"];

/** Routes only for logged-out users. */
export const GUEST_ROUTES = ["/", "/login", "/signup"];

export function matchesRoute(pathname: string, routes: string[]): boolean {
  return routes.some((route) =>
    route === "/"
      ? pathname === "/"
      : pathname === route || pathname.startsWith(`${route}/`),
  );
}
