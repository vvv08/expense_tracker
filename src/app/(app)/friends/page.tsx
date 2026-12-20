import type { Metadata } from "next";
import { Suspense } from "react";

import { PageHeader } from "@/components/shared/page-header";
import { FriendsPanel } from "@/features/friends/friends-panel";
import { getFriendsPanel, searchUsers } from "@/features/friends/queries";
import { SearchResults } from "@/features/friends/search-results";
import { UserSearch } from "@/features/friends/user-search";

export const metadata: Metadata = { title: "Friends" };

async function FriendsContent({
  searchParams,
}: {
  searchParams: PageProps<"/friends">["searchParams"];
}) {
  const { q } = await searchParams;
  const query = typeof q === "string" ? q.trim() : "";
  const panel = await getFriendsPanel();
  const results = query ? await searchUsers(query, panel) : null;

  return (
    <div className="grid gap-4">
      <UserSearch />
      {results ? <SearchResults query={query} results={results} /> : null}
      <FriendsPanel data={panel} />
    </div>
  );
}

export default function FriendsPage({ searchParams }: PageProps<"/friends">) {
  return (
    <>
      <PageHeader title="Friends" />
      <Suspense
        fallback={<p className="text-muted-foreground text-sm">Loading…</p>}
      >
        <FriendsContent searchParams={searchParams} />
      </Suspense>
    </>
  );
}
