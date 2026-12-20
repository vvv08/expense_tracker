import { render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { BottomNav } from "./app-nav";

const pathname = vi.hoisted(() => ({ current: "/friends" }));
vi.mock("next/navigation", () => ({ usePathname: () => pathname.current }));

describe("BottomNav", () => {
  it("shows Friends then Trips and marks the current page", () => {
    pathname.current = "/trips";
    render(<BottomNav />);

    const links = within(
      screen.getByRole("navigation", { name: "Main" }),
    ).getAllByRole("link");
    expect(links.map((link) => link.textContent)).toEqual(["Friends", "Trips"]);
    expect(screen.getByRole("link", { name: "Trips" })).toHaveAttribute(
      "aria-current",
      "page",
    );
    expect(screen.getByRole("link", { name: "Friends" })).not.toHaveAttribute(
      "aria-current",
    );
  });
});
