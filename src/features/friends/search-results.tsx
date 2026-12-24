import { PersonRow } from "@/components/shared/person-row";
import { PaginatedList } from "@/components/shared/paginated-list";

import { RequestActions } from "./request-actions";
import type { SearchResult } from "./types";

type SearchResultsProps = {
  query: string;
  results: SearchResult[];
  /** Called after an action changes one of the results. */
  onChange?: () => void;
};

export function SearchResults({
  query,
  results,
  onChange,
}: SearchResultsProps) {
  return (
    <section
      aria-labelledby="search-results-heading"
      className="bg-card rounded-xl border px-4 py-3"
    >
      <h2
        id="search-results-heading"
        className="text-muted-foreground text-sm font-medium"
      >
        Results for “{query}”
      </h2>
      {results.length === 0 ? (
        <p className="text-muted-foreground py-4 text-sm">
          No users found. Email and phone must be typed in full.
        </p>
      ) : (
        <PaginatedList
          label="Search results"
          className="divide-y"
          resetKey={query}
          items={results.map((result) => (
            <PersonRow key={result.userId} username={result.username}>
              <RequestActions
                username={result.username}
                userId={result.userId}
                relationship={result.relationship}
                requestId={result.requestId}
                onDone={onChange}
              />
            </PersonRow>
          ))}
        />
      )}
    </section>
  );
}
