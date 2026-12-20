/** How the signed-in user is related to another user. */
export type Relationship =
  "none" | "friend" | "request_sent" | "request_received";

export type SearchResult = {
  userId: string;
  username: string;
  relationship: Relationship;
  /** Set when there is a pending request between the two users. */
  requestId?: string;
};

export type PanelEntry = {
  requestId: string;
  userId: string;
  username: string;
  since: string;
};

export type FriendsPanelData = {
  friends: PanelEntry[];
  pending: PanelEntry[];
  sent: PanelEntry[];
};

export type FriendInfo = {
  username: string;
  email: string;
  phone: string;
  friendsSince: string;
};
