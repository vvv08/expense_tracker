import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";

import { SectionsDrawer } from "./sections-drawer";

function setup() {
  render(
    <SectionsDrawer title="Trips">
      <a href="#ongoing">Ongoing</a>
    </SectionsDrawer>,
  );
}

describe("SectionsDrawer", () => {
  it("opens with the area's sections", async () => {
    setup();
    expect(
      screen.queryByRole("link", { name: "Ongoing" }),
    ).not.toBeInTheDocument();
    await userEvent.click(
      screen.getByRole("button", { name: "Trips sections" }),
    );
    expect(
      await screen.findByRole("link", { name: "Ongoing" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Trips", { selector: "h2" })).toBeInTheDocument();
  });

  it("closes with the × button", async () => {
    setup();
    await userEvent.click(
      screen.getByRole("button", { name: "Trips sections" }),
    );
    await userEvent.click(
      await screen.findByRole("button", { name: "Close sections" }),
    );
    await waitFor(() =>
      expect(
        screen.queryByRole("link", { name: "Ongoing" }),
      ).not.toBeInTheDocument(),
    );
  });

  it("closes when a section is chosen", async () => {
    setup();
    await userEvent.click(
      screen.getByRole("button", { name: "Trips sections" }),
    );
    await userEvent.click(await screen.findByRole("link", { name: "Ongoing" }));
    await waitFor(() =>
      expect(
        screen.queryByRole("link", { name: "Ongoing" }),
      ).not.toBeInTheDocument(),
    );
  });
});
