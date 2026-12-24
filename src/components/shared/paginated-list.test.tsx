import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";

import { PaginatedList } from "./paginated-list";

const rows = (n: number, prefix = "Item") =>
  Array.from({ length: n }, (_, i) => <li key={i}>{`${prefix} ${i + 1}`}</li>);

describe("PaginatedList", () => {
  it("shows everything and no controls at 10 rows or fewer", () => {
    render(<PaginatedList label="Things" items={rows(10)} />);
    expect(screen.getAllByRole("listitem")).toHaveLength(10);
    expect(
      screen.queryByRole("navigation", { name: "Things pages" }),
    ).not.toBeInTheDocument();
  });

  it("pages through rows with Previous and Next", async () => {
    render(<PaginatedList label="Things" items={rows(25)} />);
    expect(screen.getAllByRole("listitem")).toHaveLength(10);
    expect(screen.getByText("1–10 of 25")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Previous" })).toBeDisabled();

    await userEvent.click(screen.getByRole("button", { name: "Next" }));
    expect(screen.getByText("11–20 of 25")).toBeInTheDocument();
    expect(screen.getByText("Item 11")).toBeInTheDocument();
    expect(screen.queryByText("Item 10")).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "Next" }));
    expect(screen.getByText("21–25 of 25")).toBeInTheDocument();
    expect(screen.getAllByRole("listitem")).toHaveLength(5);
    expect(screen.getByRole("button", { name: "Next" })).toBeDisabled();

    await userEvent.click(screen.getByRole("button", { name: "Previous" }));
    expect(screen.getByText("11–20 of 25")).toBeInTheDocument();
  });

  it("changing rows per page goes back to page 1", async () => {
    render(<PaginatedList label="Things" items={rows(25)} />);
    await userEvent.click(screen.getByRole("button", { name: "Next" }));
    await userEvent.selectOptions(screen.getByLabelText("Rows per page"), "20");
    expect(screen.getByText("1–20 of 25")).toBeInTheDocument();
    await userEvent.selectOptions(screen.getByLabelText("Rows per page"), "50");
    expect(screen.getByText("1–25 of 25")).toBeInTheDocument();
    expect(screen.getAllByRole("listitem")).toHaveLength(25);
  });

  it("stays in range when rows disappear", async () => {
    const { rerender } = render(
      <PaginatedList label="Things" items={rows(21)} />,
    );
    await userEvent.click(screen.getByRole("button", { name: "Next" }));
    await userEvent.click(screen.getByRole("button", { name: "Next" }));
    expect(screen.getByText("21–21 of 21")).toBeInTheDocument();
    rerender(<PaginatedList label="Things" items={rows(20)} />);
    expect(screen.getByText("11–20 of 20")).toBeInTheDocument();
  });

  it("goes back to page 1 when the reset key changes", async () => {
    const { rerender } = render(
      <PaginatedList label="Results" items={rows(15)} resetKey="bo" />,
    );
    await userEvent.click(screen.getByRole("button", { name: "Next" }));
    expect(screen.getByText("11–15 of 15")).toBeInTheDocument();
    rerender(
      <PaginatedList
        label="Results"
        items={rows(15, "Other")}
        resetKey="bob"
      />,
    );
    expect(screen.getByText("1–10 of 15")).toBeInTheDocument();
  });

  it("starts at page 1 with 10 rows when shown again", async () => {
    const { unmount } = render(
      <PaginatedList label="Things" items={rows(25)} />,
    );
    await userEvent.selectOptions(screen.getByLabelText("Rows per page"), "20");
    unmount();
    render(<PaginatedList label="Things" items={rows(25)} />);
    expect(screen.getByText("1–10 of 25")).toBeInTheDocument();
  });
});
