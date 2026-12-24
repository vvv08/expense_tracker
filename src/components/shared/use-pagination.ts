"use client";

import { useLayoutEffect, useState } from "react";

export const PAGE_SIZES = [10, 20, 50] as const;
export type PageSize = (typeof PAGE_SIZES)[number];
const DEFAULT_SIZE: PageSize = 10;

export type Pagination = {
  count: number;
  page: number;
  pages: number;
  pageSize: PageSize;
  /** Index of the first item on the page (0-based) and one past the last. */
  start: number;
  end: number;
  setPage: (page: number) => void;
  setPageSize: (size: PageSize) => void;
};

/**
 * Client-side pagination over `count` items: page 1 and 10 rows by default.
 * Starts over when `resetKey` changes (e.g. new search text) and when the
 * screen is hidden (Next keeps visited pages mounted), so coming back or
 * refreshing always shows page 1.
 */
export function usePagination(count: number, resetKey?: unknown): Pagination {
  const [page, setPage] = useState(1);
  const [pageSize, setSize] = useState<PageSize>(DEFAULT_SIZE);
  const [lastKey, setLastKey] = useState(resetKey);

  if (lastKey !== resetKey) {
    setLastKey(resetKey);
    setPage(1);
  }

  // Reset when this screen is hidden on navigation (React Activity) or unmounted.
  useLayoutEffect(
    () => () => {
      setPage(1);
      setSize(DEFAULT_SIZE);
    },
    [],
  );

  const pages = Math.max(1, Math.ceil(count / pageSize));
  // Items can disappear (e.g. a request accepted on the last page): stay in range.
  const current = Math.min(page, pages);
  const start = (current - 1) * pageSize;

  return {
    count,
    page: current,
    pages,
    pageSize,
    start,
    end: Math.min(start + pageSize, count),
    setPage: (next) => setPage(Math.min(Math.max(1, next), pages)),
    setPageSize: (size) => {
      setSize(size);
      setPage(1);
    },
  };
}
