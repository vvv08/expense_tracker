import { z } from "zod";

export const tripNameSchema = z
  .string()
  .trim()
  .min(1, "Give your trip a name")
  .max(50, "Trip name must be 50 characters or fewer");

export const createTripSchema = z.object({
  name: tripNameSchema,
  participantIds: z.array(z.uuid()),
});

export type CreateTripInput = z.infer<typeof createTripSchema>;

export const tripIdSchema = z.uuid();

export const TRIPS_TABS = [
  "ongoing",
  "pending",
  "requests",
  "completed",
] as const;
export type TripsTab = (typeof TRIPS_TABS)[number];

export function parseTripsTab(value: unknown): TripsTab {
  return TRIPS_TABS.includes(value as TripsTab)
    ? (value as TripsTab)
    : "ongoing";
}

/** Participant lists arrive from the database as JSON; check their shape. */
export const requestParticipantsSchema = z.array(
  z.object({
    username: z.string(),
    status: z.enum(["invited", "accepted"]),
  }),
);

export const tripParticipantsSchema = z.array(
  z.object({
    user_id: z.uuid(),
    username: z.string(),
    status: z.enum(["invited", "accepted", "rejected"]),
  }),
);
