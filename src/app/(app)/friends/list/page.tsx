import type { Metadata } from "next";
import { Suspense } from "react";

import { SectionPageHeading } from "@/components/shared/section-page-heading";
import { FriendEntryList } from "@/features/friends/friend-entry-list";
import { FriendsSections } from "@/features/friends/friends-sections";
import { getFriendsPanel } from "@/features/friends/queries";

export const metadata: Metadata = { title: "Friends" };

async function Entries() {
  const panel = await getFriendsPanel();
  return (
    <FriendEntryList
      entries={panel.friends}
      relationship="friend"
      empty="No friends yet. Use Add friends to find people."
    />
  );
}

export default function Page() {
  return (
    <>
      <SectionPageHeading
        title="Friends"
        drawerTitle="Friends"
        sections={<FriendsSections />}
      />
      <Suspense
        fallback={<p className="text-muted-foreground text-sm">Loading…</p>}
      >
        <Entries />
      </Suspense>
    </>
  );
}
