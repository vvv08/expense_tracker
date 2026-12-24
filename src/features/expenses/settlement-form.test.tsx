import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { SettlementForm } from "./settlement-form";

const BOB = "00000000-0000-4000-8000-000000000002";

describe("SettlementForm", () => {
  it("asks who paid and how much, reviews, then records", async () => {
    const action = vi.fn().mockResolvedValue({ ok: true });
    render(
      <SettlementForm
        others={[{ userId: BOB, username: "bob", isMe: false }]}
        action={action}
      />,
    );
    await userEvent.click(screen.getByRole("button", { name: "Next" }));
    expect(await screen.findByText("Choose who paid you")).toBeInTheDocument();

    await userEvent.click(screen.getByRole("radio", { name: "bob" }));
    await userEvent.click(screen.getByRole("button", { name: "Next" }));
    await userEvent.type(await screen.findByLabelText("Amount (₹)"), "1,500");
    await userEvent.click(screen.getByRole("button", { name: "Next" }));

    expect(await screen.findByText("₹1,500.00")).toBeInTheDocument();
    await userEvent.click(
      screen.getByRole("button", { name: "Record payment" }),
    );
    expect(action).toHaveBeenCalledWith({ payerId: BOB, amount: "1,500" });
  });
});
