import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { FriendsPanel } from "./friends-panel";
import type { FriendsPanelData } from "./types";

vi.mock("./actions", () => ({ getFriendInfoAction: vi.fn() }));
vi.mock("next/navigation", () => ({
  usePathname: () => "/friends",
  useSearchParams: () => new URLSearchParams(),
}));

const entry = (n: number, username: string) => ({
  requestId: `00000000-0000-4000-8000-00000000000${n}`,
  userId: `10000000-0000-4000-8000-00000000000${n}`,
  username,
  since: "2026-12-20T00:00:00Z",
});

const data: FriendsPanelData = {
  friends: [entry(1, "asha")],
  pending: [entry(2, "bob"), entry(3, "carol")],
  sent: [],
};

describe("FriendsPanel", () => {
  it("shows three tabs with counts, starting on Friends", () => {
    render(<FriendsPanel data={data} />);
    expect(screen.getByRole("tab", { name: /Friends\s*1/ })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    expect(
      screen.getByRole("tab", { name: /Request pending\s*2/ }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("tab", { name: "Requests sent" }),
    ).toBeInTheDocument();
    expect(screen.getByText("asha")).toBeInTheDocument();
  });

  it("switches tabs and shows each list or its empty state", async () => {
    render(<FriendsPanel data={data} />);

    await userEvent.click(screen.getByRole("tab", { name: /Request pending/ }));
    expect(
      screen.getByRole("button", { name: "Accept request from bob" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Reject request from carol" }),
    ).toBeInTheDocument();

    await userEvent.click(screen.getByRole("tab", { name: "Requests sent" }));
    expect(
      screen.getByText("You have no unanswered requests."),
    ).toBeInTheDocument();
  });
});
