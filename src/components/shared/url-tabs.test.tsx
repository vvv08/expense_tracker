import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { UrlTabs } from "./url-tabs";

const search = vi.hoisted(() => ({ current: "tab=b" }));
vi.mock("next/navigation", () => ({
  usePathname: () => "/things",
  useSearchParams: () => new URLSearchParams(search.current),
}));

const parse = (v: unknown) => (v === "a" || v === "b" ? v : "a");
const tabs = [
  {
    value: "a" as const,
    label: "Alpha",
    count: 0,
    content: <p>alpha content</p>,
  },
  {
    value: "b" as const,
    label: "Beta",
    count: 2,
    content: <p>beta content</p>,
  },
];

describe("UrlTabs", () => {
  it("opens the tab named in the URL and shows counts", () => {
    render(<UrlTabs tabs={tabs} parse={parse} />);
    expect(screen.getByRole("tab", { name: /Beta\s*2/ })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    expect(screen.getByText("beta content")).toBeInTheDocument();
  });

  it("writes the selected tab to the URL", async () => {
    const replace = vi.spyOn(window.history, "replaceState");
    render(<UrlTabs tabs={tabs} parse={parse} />);
    await userEvent.click(screen.getByRole("tab", { name: "Alpha" }));
    expect(screen.getByText("alpha content")).toBeInTheDocument();
    expect(replace).toHaveBeenCalledWith(null, "", "/things?tab=a");
  });
});
