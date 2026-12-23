import { ChevronLeft } from "lucide-react";
import Link from "next/link";

/** "‹ label" link at the top of trip pages. */
export function TripBackLink({ href, label }: { href: string; label: string }) {
  return (
    <Link
      href={href}
      className="text-muted-foreground hover:text-foreground mb-2 -ml-2 inline-flex min-h-11 max-w-full items-center gap-1 px-2 text-sm"
    >
      <ChevronLeft aria-hidden className="size-4 shrink-0" />
      <span className="truncate">{label}</span>
    </Link>
  );
}
