"use client";

import type { ReactNode } from "react";

import { PaginationControls } from "./pagination-controls";
import { usePagination } from "./use-pagination";

type PaginatedListProps = {
  /** Names the list for the page controls, e.g. "Friends". */
  label: string;
  /** Rendered <li> rows (each with a key); Server Components can pass them pre-rendered. */
  items: ReactNode[];
  className?: string;
  /** Accessible name for the <ul>, when the list needs one. */
  listLabel?: string;
  /** Changing it returns to page 1 (e.g. the search text). */
  resetKey?: unknown;
};

/** A list showing one page of rows at a time (10 / 20 / 50). */
export function PaginatedList({
  label,
  items,
  className,
  listLabel,
  resetKey,
}: PaginatedListProps) {
  const pagination = usePagination(items.length, resetKey);
  return (
    <div>
      <ul className={className} aria-label={listLabel}>
        {items.slice(pagination.start, pagination.end)}
      </ul>
      <PaginationControls pagination={pagination} label={label} />
    </div>
  );
}
