import type { Metadata } from "next";
import { Suspense } from "react";

import { PageHeader } from "@/components/shared/page-header";
import { getFriendsPanel } from "@/features/friends/queries";
import { CreateTripForm } from "@/features/trips/create-trip-form";

export const metadata: Metadata = { title: "Create trip" };

async function CreateTripContent() {
  const { friends } = await getFriendsPanel();
  return (
    <CreateTripForm
      friends={friends.map(({ userId, username }) => ({ userId, username }))}
    />
  );
}

export default function NewTripPage() {
  return (
    <>
      <PageHeader title="Create trip" />
      <Suspense
        fallback={<p className="text-muted-foreground text-sm">Loading…</p>}
      >
        <CreateTripContent />
      </Suspense>
    </>
  );
}
