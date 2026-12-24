"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { useId } from "react";

import { Button } from "@/components/ui/button";

import { PAGE_SIZES, type PageSize, type Pagination } from "./use-pagination";

/** "1–10 of 24", Previous / Next and rows per page. Nothing when 10 or fewer. */
export function PaginationControls({
  pagination,
  label,
}: {
  pagination: Pagination;
  label: string;
}) {
  const sizeId = useId();
  const { count, page, pages, start, end, pageSize, setPage, setPageSize } =
    pagination;
  if (count <= PAGE_SIZES[0]) return null;

  return (
    <nav
      aria-label={`${label} pages`}
      className="flex flex-wrap items-center justify-between gap-2 pt-2 text-sm"
    >
      <p aria-live="polite" className="text-muted-foreground tabular-nums">
        {start + 1}–{end} of {count}
      </p>
      <div className="flex items-center gap-2">
        <label htmlFor={sizeId} className="sr-only">
          Rows per page
        </label>
        <select
          id={sizeId}
          value={pageSize}
          onChange={(e) => setPageSize(Number(e.target.value) as PageSize)}
          className="bg-background h-11 rounded-lg border px-2 text-sm"
        >
          {PAGE_SIZES.map((size) => (
            <option key={size} value={size}>
              {size} / page
            </option>
          ))}
        </select>
        <Button
          type="button"
          variant="outline"
          className="h-11 px-3"
          disabled={page <= 1}
          onClick={() => setPage(page - 1)}
        >
          <ChevronLeft aria-hidden />
          Previous
        </Button>
        <Button
          type="button"
          variant="outline"
          className="h-11 px-3"
          disabled={page >= pages}
          onClick={() => setPage(page + 1)}
        >
          Next
          <ChevronRight aria-hidden />
        </Button>
      </div>
    </nav>
  );
}
