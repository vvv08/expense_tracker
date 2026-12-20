import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import * as actions from "./actions";
import { TripRequestCard } from "./trip-request-card";

vi.mock("./actions", () => ({
  acceptTripInvite: vi.fn().mockResolvedValue({ ok: true }),
  rejectTripInvite: vi.fn().mockResolvedValue({ ok: true }),
}));

const request = {
  id: "33333333-3333-4333-8333-333333333333",
  name: "Goa",
  creatorUsername: "asha",
  participants: [
    { username: "bob", status: "accepted" as const },
    { username: "carol", status: "invited" as const },
  ],
};

describe("TripRequestCard", () => {
  it("shows the trip, creator and other participants", () => {
    render(
      <ul>
        <TripRequestCard request={request} />
      </ul>,
    );
    expect(screen.getByText("Goa")).toBeInTheDocument();
    expect(screen.getByText("Invited by asha")).toBeInTheDocument();
    expect(screen.getByText("bob · going")).toBeInTheDocument();
    expect(screen.getByText("carol · invited")).toBeInTheDocument();
  });

  it("accepts and rejects", async () => {
    render(
      <ul>
        <TripRequestCard request={request} />
      </ul>,
    );
    await userEvent.click(
      screen.getByRole("button", { name: "Accept invite to Goa" }),
    );
    expect(actions.acceptTripInvite).toHaveBeenCalledWith(request.id);
    await userEvent.click(
      screen.getByRole("button", { name: "Reject invite to Goa" }),
    );
    expect(actions.rejectTripInvite).toHaveBeenCalledWith(request.id);
  });
});
