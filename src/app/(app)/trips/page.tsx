import type { Metadata } from "next";

import { PageHeader } from "@/components/shared/page-header";

export const metadata: Metadata = { title: "Trips" };

export default function TripsPage() {
  return (
    <>
      <PageHeader title="Trips" />
      <p className="bg-card text-muted-foreground rounded-xl border px-4 py-8 text-center text-sm">
        Nothing here yet.
      </p>
    </>
  );
}
