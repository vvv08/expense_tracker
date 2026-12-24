"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

import type { ActionResult } from "@/lib/action-result";
import { parseRupees } from "@/lib/money";
import { runRpcAction, runRpcWrite } from "@/lib/supabase/rpc-action";
import { createClient } from "@/lib/supabase/server";

import {
  expenseServerSchema,
  nameFormSchema,
  settlementSchema,
  type ExpenseInput,
  type NameFormInput,
  type SettlementInput,
} from "./schemas";

const tripIdSchema = z.uuid();
const INVALID: ActionResult = {
  ok: false,
  error: "Something went wrong. Please refresh and try again.",
};

async function createNamed(
  fn: "create_trip_category" | "create_trip_payment_mode",
  tripId: string,
  input: NameFormInput,
  list: "categories" | "payment-modes",
  noun: string,
): Promise<ActionResult<"name">> {
  const trip = tripIdSchema.safeParse(tripId);
  const parsed = nameFormSchema.safeParse(input);
  if (!trip.success || !parsed.success) return INVALID;

  const supabase = await createClient();
  const { error } = await supabase.rpc(fn, {
    p_trip_id: trip.data,
    p_name: parsed.data.name,
  });
  if (error) {
    if (error.message.includes("duplicate_name")) {
      return {
        ok: false,
        fieldErrors: { name: `This trip already has a ${noun} with that name` },
      };
    }
    return {
      ok: false,
      error: `Could not add the ${noun}. The trip may be completed.`,
    };
  }
  revalidatePath("/", "layout");
  redirect(`/trips/${trip.data}/expense/${list}`);
}

export async function createCategory(tripId: string, input: NameFormInput) {
  return createNamed(
    "create_trip_category",
    tripId,
    input,
    "categories",
    "category",
  );
}

export async function createPaymentMode(tripId: string, input: NameFormInput) {
  return createNamed(
    "create_trip_payment_mode",
    tripId,
    input,
    "payment-modes",
    "payment mode",
  );
}

export async function createExpense(
  tripId: string,
  input: ExpenseInput,
): Promise<ActionResult<keyof ExpenseInput>> {
  const parsed = expenseServerSchema.safeParse({ ...input, tripId });
  if (!parsed.success) return INVALID;
  const v = parsed.data;

  const result = await runRpcAction(
    "create_expense",
    {
      p_trip_id: v.tripId,
      p_category_id: v.categoryId,
      p_payment_mode_id: v.paymentModeId,
      p_description: v.description,
      p_amount_paise: parseRupees(v.amount),
      p_kind: v.kind,
      p_participant_ids: v.kind === "individual" ? [] : v.participantIds,
      p_spent_on: v.spentOn,
    },
    "Could not add the expense. Check the date and that everyone is still on the trip.",
  );
  if (!result.ok) return result;
  redirect(`/trips/${v.tripId}/expense/mine`);
}

export async function deleteExpense(expenseId: string): Promise<ActionResult> {
  const id = z.uuid().safeParse(expenseId);
  if (!id.success) return INVALID;
  return runRpcWrite(
    "delete_expense",
    { p_expense_id: id.data },
    "Could not delete the expense. The trip may no longer be ongoing.",
  );
}

export async function recordSettlement(
  tripId: string,
  input: SettlementInput,
): Promise<ActionResult<keyof SettlementInput>> {
  const trip = tripIdSchema.safeParse(tripId);
  const parsed = settlementSchema.safeParse(input);
  const payer = z.uuid().safeParse(parsed.data?.payerId);
  if (!trip.success || !parsed.success || !payer.success) return INVALID;

  const result = await runRpcAction(
    "record_settlement",
    {
      p_trip_id: trip.data,
      p_payer_id: payer.data,
      p_amount_paise: parseRupees(parsed.data.amount),
    },
    "Could not record the payment.",
  );
  if (!result.ok) return result;
  redirect(`/trips/${trip.data}/expense`);
}
