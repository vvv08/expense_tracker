import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { CreateTripForm } from "./create-trip-form";

vi.mock("./actions", () => ({ createTrip: vi.fn() }));

const friends = [
  { userId: "11111111-1111-4111-8111-111111111111", username: "bob" },
  { userId: "22222222-2222-4222-8222-222222222222", username: "carol" },
];

async function next() {
  await userEvent.click(screen.getByRole("button", { name: "Next" }));
}

describe("CreateTripForm", () => {
  it("requires a name before moving on", async () => {
    render(<CreateTripForm friends={friends} action={vi.fn()} />);
    await next();
    expect(
      await screen.findByText("Give your trip a name"),
    ).toBeInTheDocument();
    expect(screen.getByText("Step 1 of 3")).toBeInTheDocument();
  });

  it("asks the name, then friends, then reviews and creates", async () => {
    const action = vi.fn().mockResolvedValue({ ok: true });
    render(<CreateTripForm friends={friends} action={action} />);

    await userEvent.type(screen.getByLabelText("Trip name"), "Goa");
    await next();
    await userEvent.click(
      await screen.findByRole("checkbox", { name: "carol" }),
    );
    expect(screen.getByText("1 selected")).toBeInTheDocument();
    await next();

    expect(
      await screen.findByRole("heading", { name: "Review your answers" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Goa")).toBeInTheDocument();
    expect(screen.getByText("carol")).toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "Create trip" }));
    expect(action).toHaveBeenCalledWith({
      name: "Goa",
      participantIds: [friends[1]!.userId],
    });
  });

  it("allows a solo trip and says so in the review", async () => {
    const action = vi.fn().mockResolvedValue({ ok: true });
    render(<CreateTripForm friends={[]} action={action} />);
    await userEvent.type(screen.getByLabelText("Trip name"), "Solo");
    await next();
    expect(
      await screen.findByRole("link", { name: "add friends first" }),
    ).toHaveAttribute("href", "/friends");
    await next();
    expect(await screen.findByText("Just you")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Create trip" }));
    expect(action).toHaveBeenCalledWith({ name: "Solo", participantIds: [] });
  });
});
