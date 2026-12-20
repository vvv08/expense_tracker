import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { NotificationList } from "./notification-list";

describe("NotificationList", () => {
  it("describes each notification and marks unread ones", () => {
    render(
      <NotificationList
        notifications={[
          {
            id: "1",
            type: "request_accepted",
            actorUsername: "bob",
            createdAt: "2026-12-20T10:00:00Z",
            read: false,
          },
          {
            id: "2",
            type: "request_rejected",
            actorUsername: "carol",
            createdAt: "2026-12-19T10:00:00Z",
            read: true,
          },
          {
            id: "3",
            type: "request_received",
            actorUsername: "dev",
            createdAt: "2026-12-18T10:00:00Z",
            read: true,
          },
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

  it("shows an empty state", () => {
    render(<NotificationList notifications={[]} />);
    expect(screen.getByText("No notifications yet.")).toBeInTheDocument();
  });
});
