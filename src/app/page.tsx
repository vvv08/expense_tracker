import Link from "next/link";
import { Suspense } from "react";

import { buttonVariants } from "@/components/ui/button";
import { APP_NAME } from "@/lib/app";
import { cn } from "@/lib/utils";

async function ExpiredNotice({
  searchParams,
}: {
  searchParams: PageProps<"/">["searchParams"];
}) {
  const { expired } = await searchParams;
  if (expired !== "1") return null;
  return (
    <p
      role="status"
      className="border-primary/30 bg-primary/5 rounded-lg border px-4 py-3 text-sm"
    >
      You were logged out after 6 hours of inactivity. Please log in again.
    </p>
  );
}

export default function Home({ searchParams }: PageProps<"/">) {
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center gap-8 px-6 py-12 pb-[max(3rem,env(safe-area-inset-bottom))]">
      <Suspense>
        <ExpiredNotice searchParams={searchParams} />
      </Suspense>
      <div className="text-center">
        <h1 className="text-3xl font-semibold tracking-tight">{APP_NAME}</h1>
        <p className="text-muted-foreground mt-2">
          Plan trips and share expenses with friends.
        </p>
      </div>
      <div className="grid gap-3">
        <Link href="/signup" className={cn(buttonVariants(), "h-12 text-base")}>
          Create an account
        </Link>
        <Link
          href="/login"
          className={cn(
            buttonVariants({ variant: "outline" }),
            "h-12 text-base",
          )}
        >
          Login
        </Link>
      </div>
    </main>
  );
}
