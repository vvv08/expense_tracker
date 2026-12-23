"use client";

import { Luggage, Users } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

export const NAV_ITEMS = [
  { href: "/friends", label: "Friends", icon: Users },
  { href: "/trips", label: "Trips", icon: Luggage },
] as const;

function useActiveHref() {
  const pathname = usePathname();
  return NAV_ITEMS.find(
    ({ href }) => pathname === href || pathname.startsWith(`${href}/`),
  )?.href;
}

/** Fixed tab bar at the bottom of phones and tablets. */
export function BottomNav() {
  return <BottomNavView active={useActiveHref()} />;
}

/** Shown until the current URL is known (dynamic routes stream it in). */
export function BottomNavFallback() {
  return <BottomNavView />;
}

function BottomNavView({ active }: { active?: string }) {
  return (
    <nav
      aria-label="Main"
      className="bg-background/95 fixed inset-x-0 bottom-0 z-40 border-t pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden"
    >
      <ul className="mx-auto flex max-w-2xl">
        {NAV_ITEMS.map(({ href, label, icon: Icon }) => (
          <li key={href} className="flex-1">
            <Link
              href={href}
              aria-current={active === href ? "page" : undefined}
              className={cn(
                "text-muted-foreground flex min-h-16 flex-col items-center justify-center gap-1 text-xs font-medium",
                active === href && "text-primary",
              )}
            >
              <Icon className="size-6" aria-hidden />
              {label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

/** Left sidebar on desktop screens. */
type SideNavProps = {
  /** The active area's sections (Friends, Trips or one trip), shown nested under it. */
  sections?: ReactNode;
};

export function SideNav({ sections }: SideNavProps) {
  return <SideNavView active={useActiveHref()} sections={sections} />;
}

export function SideNavFallback({ sections }: SideNavProps) {
  return <SideNavView sections={sections} />;
}

function SideNavView({ active, sections }: SideNavProps & { active?: string }) {
  return (
    <nav
      aria-label="Main"
      className="bg-muted/30 hidden w-60 shrink-0 border-r p-4 lg:block"
    >
      <ul className="sticky top-20 grid gap-1">
        {NAV_ITEMS.map(({ href, label, icon: Icon }) => (
          <li key={href}>
            <Link
              href={href}
              aria-current={active === href ? "page" : undefined}
              className={cn(
                "text-muted-foreground hover:bg-muted hover:text-foreground flex min-h-11 items-center gap-3 rounded-lg px-3 font-medium",
                active === href &&
                  "bg-primary/10 text-primary hover:bg-primary/10 hover:text-primary",
              )}
            >
              <Icon className="size-5" aria-hidden />
              {label}
            </Link>
            {active === href && sections ? (
              <div className="mt-1 ml-4 border-l pl-2">{sections}</div>
            ) : null}
          </li>
        ))}
      </ul>
      {/* Until the current URL is known, show the sections below the list. */}
      {!active && sections ? <div className="mt-2">{sections}</div> : null}
    </nav>
  );
}
