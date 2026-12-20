import Link from "next/link";

import { APP_NAME } from "@/lib/app";

export default function AuthLayout({ children }: LayoutProps<"/">) {
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col px-6 py-8 pb-[max(2rem,env(safe-area-inset-bottom))] sm:justify-center">
      <Link href="/" className="mb-8 text-center text-lg font-semibold">
        {APP_NAME}
      </Link>
      {children}
    </main>
  );
}
