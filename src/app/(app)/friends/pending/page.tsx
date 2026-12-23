import type { Metadata } from "next";
import { Suspense } from "react";

import { SectionPageHeading } from "@/components/shared/section-page-heading";
import { FriendEntryList } from "@/features/friends/friend-entry-list";
import { FriendsSections } from "@/features/friends/friends-sections";
import { getFriendsPanel } from "@/features/friends/queries";

export const metadata: Metadata = { title: "Request pending" };

async function Entries() {
  const panel = await getFriendsPanel();
  return (
    <FriendEntryList
      entries={panel.pending}
      relationship="request_received"
      empty="No requests waiting for you."
    />
  );
}

export default function Page() {
  return (
    <>
      <SectionPageHeading
        title="Request pending"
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
