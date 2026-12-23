import { SectionNav } from "@/components/shared/section-nav";

import { getFriendsPanel } from "./queries";

/** Add friends, Friends, Request pending, Requests sent, with counts. */
export async function FriendsSections() {
  const panel = await getFriendsPanel();
  return (
    <SectionNav
      label="Friends sections"
      items={[
        { href: "/friends", label: "Add friends" },
        {
          href: "/friends/list",
          label: "Friends",
          count: panel.friends.length,
        },
        {
          href: "/friends/pending",
          label: "Request pending",
          count: panel.pending.length,
        },
        {
          href: "/friends/sent",
          label: "Requests sent",
          count: panel.sent.length,
        },
      ]}
    />
  );
}
