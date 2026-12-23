import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import * as actions from "./actions";
import { TripActions } from "./trip-actions";
import type { TripDetail } from "./types";

vi.mock("./actions", () => ({
  completeTrip: vi.fn().mockResolvedValue({ ok: true }),
  deleteTrip: vi.fn().mockResolvedValue({ ok: true }),
}));

const trip = (overrides: Partial<TripDetail> = {}): TripDetail => ({
  id: "33333333-3333-4333-8333-333333333333",
  name: "Goa",
  status: "ongoing",
  creatorUsername: "asha",
  isCreator: true,
  participants: [],
  ...overrides,
});

describe("TripActions", () => {
  beforeEach(() => vi.clearAllMocks());

  it("lets the creator complete an ongoing trip after confirming", async () => {
    render(<TripActions trip={trip()} />);
    await userEvent.click(
      screen.getByRole("button", { name: "Mark as completed" }),
    );
    expect(actions.completeTrip).not.toHaveBeenCalled();
    await userEvent.click(
      screen
        .getByRole("alertdialog")
        .querySelector("[data-slot=alert-dialog-action]") as HTMLElement,
    );
    expect(actions.completeTrip).toHaveBeenCalledWith(trip().id);
  });

  it("lets the creator delete after confirming", async () => {
    render(<TripActions trip={trip()} />);
    await userEvent.click(screen.getByRole("button", { name: "Delete trip" }));
    expect(actions.deleteTrip).not.toHaveBeenCalled();
    await userEvent.click(
      screen
        .getByRole("alertdialog")
        .querySelector("[data-slot=alert-dialog-action]") as HTMLElement,
    );
    expect(actions.deleteTrip).toHaveBeenCalledWith(trip().id);
  });

  it("offers only Delete on a pending trip", () => {
    render(<TripActions trip={trip({ status: "pending" })} />);
    expect(
      screen.getByRole("button", { name: "Delete trip" }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Mark as completed" }),
    ).not.toBeInTheDocument();
  });

  it("explains that a completed trip has no actions", () => {
    render(<TripActions trip={trip({ status: "completed" })} />);
    expect(
      screen.getByText("This trip is completed. No actions available."),
    ).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });

  it("tells participants only the creator can act", () => {
    render(<TripActions trip={trip({ isCreator: false })} />);
    expect(
      screen.getByText("Only asha can complete or delete this trip."),
    ).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });
});
