import Link from "next/link";

import { buttonVariants } from "@/components/ui/button";
import { formatPaise } from "@/lib/money";
import { cn } from "@/lib/utils";

import { suggestPayments } from "./settle";
import type { ExpenseReport as Report } from "./types";

type ExpenseReportProps = {
  report: Report;
  /** Where "Record a payment" goes; omitted when payments can't be recorded yet. */
  recordPaymentHref?: string;
};

function Section({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section aria-label={title} className="grid gap-2">
      <h2 className="text-base font-semibold">{title}</h2>
      {children}
    </section>
  );
}

const cell = "px-3 py-2 text-right tabular-nums";
const headCell =
  "px-3 py-2 text-right text-xs font-medium text-muted-foreground";

/** Overall expense: shared totals for everyone, plus the viewer's own individual spends. */
export function ExpenseReport({
  report,
  recordPaymentHref,
}: ExpenseReportProps) {
  const payments = suggestPayments(
    report.participants.map((p) => ({
      userId: p.userId,
      username: p.username,
      balance: p.balance,
    })),
  );

  return (
    <div className="grid gap-6">
      <div className="grid grid-cols-2 gap-3">
        <div className="bg-card rounded-xl border px-4 py-3">
          <p className="text-muted-foreground text-xs">Trip total (shared)</p>
          <p className="text-lg font-semibold">
            {formatPaise(report.sharedTotal)}
          </p>
        </div>
        <div className="bg-card rounded-xl border px-4 py-3">
          <p className="text-muted-foreground text-xs">Your total spend</p>
          <p className="text-lg font-semibold">{formatPaise(report.myTotal)}</p>
          <p className="text-muted-foreground text-xs">
            Your share + your individual (
            {formatPaise(report.myIndividualTotal)})
          </p>
        </div>
      </div>

      <Section title="By category">
        {report.categories.length === 0 ? (
          <p className="text-muted-foreground text-sm">No categories yet.</p>
        ) : (
          <div className="bg-card overflow-x-auto rounded-xl border">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b">
                  <th className="text-muted-foreground px-3 py-2 text-left text-xs font-medium">
                    Category
                  </th>
                  <th className={headCell}>Shared</th>
                  <th className={headCell}>Incl. yours</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {report.categories.map((c) => (
                  <tr key={c.name}>
                    <td className="px-3 py-2">{c.name}</td>
                    <td className={cell}>{formatPaise(c.shared)}</td>
                    <td className={cell}>{formatPaise(c.withMine)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Section>

      <Section title="By participant">
        <div className="bg-card overflow-x-auto rounded-xl border">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b">
                <th className="text-muted-foreground px-3 py-2 text-left text-xs font-medium">
                  Participant
                </th>
                <th className={headCell}>Paid</th>
                <th className={headCell}>Share</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {report.participants.map((p) => (
                <tr key={p.userId}>
                  <td className="px-3 py-2">
                    {p.isMe ? `${p.username} (you)` : p.username}
                  </td>
                  <td className={cell}>{formatPaise(p.paid)}</td>
                  <td className={cell}>{formatPaise(p.share)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="text-muted-foreground text-xs">
          Share is what the trip is costing each person.
        </p>
      </Section>

      <Section title="Balances">
        <ul className="bg-card divide-y rounded-xl border px-4">
          {report.participants.map((p) => (
            <li
              key={p.userId}
              className="flex min-h-11 items-center justify-between gap-3 py-2 text-sm"
            >
              <span>{p.isMe ? `${p.username} (you)` : p.username}</span>
              <span
                className={cn(
                  "tabular-nums",
                  p.balance > 0 && "text-primary",
                  p.balance < 0 && "text-destructive",
                )}
              >
                {p.balance > 0
                  ? `is owed ${formatPaise(p.balance)}`
                  : p.balance < 0
                    ? `owes ${formatPaise(-p.balance)}`
                    : "settled"}
              </span>
            </li>
          ))}
        </ul>
        <h3 className="mt-2 text-sm font-medium">Suggested payments</h3>
        {payments.length === 0 ? (
          <p className="text-muted-foreground text-sm">
            Everyone is settled up.
          </p>
        ) : (
          <ul aria-label="Suggested payments" className="grid gap-1 text-sm">
            {payments.map((p) => (
              <li key={`${p.from}-${p.to}`}>
                {p.from} pays {p.to} {formatPaise(p.amount)}
              </li>
            ))}
          </ul>
        )}
        {recordPaymentHref ? (
          <Link
            href={recordPaymentHref}
            className={cn(buttonVariants({ variant: "outline" }), "mt-2 h-11")}
          >
            Record a payment
          </Link>
        ) : null}
      </Section>
    </div>
  );
}
