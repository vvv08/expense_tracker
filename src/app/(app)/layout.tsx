import { Suspense } from "react";

import {
  BottomNav,
  BottomNavFallback,
  SideNav,
  SideNavFallback,
} from "@/components/shared/app-nav";
import { IdleLogout } from "@/features/auth/idle-logout";
import { ProfileMenu } from "@/features/auth/profile-menu";
import { getCurrentUser } from "@/features/auth/queries";
import { NotificationBell } from "@/features/notifications/notification-bell";
import { getUnreadCount } from "@/features/notifications/queries";
import { APP_NAME } from "@/lib/app";

async function HeaderActions() {
  const [user, unread] = await Promise.all([
    getCurrentUser(),
    getUnreadCount(),
  ]);
  if (!user) return null;
  return (
    <>
      <NotificationBell unread={unread} />
      <ProfileMenu username={user.username} />
    </>
  );
}

export default function AppLayout({ children, sections }: LayoutProps<"/">) {
  return (
    <div className="flex min-h-dvh flex-1 flex-col">
      <header className="bg-background/95 sticky top-0 z-30 border-b pt-[env(safe-area-inset-top)] backdrop-blur">
        <div className="flex h-14 items-center gap-1 px-4 lg:px-6">
          <span className="flex-1 text-lg font-semibold">{APP_NAME}</span>
          <Suspense fallback={<div className="h-11 w-24" />}>
            <HeaderActions />
          </Suspense>
        </div>
      </header>
      <div className="flex flex-1">
        <Suspense fallback={<SideNavFallback sections={sections} />}>
          <SideNav sections={sections} />
        </Suspense>
        <main className="mx-auto w-full max-w-2xl flex-1 px-4 pt-4 pb-[calc(5rem+env(safe-area-inset-bottom))] md:px-6 lg:pb-8">
          {children}
        </main>
      </div>
      <Suspense fallback={<BottomNavFallback />}>
        <BottomNav />
      </Suspense>
      <IdleLogout />
    </div>
  );
}
