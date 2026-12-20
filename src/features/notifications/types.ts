export type NotificationType =
  | "request_received"
  | "request_accepted"
  | "request_rejected"
  | "trip_invite_received"
  | "trip_invite_accepted"
  | "trip_invite_rejected"
  | "trip_deleted";

export type AppNotification = {
  id: string;
  type: NotificationType;
  actorUsername: string;
  /** Set for trip notifications; kept even after the trip is deleted. */
  tripName: string | null;
  createdAt: string;
  read: boolean;
};
