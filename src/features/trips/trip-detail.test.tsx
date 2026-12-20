import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import * as actions from "./actions";
import { TripDetail } from "./trip-detail";
import type { TripDetail as Trip } from "./types";

vi.mock("./actions", () => ({
  cancelTripInvite: vi.fn().mockResolvedValue({ ok: true }),
  completeTrip: vi.fn().mockResolvedValue({ ok: true }),
  deleteTrip: vi.fn().mockResolvedValue({ ok: true }),
}));

const BOB = "11111111-1111-4111-8111-111111111111";
const CAROL = "22222222-2222-4222-8222-222222222222";

const trip = (overrides: Partial<Trip> = {}): Trip => ({
  id: "33333333-3333-4333-8333-333333333333",
  name: "Goa",
  status: "pending",
  creatorUsername: "asha",
  isCreator: true,
  participants: [
    { userId: BOB, username: "bob", status: "accepted" },
    { userId: CAROL, username: "carol", status: "invited" },
  ],
  ...overrides,
});

describe("TripDetail", () => {
  beforeEach(() => vi.clearAllMocks());

  it("lists participants with their status", () => {
    render(
      <TripDetail
        trip={trip({
          participants: [
            ...trip().participants,
            {
              userId: "44444444-4444-4444-8444-444444444444",
              username: "dev",
              status: "rejected",
            },
          ],
        })}
      />,
    );
    expect(screen.getByText("Participation pending")).toBeInTheDocument();
    expect(screen.getByText("Going")).toBeInTheDocument();
    expect(screen.getByText("Pending")).toBeInTheDocument();
    expect(screen.getByText("Rejected")).toBeInTheDocument();
  });

  it("lets the creator cancel a pending invite and delete a pending trip", async () => {
    render(<TripDetail trip={trip()} />);
    expect(
      screen.queryByRole("button", { name: "Mark as completed" }),
    ).not.toBeInTheDocument();

    await userEvent.click(
      screen.getByRole("button", { name: "Cancel invite for carol" }),
    );
    expect(actions.cancelTripInvite).toHaveBeenCalledWith(trip().id, CAROL);

    await userEvent.click(screen.getByRole("button", { name: "Delete trip" }));
    expect(actions.deleteTrip).not.toHaveBeenCalled();
    await userEvent.click(
      await screen.findByRole("button", { name: "Delete trip" }),
    );
    expect(actions.deleteTrip).toHaveBeenCalledWith(trip().id);
  });

  it("asks before marking an ongoing trip completed", async () => {
    render(<TripDetail trip={trip({ status: "ongoing" })} />);
    await userEvent.click(
      screen.getByRole("button", { name: "Mark as completed" }),
    );
    expect(actions.completeTrip).not.toHaveBeenCalled();
    await userEvent.click(
      await screen.findByRole("button", { name: "Mark as completed" }),
    );
    expect(actions.completeTrip).toHaveBeenCalledWith(trip().id);
  });

  it("offers no actions on a completed trip", () => {
    render(<TripDetail trip={trip({ status: "completed" })} />);
    expect(
      screen.queryByRole("button", { name: "Delete trip" }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Mark as completed" }),
    ).not.toBeInTheDocument();
  });

  it("offers no creator actions to participants", () => {
    render(<TripDetail trip={trip({ isCreator: false, status: "ongoing" })} />);
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.getByText("Created by asha")).toBeInTheDocument();
  });
});
