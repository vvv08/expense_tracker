"use client";

import { Search, X } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useState, type FormEvent } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

/** Search box that keeps the query in the URL (?q=), so results render on the server. */
export function UserSearch() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [query, setQuery] = useState(searchParams.get("q") ?? "");

  const go = (q: string) => {
    const params = new URLSearchParams(searchParams);
    if (q) params.set("q", q);
    else params.delete("q");
    const search = params.toString();
    router.push(search ? `${pathname}?${search}` : pathname);
  };

  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    go(query.trim());
  };

  return (
    <form role="search" onSubmit={onSubmit} className="flex gap-2">
      <div className="relative flex-1">
        <Search
          aria-hidden
          className="text-muted-foreground pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2"
        />
        <Input
          type="search"
          aria-label="Search users"
          placeholder="Username, email or phone"
          autoCapitalize="none"
          spellCheck={false}
          enterKeyHint="search"
          maxLength={100}
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          className="h-11 pr-10 pl-9 text-base"
        />
        {query ? (
          <button
            type="button"
            aria-label="Clear search"
            onClick={() => {
              setQuery("");
              go("");
            }}
            className="text-muted-foreground hover:text-foreground absolute top-1/2 right-1 flex size-9 -translate-y-1/2 items-center justify-center rounded-md"
          >
            <X className="size-4" />
          </button>
        ) : null}
      </div>
      <Button type="submit" className="h-11 px-4">
        Search
      </Button>
    </form>
  );
}
