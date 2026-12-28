import Link from "next/link";

import { buttonVariants } from "@/components/ui/button";
import { formatPaise } from "@/lib/money";
import { cn } from "@/lib/utils";
import { PaginatedTable } from "@/components/shared/paginated-table";
import { PaginatedList } from "@/components/shared/paginated-list";

import { suggestPayments } from "./settle";
import type { ExpenseReport as Report } from "./types";

type ExpenseReportProps = {
  report: Report;
  /** Where "Record a payment" goes; omitted when payments can't be recorded yet. */
  recordPaymentHref?: string;
  /** Link for a category's Details page; the column is omitted without it. */
  categoryHref?: (categoryId: string) => string;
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
  categoryHref,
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
          <PaginatedTable
            label="Categories"
            head={
              <tr className="border-b">
                <th className="text-muted-foreground px-3 py-2 text-left text-xs font-medium">
                  Category
                </th>
                <th className={headCell}>Shared</th>
                <th className={headCell}>Incl. yours</th>
                {categoryHref ? (
                  <th className={headCell}>
                    <span className="sr-only">Details</span>
                  </th>
                ) : null}
              </tr>
            }
            rows={report.categories.map((c) => (
              <tr key={c.name}>
                <td className="px-3 py-2">{c.name}</td>
                <td className={cell}>{formatPaise(c.shared)}</td>
                <td className={cell}>{formatPaise(c.withMine)}</td>
                {categoryHref ? (
                  <td className="px-2 py-1 text-right">
                    <Link
                      href={categoryHref(c.id)}
                      aria-label={`Details for ${c.name}`}
                      className={cn(
                        buttonVariants({ variant: "outline" }),
                        "h-11 px-3",
                      )}
                    >
                      Details
                    </Link>
                  </td>
                ) : null}
              </tr>
            ))}
          />
        )}
      </Section>

      <Section title="By participant">
        <PaginatedTable
          label="Participants"
          head={
            <tr className="border-b">
              <th className="text-muted-foreground px-3 py-2 text-left text-xs font-medium">
                Participant
              </th>
              <th className={headCell}>Paid</th>
              <th className={headCell}>Share</th>
            </tr>
          }
          rows={report.participants.map((p) => (
            <tr key={p.userId}>
              <td className="px-3 py-2">
                {p.isMe ? `${p.username} (you)` : p.username}
              </td>
              <td className={cell}>{formatPaise(p.paid)}</td>
              <td className={cell}>{formatPaise(p.share)}</td>
            </tr>
          ))}
        />
        <p className="text-muted-foreground text-xs">
          Share is what the trip is costing each person.
        </p>
      </Section>

      <Section title="Balances">
        <PaginatedList
          label="Balances"
          className="bg-card divide-y rounded-xl border px-4"
          items={report.participants.map((p) => (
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
        />
        <h3 className="mt-2 text-sm font-medium">Suggested payments</h3>
        {payments.length === 0 ? (
          <p className="text-muted-foreground text-sm">
            Everyone is settled up.
          </p>
        ) : (
          <PaginatedList
            label="Suggested payments"
            listLabel="Suggested payments"
            className="grid gap-1 text-sm"
            items={payments.map((p) => (
              <li key={`${p.from}-${p.to}`}>
                {p.from} pays {p.to} {formatPaise(p.amount)}
              </li>
            ))}
          />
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
