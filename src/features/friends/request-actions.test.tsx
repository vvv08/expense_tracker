import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import * as actions from "./actions";
import { RequestActions } from "./request-actions";

vi.mock("./actions", () => ({
  sendRequest: vi.fn().mockResolvedValue({ ok: true }),
  acceptRequest: vi.fn().mockResolvedValue({ ok: true }),
  rejectRequest: vi.fn().mockResolvedValue({ ok: true }),
  cancelRequest: vi.fn().mockResolvedValue({ ok: true }),
  removeFriend: vi.fn().mockResolvedValue({ ok: true }),
}));

const USER = "11111111-1111-4111-8111-111111111111";
const REQUEST = "22222222-2222-4222-8222-222222222222";

describe("RequestActions", () => {
  beforeEach(() => vi.clearAllMocks());

  it("offers Add friend to a stranger", async () => {
    render(<RequestActions username="bob" userId={USER} relationship="none" />);
    await userEvent.click(screen.getByRole("button", { name: "Add friend" }));
    expect(actions.sendRequest).toHaveBeenCalledWith(USER);
  });

  it("shows Requested with Cancel for a sent request", async () => {
    render(
      <RequestActions
        username="bob"
        userId={USER}
        relationship="request_sent"
        requestId={REQUEST}
      />,
    );
    expect(screen.getByText("Requested")).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Add friend" }),
    ).not.toBeInTheDocument();
    await userEvent.click(
      screen.getByRole("button", { name: "Cancel request to bob" }),
    );
    expect(actions.cancelRequest).toHaveBeenCalledWith(REQUEST);
  });

  it("offers only Accept and Reject for a received request", async () => {
    render(
      <RequestActions
        username="bob"
        userId={USER}
        relationship="request_received"
        requestId={REQUEST}
      />,
    );
    expect(
      screen.queryByRole("button", { name: "Add friend" }),
    ).not.toBeInTheDocument();
    await userEvent.click(
      screen.getByRole("button", { name: "Accept request from bob" }),
    );
    expect(actions.acceptRequest).toHaveBeenCalledWith(REQUEST);
    await userEvent.click(
      screen.getByRole("button", { name: "Reject request from bob" }),
    );
    expect(actions.rejectRequest).toHaveBeenCalledWith(REQUEST);
  });

  it("asks for confirmation before removing a friend", async () => {
    render(
      <RequestActions username="bob" userId={USER} relationship="friend" />,
    );
    await userEvent.click(screen.getByRole("button", { name: "Remove bob" }));
    expect(actions.removeFriend).not.toHaveBeenCalled();

    await userEvent.click(
      await screen.findByRole("button", { name: "Remove" }),
    );
    expect(actions.removeFriend).toHaveBeenCalledWith(USER);
  });

  it("shows the error when an action fails", async () => {
    vi.mocked(actions.sendRequest).mockResolvedValueOnce({
      ok: false,
      error: "Could not send the request.",
    });
    render(<RequestActions username="bob" userId={USER} relationship="none" />);
    await userEvent.click(screen.getByRole("button", { name: "Add friend" }));
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Could not send the request.",
    );
  });
});
