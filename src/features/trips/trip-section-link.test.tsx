import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { TripSectionLink } from "./trip-section-link";

describe("TripSectionLink", () => {
  it("links to the sub-page with its title and subtitle", () => {
    render(
      <ul>
        <TripSectionLink
          href="/trips/t1/participants"
          title="Participants"
          subtitle="3 going · 1 pending"
        />
      </ul>,
    );
    const link = screen.getByRole("link", { name: /Participants/ });
    expect(link).toHaveAttribute("href", "/trips/t1/participants");
    expect(link).toHaveTextContent("3 going · 1 pending");
  });
});
