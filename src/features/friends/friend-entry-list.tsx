import { PersonRow } from "@/components/shared/person-row";

import { FriendInfoButton } from "./friend-info-button";
import { RequestActions } from "./request-actions";
import type { PanelEntry, Relationship } from "./types";

type FriendEntryListProps = {
  entries: PanelEntry[];
  relationship: Relationship;
  empty: string;
};

/** One Friends section's list: friends (Info, Remove), pending (Accept, Reject) or sent (Cancel). */
export function FriendEntryList({
  entries,
  relationship,
  empty,
}: FriendEntryListProps) {
  if (entries.length === 0) {
    return (
      <p className="bg-card text-muted-foreground rounded-xl border px-4 py-8 text-center text-sm">
        {empty}
      </p>
    );
  }
  return (
    <ul className="bg-card divide-y rounded-xl border px-4">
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
