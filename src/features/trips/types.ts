export type TripStatus = "pending" | "ongoing" | "completed";
export type ParticipantStatus = "invited" | "accepted" | "rejected";

export type TripSummary = {
  id: string;
  name: string;
  status: TripStatus;
  creatorUsername: string;
  isCreator: boolean;
  /** Accepted participants plus the creator. */
  goingCount: number;
  pendingCount: number;
};

export type MyTrips = Record<TripStatus, TripSummary[]>;

export type TripRequest = {
  id: string;
  name: string;
  creatorUsername: string;
  participants: { username: string; status: "invited" | "accepted" }[];
};

export type TripDetail = {
  id: string;
  name: string;
  status: TripStatus;
  creatorUsername: string;
  isCreator: boolean;
  participants: {
    userId: string;
    username: string;
    status: ParticipantStatus;
  }[];
};
