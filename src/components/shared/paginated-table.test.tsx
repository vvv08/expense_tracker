import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";

import { PaginatedTable } from "./paginated-table";

describe("PaginatedTable", () => {
  it("keeps the header and pages the body rows", async () => {
    render(
      <PaginatedTable
        label="Categories"
        head={
          <tr>
            <th>Category</th>
          </tr>
        }
        rows={Array.from({ length: 12 }, (_, i) => (
          <tr key={i}>
            <td>{`Category ${i + 1}`}</td>
          </tr>
        ))}
      />,
    );
    const table = screen.getByRole("table");
    expect(
      within(table).getByRole("columnheader", { name: "Category" }),
    ).toBeInTheDocument();
    expect(within(table).getAllByRole("row")).toHaveLength(11); // header + 10
    await userEvent.click(screen.getByRole("button", { name: "Next" }));
    expect(within(table).getAllByRole("row")).toHaveLength(3); // header + 2
    expect(within(table).getByText("Category 12")).toBeInTheDocument();
  });
});
