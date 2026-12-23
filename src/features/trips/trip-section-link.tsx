import { ChevronRight } from "lucide-react";
import Link from "next/link";

type TripSectionLinkProps = {
  href: string;
  title: string;
  subtitle?: string;
};

/** A settings-style row that opens one of a trip's sub-pages. */
export function TripSectionLink({
  href,
  title,
  subtitle,
}: TripSectionLinkProps) {
  return (
    <li>
      <Link
        href={href}
        className="hover:bg-muted/50 flex min-h-14 items-center gap-3 px-4 py-3"
      >
        <div className="min-w-0 flex-1">
          <p className="font-medium">{title}</p>
          {subtitle ? (
            <p className="text-muted-foreground text-sm">{subtitle}</p>
          ) : null}
        </div>
        <ChevronRight
          aria-hidden
          className="text-muted-foreground size-5 shrink-0"
        />
      </Link>
    </li>
  );
}
