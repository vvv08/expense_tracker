export type NotificationType =
  | "request_received"
  | "request_accepted"
  | "request_rejected"
  | "trip_invite_received"
  | "trip_invite_accepted"
  | "trip_invite_rejected"
  | "trip_deleted"
  | "expense_added"
  | "expense_deleted"
  | "payment_recorded";

export type AppNotification = {
  id: string;
  type: NotificationType;
  actorUsername: string;
  /** Set for trip notifications; kept even after the trip is deleted. */
  tripName: string | null;
  /** Expense notifications: the expense's description. */
  expenseDescription: string | null;
  /** Expense notifications: the recipient's share or the payment, in paise. */
  amountPaise: number | null;
  createdAt: string;
  read: boolean;
};
