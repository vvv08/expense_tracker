"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { useState } from "react";

import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

import { PersonRow } from "./person-row";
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
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [tab, setTab] = useState<FriendsTab>(
    parseFriendsTab(searchParams.get("tab")),
  );

  const onTabChange = (value: unknown) => {
    const next = parseFriendsTab(value);
    setTab(next);
    const params = new URLSearchParams(searchParams);
    params.set("tab", next);
    window.history.replaceState(null, "", `${pathname}?${params.toString()}`);
  };

  return (
    <Tabs value={tab} onValueChange={onTabChange}>
      <TabsList className="h-auto! w-full">
        {TABS.map(({ value, label }) => (
          <TabsTrigger
            key={value}
            value={value}
            className="min-h-10 gap-1 px-1 text-xs sm:text-sm"
          >
            {label}
            {data[value].length > 0 ? (
              <Badge
                variant={value === "pending" ? "default" : "secondary"}
                className="h-5 min-w-5 px-1.5"
              >
                {data[value].length}
              </Badge>
            ) : null}
          </TabsTrigger>
        ))}
      </TabsList>
      {TABS.map(({ value, relationship, empty }) => (
        <TabsContent
          key={value}
          value={value}
          className="bg-card rounded-xl border px-4"
        >
          <EntryList
            entries={data[value]}
            relationship={relationship}
            empty={empty}
          />
        </TabsContent>
      ))}
    </Tabs>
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
