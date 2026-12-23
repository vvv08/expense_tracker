import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { SectionNav } from "./section-nav";

vi.mock("next/navigation", () => ({ usePathname: () => "/trips/pending" }));

describe("SectionNav", () => {
  it("lists sections with counts and marks the current one", () => {
    render(
      <SectionNav
        label="Trips sections"
        title="My trip"
        items={[
          { href: "/trips/new", label: "Create trip" },
          { href: "/trips", label: "Ongoing", count: 0 },
          { href: "/trips/pending", label: "Participation pending", count: 2 },
        ]}
      />,
    );
    expect(
      screen.getByRole("navigation", { name: "Trips sections" }),
    ).toBeInTheDocument();
    expect(screen.getByText("My trip")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Create trip" })).toHaveAttribute(
      "href",
      "/trips/new",
    );
    expect(
      screen.getByRole("link", { name: "Ongoing, 0" }),
    ).not.toHaveAttribute("aria-current");
    expect(
      screen.getByRole("link", { name: "Participation pending, 2" }),
    ).toHaveAttribute("aria-current", "page");
  });
});
