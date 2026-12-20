import type { Metadata } from "next";
import { Suspense } from "react";

import { PageHeader } from "@/components/shared/page-header";
import { MarkReadOnView } from "@/features/notifications/mark-read-on-view";
import { NotificationList } from "@/features/notifications/notification-list";
import { getNotifications } from "@/features/notifications/queries";

export const metadata: Metadata = { title: "Notifications" };

async function NotificationsContent() {
  const notifications = await getNotifications();
  return (
    <>
      <NotificationList notifications={notifications} />
      <MarkReadOnView hasUnread={notifications.some((n) => !n.read)} />
    </>
  );
}

export default function NotificationsPage() {
  return (
    <>
      <PageHeader title="Notifications" />
      <Suspense
        fallback={<p className="text-muted-foreground text-sm">Loading…</p>}
      >
        <NotificationsContent />
      </Suspense>
    </>
  );
}
