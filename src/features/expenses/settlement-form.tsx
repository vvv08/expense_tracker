"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm, useWatch } from "react-hook-form";

import { FormField } from "@/components/shared/form-field";
import {
  FormWizard,
  type WizardSubmitResult,
} from "@/components/shared/form-wizard";
import { formatPaise, parseRupees } from "@/lib/money";

import { ChoiceList } from "./choice-list";
import { settlementSchema, type SettlementInput } from "./schemas";
import type { Member } from "./types";

type SettlementFormProps = {
  /** Everyone on the trip except the signed-in user. */
  others: Member[];
  action: (
    input: SettlementInput,
  ) => Promise<WizardSubmitResult<SettlementInput>>;
};

/** The receiver records money they got: Who paid you → Amount → Review. */
export function SettlementForm({ others, action }: SettlementFormProps) {
  const form = useForm<SettlementInput>({
    resolver: zodResolver(settlementSchema),
    defaultValues: { payerId: "", amount: "" },
  });
  const {
    register,
    control,
    setValue,
    formState: { errors },
  } = form;
  const payerId = useWatch({ control, name: "payerId" });
  const usernameOf = (id: string) =>
    others.find((m) => m.userId === id)?.username ?? "";

  return (
    <FormWizard
      form={form}
      steps={[
        {
          id: "payer",
          title: "Who paid you?",
          fields: ["payerId"],
          render: () => (
            <ChoiceList
              legend="Paid by"
              name="payer"
              choices={others.map((m) => ({
                value: m.userId,
                label: m.username,
              }))}
              value={payerId}
              onChange={(v) => setValue("payerId", v, { shouldValidate: true })}
              error={errors.payerId?.message}
            />
          ),
        },
        {
          id: "amount",
          title: "How much did they pay you?",
          fields: ["amount"],
          render: () => (
            <FormField
              id="amount"
              label="Amount (₹)"
              inputMode="decimal"
              autoComplete="off"
              placeholder="e.g. 500"
              error={errors.amount?.message}
              {...register("amount")}
            />
          ),
        },
      ]}
      review={[
        {
          label: "Paid by",
          stepId: "payer",
          value: (v) => usernameOf(v.payerId),
        },
        {
          label: "Amount",
          stepId: "amount",
          value: (v) => formatPaise(parseRupees(v.amount) ?? 0),
        },
      ]}
      submitLabel="Record payment"
      submittingLabel="Recording…"
      onSubmit={action}
    />
  );
}
