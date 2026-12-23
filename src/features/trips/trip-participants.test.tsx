import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import * as actions from "./actions";
import { TripParticipants } from "./trip-participants";
import type { TripDetail } from "./types";

vi.mock("./actions", () => ({
  cancelTripInvite: vi.fn().mockResolvedValue({ ok: true }),
}));

const BOB = "11111111-1111-4111-8111-111111111111";
const CAROL = "22222222-2222-4222-8222-222222222222";
const DEV = "44444444-4444-4444-8444-444444444444";

const trip = (overrides: Partial<TripDetail> = {}): TripDetail => ({
  id: "33333333-3333-4333-8333-333333333333",
  name: "Goa",
  status: "pending",
  creatorUsername: "asha",
  isCreator: true,
  participants: [
    { userId: BOB, username: "bob", status: "accepted" },
    { userId: CAROL, username: "carol", status: "invited" },
    { userId: DEV, username: "dev", status: "rejected" },
  ],
  ...overrides,
});

describe("TripParticipants", () => {
  it("lists the creator and each participant's status", () => {
    render(<TripParticipants trip={trip()} />);
    expect(screen.getByText("Creator")).toBeInTheDocument();
    expect(screen.getByText("Going")).toBeInTheDocument();
    expect(screen.getByText("Pending")).toBeInTheDocument();
    expect(screen.getByText("Rejected")).toBeInTheDocument();
  });

  it("lets the creator cancel only pending invites", async () => {
    render(<TripParticipants trip={trip()} />);
    expect(
      screen.getAllByRole("button", { name: /Cancel invite/ }),
    ).toHaveLength(1);
    await userEvent.click(
      screen.getByRole("button", { name: "Cancel invite for carol" }),
    );
    expect(actions.cancelTripInvite).toHaveBeenCalledWith(trip().id, CAROL);
  });

  it("offers no buttons to participants", () => {
    render(<TripParticipants trip={trip({ isCreator: false })} />);
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });

  it("says when the creator is alone", () => {
    render(<TripParticipants trip={trip({ participants: [] })} />);
    expect(screen.getByText("Just you on this trip.")).toBeInTheDocument();
  });
});
