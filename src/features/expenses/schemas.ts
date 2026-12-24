import { z } from "zod";

import { MAX_PAISE, MIN_PAISE, parseRupees } from "@/lib/money";

export const nameSchema = z
  .string()
  .trim()
  .min(1, "Enter a name")
  .max(30, "Use 30 characters or fewer");

export const nameFormSchema = z.object({ name: nameSchema });
export type NameFormInput = z.infer<typeof nameFormSchema>;

export const EXPENSE_KINDS = ["individual", "group", "on_behalf"] as const;
export type ExpenseKind = (typeof EXPENSE_KINDS)[number];

export const KIND_LABELS: Record<ExpenseKind, string> = {
  individual: "Individual",
  group: "Group expense",
  on_behalf: "Paid on behalf of others",
};

export const amountSchema = z
  .string()
  .trim()
  .min(1, "Enter an amount")
  .refine((v) => parseRupees(v) !== null, "Enter an amount like 250 or 250.50")
  .refine(
    (v) => (parseRupees(v) ?? 0) >= MIN_PAISE,
    "Amount must be at least ₹0.01",
  )
  .refine(
    (v) => (parseRupees(v) ?? 0) <= MAX_PAISE,
    "Amount can be at most ₹10,00,000",
  );

/** The expense wizard's schema; the allowed dates depend on the trip. */
export function expenseSchema({
  minDate,
  maxDate,
}: {
  minDate: string;
  maxDate: string;
}) {
  return z
    .object({
      categoryId: z.string().min(1, "Choose a category"),
      description: z
        .string()
        .trim()
        .min(1, "Describe the expense")
        .max(100, "Use 100 characters or fewer"),
      amount: amountSchema,
      paymentModeId: z.string().min(1, "Choose a payment mode"),
      kind: z.enum(EXPENSE_KINDS, { error: "Choose who this expense is for" }),
      participantIds: z.array(z.string()),
      spentOn: z
        .string()
        .min(1, "Choose a date")
        .refine((d) => d <= maxDate, "The date can't be in the future")
        .refine(
          (d) => d >= minDate,
          "The date can't be before the trip was created",
        ),
    })
    .superRefine((value, ctx) => {
      if (value.kind !== "individual" && value.participantIds.length === 0) {
        ctx.addIssue({
          code: "custom",
          path: ["participantIds"],
          message: "Choose at least one person",
        });
      }
    });
}
export type ExpenseInput = z.infer<ReturnType<typeof expenseSchema>>;

export const settlementSchema = z.object({
  payerId: z.string().min(1, "Choose who paid you"),
  amount: amountSchema,
});
export type SettlementInput = z.infer<typeof settlementSchema>;

/** Validated on the server before calling the database. */
export const expenseServerSchema = z.object({
  tripId: z.uuid(),
  categoryId: z.uuid(),
  paymentModeId: z.uuid(),
  description: z.string().trim().min(1).max(100),
  amount: amountSchema,
  kind: z.enum(EXPENSE_KINDS),
  participantIds: z.array(z.uuid()),
  spentOn: z.iso.date(),
});
