export type NotificationType =
  "request_received" | "request_accepted" | "request_rejected";

export type AppNotification = {
  id: string;
  type: NotificationType;
  actorUsername: string;
  createdAt: string;
  read: boolean;
};
