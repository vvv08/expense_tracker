import type { Metadata } from "next";
import { Suspense } from "react";

import { SectionPageHeading } from "@/components/shared/section-page-heading";
import { FriendEntryList } from "@/features/friends/friend-entry-list";
import { FriendsSections } from "@/features/friends/friends-sections";
import { getFriendsPanel } from "@/features/friends/queries";

export const metadata: Metadata = { title: "Requests sent" };

async function Entries() {
  const panel = await getFriendsPanel();
  return (
    <FriendEntryList
      entries={panel.sent}
      relationship="request_sent"
      empty="You have no unanswered requests."
    />
  );
}

export default function Page() {
  return (
    <>
      <SectionPageHeading
        title="Requests sent"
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
