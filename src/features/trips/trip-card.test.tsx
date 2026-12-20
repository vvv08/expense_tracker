import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { TripCard, tripCountsText } from "./trip-card";

describe("TripCard", () => {
  it("summarises who is going and pending", () => {
    expect(tripCountsText({ goingCount: 1, pendingCount: 0 })).toBe("1 going");
    expect(tripCountsText({ goingCount: 2, pendingCount: 3 })).toBe(
      "2 going · 3 pending",
    );
  });

  it("links to the trip and names the creator", () => {
    render(
      <ul>
        <TripCard
          trip={{
            id: "t1",
            name: "Goa",
            status: "ongoing",
            creatorUsername: "asha",
            isCreator: false,
            goingCount: 3,
            pendingCount: 0,
          }}
        />
      </ul>,
    );
    expect(screen.getByRole("link")).toHaveAttribute("href", "/trips/t1");
    expect(screen.getByText(/by asha · 3 going/)).toBeInTheDocument();
  });
});
