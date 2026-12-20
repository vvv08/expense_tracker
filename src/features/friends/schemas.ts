import { z } from "zod";

export const searchQuerySchema = z
  .string()
  .trim()
  .min(1, "Type a username, email or phone number")
  .max(100, "Search is too long");

export const idSchema = z.uuid();

export const FRIENDS_TABS = ["friends", "pending", "sent"] as const;
export type FriendsTab = (typeof FRIENDS_TABS)[number];

export function parseFriendsTab(value: unknown): FriendsTab {
  return FRIENDS_TABS.includes(value as FriendsTab)
    ? (value as FriendsTab)
    : "friends";
}
