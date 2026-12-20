import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { FriendInfoButton } from "./friend-info-button";

vi.mock("./actions", () => ({ getFriendInfoAction: vi.fn() }));

const BOB = "11111111-1111-4111-8111-111111111111";
const info = {
  username: "bob",
  email: "bob@example.com",
  phone: "9876543210",
  friendsSince: "2026-12-21T10:00:00Z",
};

describe("FriendInfoButton", () => {
  it("loads and shows the friend's details when opened", async () => {
    const load = vi.fn().mockResolvedValue(info);
    render(<FriendInfoButton userId={BOB} username="bob" load={load} />);
    expect(load).not.toHaveBeenCalled();

    await userEvent.click(
      screen.getByRole("button", { name: "View info for bob" }),
    );
    expect(load).toHaveBeenCalledWith(BOB);
    expect(await screen.findByText("bob@example.com")).toBeInTheDocument();
    expect(screen.getByText("9876543210")).toBeInTheDocument();
    expect(screen.getByText("Friends since")).toBeInTheDocument();
    expect(screen.getByText(/2026/)).toHaveAttribute(
      "dateTime",
      info.friendsSince,
    );
  });

  it("copies email and phone", async () => {
    const user = userEvent.setup();
    const writeText = vi
      .spyOn(navigator.clipboard, "writeText")
      .mockResolvedValue();
    render(
      <FriendInfoButton
        userId={BOB}
        username="bob"
        load={vi.fn().mockResolvedValue(info)}
      />,
    );

    await user.click(screen.getByRole("button", { name: "View info for bob" }));
    await user.click(await screen.findByRole("button", { name: "Copy email" }));
    expect(writeText).toHaveBeenCalledWith("bob@example.com");
    expect(
      await screen.findByRole("button", { name: "Email copied" }),
    ).toHaveTextContent("Copied");

    await user.click(screen.getByRole("button", { name: "Copy phone number" }));
    expect(writeText).toHaveBeenCalledWith("9876543210");
  });

  it("says when the info isn't available", async () => {
    render(
      <FriendInfoButton
        userId={BOB}
        username="bob"
        load={vi.fn().mockResolvedValue(null)}
      />,
    );
    await userEvent.click(
      screen.getByRole("button", { name: "View info for bob" }),
    );
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "bob may no longer be your friend",
    );
  });
});
