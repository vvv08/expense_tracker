import type { Metadata } from "next";

import { SectionPageHeading } from "@/components/shared/section-page-heading";
import { FriendSearch } from "@/features/friends/friend-search";
import { FriendsSections } from "@/features/friends/friends-sections";

export const metadata: Metadata = { title: "Add friends" };

export default function AddFriendsPage() {
  return (
    <>
      <SectionPageHeading
        title="Add friends"
        drawerTitle="Friends"
        sections={<FriendsSections />}
      />
      <FriendSearch />
    </>
  );
}
