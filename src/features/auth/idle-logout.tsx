"use client";

import { useEffect, useRef } from "react";

import { INACTIVITY_LIMIT_MS } from "@/lib/session";

import { logOut, touchSession } from "./actions";

/** How often an active user's session cookie is renewed. */
export const TOUCH_INTERVAL_MS = 5 * 60 * 1000;

const ACTIVITY_EVENTS = [
  "pointerdown",
  "keydown",
  "touchstart",
  "scroll",
] as const;

const expireSession = () => logOut("expired");

type IdleLogoutProps = {
  onTouch?: () => Promise<void> | void;
  onExpire?: () => Promise<void> | void;
};

/**
 * Logs the user out after 6 hours without activity in an open tab, and keeps
 * the server-side inactivity cookie fresh while they are active.
 */
export function IdleLogout({
  onTouch = touchSession,
  onExpire = expireSession,
}: IdleLogoutProps) {
  const lastActivity = useRef(0);
  const lastTouch = useRef(0);
  const expired = useRef(false);

  useEffect(() => {
    const now = Date.now();
    lastActivity.current = now;
    lastTouch.current = now;
    let timer: ReturnType<typeof setTimeout>;

    const expire = () => {
      if (expired.current) return;
      expired.current = true;
      void onExpire();
    };

    const schedule = () => {
      clearTimeout(timer);
      const remaining = lastActivity.current + INACTIVITY_LIMIT_MS - Date.now();
      if (remaining <= 0) expire();
      else timer = setTimeout(expire, remaining);
    };

    const onActivity = () => {
      const time = Date.now();
      // A sleeping device may wake past the limit before the timer fires.
      if (time - lastActivity.current >= INACTIVITY_LIMIT_MS) {
        expire();
        return;
      }
      lastActivity.current = time;
      if (time - lastTouch.current >= TOUCH_INTERVAL_MS) {
        lastTouch.current = time;
        void onTouch();
      }
      schedule();
    };

    const onVisible = () => {
      if (document.visibilityState === "visible") schedule();
    };

    schedule();
    for (const event of ACTIVITY_EVENTS) {
      window.addEventListener(event, onActivity, { passive: true });
    }
    document.addEventListener("visibilitychange", onVisible);

    return () => {
      clearTimeout(timer);
      for (const event of ACTIVITY_EVENTS) {
        window.removeEventListener(event, onActivity);
      }
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [onTouch, onExpire]);

  return null;
}
