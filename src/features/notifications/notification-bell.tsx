import { Bell } from "lucide-react";
import Link from "next/link";

export function NotificationBell({ unread }: { unread: number }) {
  const label =
    unread > 0 ? `Notifications, ${unread} unread` : "Notifications";
  return (
    <Link
      href="/notifications"
      aria-label={label}
      className="text-foreground hover:bg-muted relative flex size-11 items-center justify-center rounded-full"
    >
      <Bell className="size-5" aria-hidden />
      {unread > 0 ? (
        <span
          aria-hidden
          className="bg-primary text-primary-foreground absolute top-1.5 right-1.5 flex h-4.5 min-w-4.5 items-center justify-center rounded-full px-1 text-[10px] font-semibold"
        >
          {unread > 99 ? "99+" : unread}
        </span>
      ) : null}
    </Link>
  );
}
