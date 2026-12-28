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

  it("keeps a section highlighted on its sub-pages when it matches by prefix", () => {
    render(
      <SectionNav
        label="Expense sections"
        items={[
          { href: "/trips", label: "Exact only" },
          { href: "/trips/pen", label: "Not a path prefix", match: "prefix" },
          { href: "/trips", label: "Prefix", match: "prefix" },
        ]}
      />,
    );
    expect(
      screen.getByRole("link", { name: "Exact only" }),
    ).not.toHaveAttribute("aria-current");
    expect(
      screen.getByRole("link", { name: "Not a path prefix" }),
    ).not.toHaveAttribute("aria-current");
    expect(screen.getByRole("link", { name: "Prefix" })).toHaveAttribute(
      "aria-current",
      "page",
    );
  });

  it("also highlights an item on its extra paths", () => {
    render(
      <SectionNav
        label="Expense sections"
        items={[
          {
            href: "/trips/t/expense",
            label: "Overall expense",
            activeOn: ["/trips"],
          },
          { href: "/elsewhere", label: "Elsewhere", activeOn: ["/trip"] },
        ]}
      />,
    );
    // The mocked pathname is /trips/pending.
    expect(
      screen.getByRole("link", { name: "Overall expense" }),
    ).toHaveAttribute("aria-current", "page");
    expect(screen.getByRole("link", { name: "Elsewhere" })).not.toHaveAttribute(
      "aria-current",
    );
  });
});
