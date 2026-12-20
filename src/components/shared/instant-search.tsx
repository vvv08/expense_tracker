"use client";

import { Search, X } from "lucide-react";
import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";

import { Input } from "@/components/ui/input";

type SearchState<T> =
  | { status: "idle" }
  | { status: "loading"; previous?: { query: string; results: T[] } }
  | { status: "done"; query: string; results: T[] }
  | { status: "error" };

type InstantSearchProps<T> = {
  label: string;
  placeholder?: string;
  /** Usually a Server Action. Called with the trimmed query. */
  search: (query: string) => Promise<T[]>;
  /** `refresh` re-runs the current search, e.g. after an action changes a result. */
  renderResults: (
    results: T[],
    query: string,
    refresh: () => void,
  ) => ReactNode;
  minLength?: number;
  delayMs?: number;
};

/**
 * Search as you type: runs `minLength`+ characters after a short pause, with no
 * Search button. Nothing is stored in the URL, so a refresh starts empty, and
 * the box is cleared when the page is left (Next keeps visited pages mounted).
 */
export function InstantSearch<T>({
  label,
  placeholder,
  search,
  renderResults,
  minLength = 2,
  delayMs = 300,
}: InstantSearchProps<T>) {
  const [query, setQuery] = useState("");
  const [state, setState] = useState<SearchState<T>>({ status: "idle" });
  // Bumped by refresh() to search the same text again.
  const [refreshCount, setRefreshCount] = useState(0);
  const latestRequest = useRef(0);
  const trimmed = query.trim();
  const isLongEnough = trimmed.length >= minLength;

  const run = (q: string) => {
    const request = ++latestRequest.current;
    setState((current) => ({
      status: "loading",
      previous:
        current.status === "done"
          ? { query: current.query, results: current.results }
          : current.status === "loading"
            ? current.previous
            : undefined,
    }));
    search(q).then(
      (results) => {
        if (request === latestRequest.current)
          setState({ status: "done", query: q, results });
      },
      () => {
        if (request === latestRequest.current) setState({ status: "error" });
      },
    );
  };
  // The effect below should only re-run when the query changes, not when `run` is recreated.
  const runRef = useRef(run);
  useLayoutEffect(() => {
    runRef.current = run;
  });

  useEffect(() => {
    if (!isLongEnough) return;
    const timer = setTimeout(() => runRef.current(trimmed), delayMs);
    return () => clearTimeout(timer);
  }, [trimmed, isLongEnough, delayMs, refreshCount]);

  // Clear when the page is hidden on navigation (React Activity) or unmounted.
  useLayoutEffect(
    () => () => {
      latestRequest.current++;
      setQuery("");
      setState({ status: "idle" });
    },
    [],
  );

  const refresh = () => setRefreshCount((count) => count + 1);

  const onChange = (value: string) => {
    setQuery(value);
    if (value.trim().length < minLength) {
      // Ignore any search still in flight for the old text.
      latestRequest.current++;
      setState({ status: "idle" });
    }
  };

  const shown =
    state.status === "done"
      ? { query: state.query, results: state.results }
      : state.status === "loading"
        ? state.previous
        : undefined;

  return (
    <div className="grid gap-3">
      <div role="search" className="relative">
        <Search
          aria-hidden
          className="text-muted-foreground pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2"
        />
        <Input
          type="search"
          aria-label={label}
          placeholder={placeholder}
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          enterKeyHint="search"
          maxLength={100}
          value={query}
          onChange={(event) => onChange(event.target.value)}
          className="h-11 pr-10 pl-9 text-base"
        />
        {query ? (
          <button
            type="button"
            aria-label="Clear search"
            onClick={() => onChange("")}
            className="text-muted-foreground hover:text-foreground absolute top-1/2 right-1 flex size-9 -translate-y-1/2 items-center justify-center rounded-md"
          >
            <X className="size-4" />
          </button>
        ) : null}
      </div>

      <div
        aria-live="polite"
        className="text-muted-foreground text-sm empty:hidden"
      >
        {query && !isLongEnough
          ? `Type at least ${minLength} characters`
          : null}
        {isLongEnough && state.status === "loading" ? "Searching…" : null}
        {isLongEnough && state.status === "error" ? (
          <span className="text-destructive">
            Search failed. Please try again.
          </span>
        ) : null}
      </div>

      {isLongEnough && shown
        ? renderResults(shown.results, shown.query, refresh)
        : null}
    </div>
  );
}
