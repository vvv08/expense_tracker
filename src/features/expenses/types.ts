import type { ExpenseKind } from "./schemas";

export type Named = { id: string; name: string; createdBy: string };
export type Member = { userId: string; username: string; isMe: boolean };

export type ExpenseSetup = {
  tripId: string;
  tripName: string;
  tripStatus: "pending" | "ongoing" | "completed";
  minDate: string;
  today: string;
  categories: Named[];
  paymentModes: Named[];
  members: Member[];
};

export type MyExpense = {
  id: string;
  description: string;
  amountPaise: number;
  kind: ExpenseKind;
  spentOn: string;
  category: string;
  paymentMode: string;
  splitWith: string[];
};

export type ExpenseReport = {
  sharedTotal: number;
  myIndividualTotal: number;
  myTotal: number;
  categories: { name: string; shared: number; withMine: number }[];
  participants: {
    userId: string;
    username: string;
    isMe: boolean;
    paid: number;
    share: number;
    balance: number;
  }[];
};
