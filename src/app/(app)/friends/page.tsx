import type { Metadata } from "next";
import { Suspense } from "react";

import { PageHeader } from "@/components/shared/page-header";
import { FriendSearch } from "@/features/friends/friend-search";
import { FriendsPanel } from "@/features/friends/friends-panel";
import { getFriendsPanel } from "@/features/friends/queries";

export const metadata: Metadata = { title: "Friends" };

async function FriendsLists() {
  const panel = await getFriendsPanel();
  return <FriendsPanel data={panel} />;
}

export default function FriendsPage() {
  return (
    <>
      <PageHeader title="Friends" />
      <div className="grid gap-4">
        <FriendSearch />
        <Suspense
          fallback={<p className="text-muted-foreground text-sm">Loading…</p>}
        >
          <FriendsLists />
        </Suspense>
      </div>
    </>
  );
}
