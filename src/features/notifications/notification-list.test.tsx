import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { NotificationList } from "./notification-list";
import type { AppNotification } from "./types";

const base = {
  createdAt: "2026-12-20T10:00:00Z",
  read: true,
  tripName: null,
  expenseDescription: null,
  amountPaise: null,
};

function note(
  n: Partial<AppNotification> &
    Pick<AppNotification, "id" | "type" | "actorUsername">,
) {
  return { ...base, ...n };
}

describe("NotificationList", () => {
  it("describes friend notifications and marks unread ones", () => {
    render(
      <NotificationList
        notifications={[
          note({
            id: "1",
            type: "request_accepted",
            actorUsername: "bob",
            read: false,
          }),
          note({ id: "2", type: "request_rejected", actorUsername: "carol" }),
          note({ id: "3", type: "request_received", actorUsername: "dev" }),
        ]}
      />,
    );
    const items = screen.getAllByRole("listitem");
    expect(items[0]).toHaveTextContent(
      "bob accepted your friend request (new)",
    );
    expect(items[1]).toHaveTextContent("carol rejected your friend request");
    expect(items[1]).not.toHaveTextContent("(new)");
    expect(items[2]).toHaveTextContent("dev sent you a friend request");
  });

  it("describes trip notifications with the trip name", () => {
    render(
      <NotificationList
        notifications={[
          note({
            id: "1",
            type: "trip_invite_received",
            actorUsername: "asha",
            tripName: "Goa",
          }),
          note({
            id: "2",
            type: "trip_invite_accepted",
            actorUsername: "bob",
            tripName: "Goa",
          }),
          note({
            id: "3",
            type: "trip_invite_rejected",
            actorUsername: "carol",
            tripName: "Goa",
          }),
          note({
            id: "4",
            type: "trip_deleted",
            actorUsername: "asha",
            tripName: "Manali",
          }),
        ]}
      />,
    );
    const items = screen.getAllByRole("listitem");
    expect(items[0]).toHaveTextContent("asha invited you to Goa");
    expect(items[1]).toHaveTextContent("bob accepted your invite to Goa");
    expect(items[2]).toHaveTextContent("carol rejected your invite to Goa");
    expect(items[3]).toHaveTextContent("asha deleted Manali");
  });

  it("describes expense notifications with the share or payment", () => {
    render(
      <NotificationList
        notifications={[
          note({
            id: "1",
            type: "expense_added",
            actorUsername: "asha",
            tripName: "Goa",
            expenseDescription: "Dinner",
            amountPaise: 33333,
          }),
          note({
            id: "2",
            type: "expense_deleted",
            actorUsername: "asha",
            tripName: "Goa",
            expenseDescription: "Dinner",
            amountPaise: 33333,
          }),
          note({
            id: "3",
            type: "payment_recorded",
            actorUsername: "bob",
            tripName: "Goa",
            amountPaise: 50000,
          }),
        ]}
      />,
    );
    const items = screen.getAllByRole("listitem");
    expect(items[0]).toHaveTextContent(
      "asha added Dinner in Goa, your share ₹333.33",
    );
    expect(items[1]).toHaveTextContent(
      "asha deleted Dinner in Goa (your share was ₹333.33)",
    );
    expect(items[2]).toHaveTextContent(
      "bob recorded your payment of ₹500.00 in Goa",
    );
  });

  it("shows an empty state", () => {
    render(<NotificationList notifications={[]} />);
    expect(screen.getByText("No notifications yet.")).toBeInTheDocument();
  });
});
