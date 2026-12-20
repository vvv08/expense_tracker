"use client";

import { InstantSearch } from "@/components/shared/instant-search";

import { searchUsersAction } from "./actions";
import { SearchResults } from "./search-results";

export function FriendSearch() {
  return (
    <InstantSearch
      label="Search users"
      placeholder="Username, email or phone"
      search={searchUsersAction}
      renderResults={(results, query, refresh) => (
        <SearchResults query={query} results={results} onChange={refresh} />
      )}
    />
  );
}
