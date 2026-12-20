import { cn } from "@/lib/utils";

import { RelativeTime } from "./relative-time";
import type { AppNotification, NotificationType } from "./types";

const MESSAGES: Record<NotificationType, (trip: string) => string> = {
  request_received: () => "sent you a friend request",
  request_accepted: () => "accepted your friend request",
  request_rejected: () => "rejected your friend request",
  trip_invite_received: (trip) => `invited you to ${trip}`,
  trip_invite_accepted: (trip) => `accepted your invite to ${trip}`,
  trip_invite_rejected: (trip) => `rejected your invite to ${trip}`,
  trip_deleted: (trip) => `deleted ${trip}`,
};

export function NotificationList({
  notifications,
}: {
  notifications: AppNotification[];
}) {
  if (notifications.length === 0) {
    return (
      <p className="bg-card text-muted-foreground rounded-xl border px-4 py-8 text-center text-sm">
        No notifications yet.
      </p>
    );
  }
  return (
    <ul className="bg-card divide-y rounded-xl border">
      {notifications.map((notification) => (
        <li
          key={notification.id}
          className={cn(
            "flex items-start gap-3 px-4 py-3",
            !notification.read && "bg-primary/5",
          )}
        >
          <span
            aria-hidden
            className={cn(
              "mt-2 size-2 shrink-0 rounded-full",
              notification.read ? "bg-transparent" : "bg-primary",
            )}
          />
          <div className="min-w-0 flex-1">
            <p>
              <span className="font-medium">{notification.actorUsername}</span>{" "}
              {MESSAGES[notification.type](notification.tripName ?? "a trip")}
              {!notification.read ? (
                <span className="sr-only"> (new)</span>
              ) : null}
            </p>
            <p className="text-muted-foreground text-xs">
              <RelativeTime iso={notification.createdAt} />
            </p>
          </div>
        </li>
      ))}
    </ul>
  );
}
