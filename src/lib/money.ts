/** Smallest and largest amounts allowed for one expense or payment, in paise. */
export const MIN_PAISE = 1;
export const MAX_PAISE = 100_000_000; // ₹10,00,000

/**
 * "1,234.50" → 123450 paise. Commas and spaces are ignored; at most 2 decimals.
 * Returns null for anything that isn't a plain positive-or-zero amount.
 */
export function parseRupees(input: string): number | null {
  const cleaned = input.replace(/[,\s₹]/g, "");
  const match = /^(\d+)(?:\.(\d{1,2}))?$/.exec(cleaned);
  if (!match) return null;
  const rupees = Number(match[1]);
  const paise = Number((match[2] ?? "").padEnd(2, "0"));
  const total = rupees * 100 + paise;
  return Number.isSafeInteger(total) ? total : null;
}

const inr = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

/** 123450 → "₹1,234.50" (Indian digit grouping). */
export function formatPaise(paise: number): string {
  return inr.format(paise / 100);
}

/** Today's date in India (IST) as YYYY-MM-DD; expenses use India time. */
export function istToday(now: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(
    now,
  );
}

/** "2026-12-24" → "24 Dec 2026" (date only, no time-zone shift). */
export function formatDay(isoDate: string): string {
  const [y, m, d] = isoDate.split("-").map(Number);
  return new Date(Date.UTC(y!, m! - 1, d!)).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
}

/** Equal shares with leftover paise to the first people, matching the database. */
export function splitEqually(amount: number, count: number): number[] {
  if (count <= 0) return [];
  const base = Math.floor(amount / count);
  const extra = amount % count;
  return Array.from({ length: count }, (_, i) => base + (i < extra ? 1 : 0));
}
