"use client";

import type { ReactNode } from "react";

import { PaginationControls } from "./pagination-controls";
import { usePagination } from "./use-pagination";

type PaginatedTableProps = {
  label: string;
  /** The header row: <tr>…</tr>. */
  head: ReactNode;
  /** Rendered <tr> rows (each with a key). */
  rows: ReactNode[];
};

/** A table showing one page of rows at a time (10 / 20 / 50). The header stays. */
export function PaginatedTable({ label, head, rows }: PaginatedTableProps) {
  const pagination = usePagination(rows.length);
  return (
    <div>
      <div className="bg-card overflow-x-auto rounded-xl border">
        <table className="w-full text-sm">
          <thead>{head}</thead>
          <tbody className="divide-y">
            {rows.slice(pagination.start, pagination.end)}
          </tbody>
        </table>
      </div>
      <PaginationControls pagination={pagination} label={label} />
    </div>
  );
}
