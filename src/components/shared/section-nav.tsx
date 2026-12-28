"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

export type SectionItem = {
  href: string;
  label: string;
  /** Shown as a badge when given (0 included, so the number is always visible). */
  count?: number;
  /** "prefix": also active on pages below this one (e.g. its "new" page). */
  match?: "exact" | "prefix";
  /** Extra path prefixes where this item also counts as current (e.g. its detail pages). */
  activeOn?: string[];
};

type SectionNavProps = {
  label: string;
  items: SectionItem[];
  /** Optional heading above the list, e.g. a trip's name. */
  title?: string;
};

/** The sub-sections of an area (Friends, Trips, one trip). Used in the sidebar and the drawer. */
export function SectionNav({ label, items, title }: SectionNavProps) {
  const pathname = usePathname();
  return (
    <nav aria-label={label} className="grid gap-1">
      {title ? (
        <p className="truncate px-3 pt-1 pb-1 text-sm font-semibold">{title}</p>
      ) : null}
      <ul className="grid gap-1">
        {items.map(({ href, label: text, count, match, activeOn }) => {
          const active =
            pathname === href ||
            (match === "prefix" && pathname.startsWith(`${href}/`)) ||
            (activeOn ?? []).some(
              (path) => pathname === path || pathname.startsWith(`${path}/`),
            );
          return (
            <li key={href}>
              <Link
                href={href}
                aria-current={active ? "page" : undefined}
                aria-label={
                  count !== undefined ? `${text}, ${count}` : undefined
                }
                className={cn(
                  "text-muted-foreground hover:bg-muted hover:text-foreground flex min-h-11 items-center gap-2 rounded-lg px-3 text-sm",
                  active &&
                    "bg-primary/10 text-primary hover:bg-primary/10 hover:text-primary font-medium",
                )}
              >
                <span className="min-w-0 flex-1 truncate">{text}</span>
                {count !== undefined ? (
                  <Badge
                    variant={active ? "default" : "secondary"}
                    className="h-5 min-w-5 px-1.5"
                  >
                    {count}
                  </Badge>
                ) : null}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
