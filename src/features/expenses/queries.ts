import { z } from "zod";

import { createClient } from "@/lib/supabase/server";

import { EXPENSE_KINDS } from "./schemas";
import type {
  CategoryDetails,
  ExpenseReport,
  ExpenseSetup,
  MyExpense,
} from "./types";

const named = z.object({
  id: z.string(),
  name: z.string(),
  created_by: z.string(),
});

const setupSchema = z
  .object({
    trip_name: z.string(),
    trip_status: z.enum(["pending", "ongoing", "completed"]),
    min_date: z.string(),
    today: z.string(),
    categories: z.array(named),
    payment_modes: z.array(named),
    members: z.array(
      z.object({
        user_id: z.string(),
        username: z.string(),
        is_me: z.boolean(),
      }),
    ),
  })
  .nullable();

const myExpensesSchema = z.array(
  z.object({
    id: z.string(),
    description: z.string(),
    amount_paise: z.number(),
    kind: z.enum(EXPENSE_KINDS),
    spent_on: z.string(),
    category: z.string(),
    payment_mode: z.string(),
    split_with: z.array(z.string()),
  }),
);

const reportSchema = z
  .object({
    shared_total: z.number(),
    my_individual_total: z.number(),
    my_total: z.number(),
    categories: z.array(
      z.object({
        id: z.string(),
        name: z.string(),
        shared: z.number(),
        with_mine: z.number(),
      }),
    ),
    participants: z.array(
      z.object({
        user_id: z.string(),
        username: z.string(),
        is_me: z.boolean(),
        paid: z.number(),
        share: z.number(),
        balance: z.number(),
      }),
    ),
  })
  .nullable();

const toNamed = (rows: z.infer<typeof named>[]) =>
  rows.map((r) => ({ id: r.id, name: r.name, createdBy: r.created_by }));

/** Null when the trip doesn't exist or the user isn't on it. */
export async function getExpenseSetup(
  tripId: string,
): Promise<ExpenseSetup | null> {
  if (!z.uuid().safeParse(tripId).success) return null;
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("get_expense_setup", {
    p_trip_id: tripId,
  });
  if (error) throw new Error("Could not load this trip's expenses");
  const setup = setupSchema.parse(data ?? null);
  if (!setup) return null;
  return {
    tripId,
    tripName: setup.trip_name,
    tripStatus: setup.trip_status,
    minDate: setup.min_date,
    today: setup.today,
    categories: toNamed(setup.categories),
    paymentModes: toNamed(setup.payment_modes),
    members: setup.members.map((m) => ({
      userId: m.user_id,
      username: m.username,
      isMe: m.is_me,
    })),
  };
}

export async function getMyExpenses(tripId: string): Promise<MyExpense[]> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("get_my_expenses", {
    p_trip_id: tripId,
  });
  if (error) throw new Error("Could not load your expenses");
  return myExpensesSchema.parse(data ?? []).map((e) => ({
    id: e.id,
    description: e.description,
    amountPaise: e.amount_paise,
    kind: e.kind,
    spentOn: e.spent_on,
    category: e.category,
    paymentMode: e.payment_mode,
    splitWith: e.split_with,
  }));
}

export async function getExpenseReport(
  tripId: string,
): Promise<ExpenseReport | null> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("get_expense_report", {
    p_trip_id: tripId,
  });
  if (error) throw new Error("Could not load the expense report");
  const report = reportSchema.parse(data ?? null);
  if (!report) return null;
  return {
    sharedTotal: report.shared_total,
    myIndividualTotal: report.my_individual_total,
    myTotal: report.my_total,
    categories: report.categories.map((c) => ({
      id: c.id,
      name: c.name,
      shared: c.shared,
      withMine: c.with_mine,
    })),
    participants: report.participants.map((p) => ({
      userId: p.user_id,
      username: p.username,
      isMe: p.is_me,
      paid: p.paid,
      share: p.share,
      balance: p.balance,
    })),
  };
}

const categoryDetailsSchema = z
  .object({
    name: z.string(),
    shared_total: z.number(),
    with_mine: z.number(),
    expenses: z.array(
      z.object({
        id: z.string(),
        description: z.string(),
        spent_on: z.string(),
        amount_paise: z.number(),
        kind: z.enum(EXPENSE_KINDS),
        payment_mode: z.string(),
        paid_by: z.string(),
        is_mine: z.boolean(),
        my_share: z.number(),
        split_with: z.array(z.string()),
      }),
    ),
  })
  .nullable();

/** Shared expenses in a category plus the viewer's own individual ones; null if not visible. */
export async function getCategoryExpenses(
  tripId: string,
  categoryId: string,
): Promise<CategoryDetails | null> {
  if (!z.uuid().safeParse(categoryId).success) return null;
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("get_category_expenses", {
    p_trip_id: tripId,
    p_category_id: categoryId,
  });
  if (error) throw new Error("Could not load this category");
  const details = categoryDetailsSchema.parse(data ?? null);
  if (!details) return null;
  return {
    name: details.name,
    sharedTotal: details.shared_total,
    withMine: details.with_mine,
    expenses: details.expenses.map((e) => ({
      id: e.id,
      description: e.description,
      spentOn: e.spent_on,
      amountPaise: e.amount_paise,
      kind: e.kind,
      paymentMode: e.payment_mode,
      paidBy: e.paid_by,
      isMine: e.is_mine,
      myShare: e.my_share,
      splitWith: e.split_with,
    })),
  };
}
