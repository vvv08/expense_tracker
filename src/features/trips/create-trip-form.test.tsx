import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { CreateTripForm } from "./create-trip-form";

vi.mock("./actions", () => ({ createTrip: vi.fn() }));

const friends = [
  { userId: "11111111-1111-4111-8111-111111111111", username: "bob" },
  { userId: "22222222-2222-4222-8222-222222222222", username: "carol" },
];

describe("CreateTripForm", () => {
  it("requires a name", async () => {
    const action = vi.fn();
    render(<CreateTripForm friends={friends} action={action} />);
    await userEvent.click(screen.getByRole("button", { name: "Create trip" }));
    expect(
      await screen.findByText("Give your trip a name"),
    ).toBeInTheDocument();
    expect(action).not.toHaveBeenCalled();
  });

  it("creates a trip with the selected friends", async () => {
    const action = vi.fn().mockResolvedValue({ ok: true });
    render(<CreateTripForm friends={friends} action={action} />);

    await userEvent.type(screen.getByLabelText("Trip name"), "Goa");
    await userEvent.click(screen.getByRole("checkbox", { name: "bob" }));
    await userEvent.click(screen.getByRole("checkbox", { name: "carol" }));
    await userEvent.click(screen.getByRole("checkbox", { name: "bob" }));
    expect(screen.getByText("1 selected")).toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "Create trip" }));
    expect(action).toHaveBeenCalledWith({
      name: "Goa",
      participantIds: [friends[1]!.userId],
    });
  });

  it("allows a solo trip when you have no friends", async () => {
    const action = vi.fn().mockResolvedValue({ ok: true });
    render(<CreateTripForm friends={[]} action={action} />);
    expect(
      screen.getByRole("link", { name: "add friends first" }),
    ).toHaveAttribute("href", "/friends");

    await userEvent.type(screen.getByLabelText("Trip name"), "Solo");
    await userEvent.click(screen.getByRole("button", { name: "Create trip" }));
    expect(action).toHaveBeenCalledWith({ name: "Solo", participantIds: [] });
  });

  it("shows a server error", async () => {
    const action = vi
      .fn()
      .mockResolvedValue({ ok: false, error: "Could not create the trip." });
    render(<CreateTripForm friends={friends} action={action} />);
    await userEvent.type(screen.getByLabelText("Trip name"), "Goa");
    await userEvent.click(screen.getByRole("button", { name: "Create trip" }));
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Could not create the trip.",
    );
  });
});
