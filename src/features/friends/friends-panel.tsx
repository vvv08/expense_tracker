"use client";

import { PersonRow } from "@/components/shared/person-row";

import { FriendInfoButton } from "./friend-info-button";
import { UrlTabs } from "@/components/shared/url-tabs";

import { RequestActions } from "./request-actions";
import { parseFriendsTab, type FriendsTab } from "./schemas";
import type { FriendsPanelData, PanelEntry, Relationship } from "./types";

const TABS: {
  value: FriendsTab;
  label: string;
  relationship: Relationship;
  empty: string;
}[] = [
  {
    value: "friends",
    label: "Friends",
    relationship: "friend",
    empty: "No friends yet. Search above to find people.",
  },
  {
    value: "pending",
    label: "Request pending",
    relationship: "request_received",
    empty: "No requests waiting for you.",
  },
  {
    value: "sent",
    label: "Requests sent",
    relationship: "request_sent",
    empty: "You have no unanswered requests.",
  },
];

type FriendsPanelProps = {
  data: FriendsPanelData;
};

export function FriendsPanel({ data }: FriendsPanelProps) {
  return (
    <UrlTabs
      parse={parseFriendsTab}
      tabs={TABS.map(({ value, label, relationship, empty }) => ({
        value,
        label,
        count: data[value].length,
        highlight: value === "pending",
        content: (
          <EntryList
            entries={data[value]}
            relationship={relationship}
            empty={empty}
          />
        ),
      }))}
    />
  );
}

function EntryList({
  entries,
  relationship,
  empty,
}: {
  entries: PanelEntry[];
  relationship: Relationship;
  empty: string;
}) {
  if (entries.length === 0) {
    return (
      <p className="text-muted-foreground py-8 text-center text-sm">{empty}</p>
    );
  }
  return (
    <ul className="divide-y">
      {entries.map((entry) => (
        <PersonRow key={entry.requestId} username={entry.username}>
          {relationship === "friend" ? (
            <FriendInfoButton userId={entry.userId} username={entry.username} />
          ) : null}
          <RequestActions
            username={entry.username}
            userId={entry.userId}
            relationship={relationship}
            requestId={entry.requestId}
          />
        </PersonRow>
      ))}
    </ul>
  );
}
