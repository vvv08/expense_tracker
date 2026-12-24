import { formatPaise } from "@/lib/money";
import { cn } from "@/lib/utils";
import { PaginatedList } from "@/components/shared/paginated-list";

import { RelativeTime } from "./relative-time";
import type { AppNotification, NotificationType } from "./types";

const trip = (n: AppNotification) => n.tripName ?? "a trip";
const money = (n: AppNotification) => formatPaise(n.amountPaise ?? 0);

const MESSAGES: Record<NotificationType, (n: AppNotification) => string> = {
  request_received: () => "sent you a friend request",
  request_accepted: () => "accepted your friend request",
  request_rejected: () => "rejected your friend request",
  trip_invite_received: (n) => `invited you to ${trip(n)}`,
  trip_invite_accepted: (n) => `accepted your invite to ${trip(n)}`,
  trip_invite_rejected: (n) => `rejected your invite to ${trip(n)}`,
  trip_deleted: (n) => `deleted ${trip(n)}`,
  expense_added: (n) =>
    `added ${n.expenseDescription ?? "an expense"} in ${trip(n)}, your share ${money(n)}`,
  expense_deleted: (n) =>
    `deleted ${n.expenseDescription ?? "an expense"} in ${trip(n)} (your share was ${money(n)})`,
  payment_recorded: (n) => `recorded your payment of ${money(n)} in ${trip(n)}`,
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
    <PaginatedList
      label="Notifications"
      className="bg-card divide-y rounded-xl border"
      items={notifications.map((notification) => (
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
              {MESSAGES[notification.type](notification)}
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
    />
  );
}
