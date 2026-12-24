import type { Named } from "./types";

/** Categories or payment modes, with who added each. */
export function NamedList({ items, empty }: { items: Named[]; empty: string }) {
  if (items.length === 0) {
    return (
      <p className="bg-card text-muted-foreground rounded-xl border px-4 py-8 text-center text-sm">
        {empty}
      </p>
    );
  }
  return (
    <ul className="bg-card divide-y rounded-xl border px-4">
      {items.map((item) => (
        <li key={item.id} className="flex min-h-14 items-center gap-3 py-2">
          <span className="min-w-0 flex-1 truncate font-medium">
            {item.name}
          </span>
          <span className="text-muted-foreground shrink-0 text-sm">
            by {item.createdBy}
          </span>
        </li>
      ))}
    </ul>
  );
}
