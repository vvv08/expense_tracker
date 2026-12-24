"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Check, Search } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { useForm, useWatch } from "react-hook-form";

import { FormField } from "@/components/shared/form-field";
import { PaginationControls } from "@/components/shared/pagination-controls";
import { usePagination } from "@/components/shared/use-pagination";
import { UserInitial } from "@/components/shared/person-row";
import {
  FormWizard,
  type WizardStep,
  type WizardSubmitResult,
} from "@/components/shared/form-wizard";
import { Input } from "@/components/ui/input";
import { formatDay, formatPaise, parseRupees, splitEqually } from "@/lib/money";
import { cn } from "@/lib/utils";

import { ChoiceList } from "./choice-list";
import {
  EXPENSE_KINDS,
  KIND_LABELS,
  expenseSchema,
  type ExpenseInput,
} from "./schemas";
import type { ExpenseSetup } from "./types";

const KIND_DESCRIPTIONS = {
  individual: "Only for you. Others on the trip won't see it.",
  group: "Split equally between you and the people you choose.",
  on_behalf: "You paid for others. Split equally among them, not you.",
} as const;

type ExpenseFormProps = {
  setup: ExpenseSetup;
  action: (input: ExpenseInput) => Promise<WizardSubmitResult<ExpenseInput>>;
};

/** "₹100.00 each", or a range when leftover paise make shares differ. */
function eachText(amountPaise: number, people: number) {
  const shares = splitEqually(amountPaise, people);
  if (shares.length === 0) return "";
  const high = shares[0]!;
  const low = shares[shares.length - 1]!;
  return high === low
    ? `${formatPaise(high)} each`
    : `${formatPaise(low)}–${formatPaise(high)} each`;
}

export function ExpenseForm({ setup, action }: ExpenseFormProps) {
  const schema = useMemo(
    () => expenseSchema({ minDate: setup.minDate, maxDate: setup.today }),
    [setup],
  );
  const form = useForm<ExpenseInput>({
    resolver: zodResolver(schema),
    defaultValues: {
      categoryId: "",
      description: "",
      amount: "",
      paymentModeId: "",
      kind: undefined,
      participantIds: [],
      spentOn: setup.today,
    },
  });
  const {
    register,
    control,
    setValue,
    formState: { errors },
  } = form;
  const [categoryId, paymentModeId, kind, participantIds] = useWatch({
    control,
    name: ["categoryId", "paymentModeId", "kind", "participantIds"],
  });
  const [filter, setFilter] = useState("");

  const others = setup.members.filter((m) => !m.isMe);
  const shown = others.filter((m) =>
    m.username.toLowerCase().includes(filter.trim().toLowerCase()),
  );
  // The split list pages the filtered people; new filter text goes back to page 1.
  const splitPages = usePagination(shown.length, filter);
  const allChosen =
    others.length > 0 && others.every((m) => participantIds.includes(m.userId));
  const nameOf = (list: { id: string; name: string }[], id: string) =>
    list.find((x) => x.id === id)?.name ?? "";
  const usernames = (ids: string[]) =>
    others.filter((m) => ids.includes(m.userId)).map((m) => m.username);
  const expensePath = `/trips/${setup.tripId}/expense`;

  const setParticipants = (ids: string[]) =>
    setValue("participantIds", ids, { shouldValidate: true });
  const toggle = (id: string) =>
    setParticipants(
      participantIds.includes(id)
        ? participantIds.filter((x) => x !== id)
        : [...participantIds, id],
    );

  const missing = (plural: string, singular: string, href: string) => (
    <p className="bg-card text-muted-foreground rounded-xl border px-4 py-6 text-center text-sm">
      This trip has no {plural} yet.{" "}
      <Link
        href={href}
        className="text-primary font-medium underline-offset-4 hover:underline"
      >
        Add a {singular}
      </Link>{" "}
      first.
    </p>
  );

  const steps: WizardStep<ExpenseInput>[] = [
    {
      id: "category",
      title: "Which category is it?",
      fields: ["categoryId"],
      render: () =>
        setup.categories.length === 0 ? (
          missing("categories", "category", `${expensePath}/categories/new`)
        ) : (
          <ChoiceList
            legend="Category"
            name="category"
            choices={setup.categories.map((c) => ({
              value: c.id,
              label: c.name,
            }))}
            value={categoryId}
            onChange={(v) =>
              setValue("categoryId", v, { shouldValidate: true })
            }
            error={errors.categoryId?.message}
          />
        ),
    },
    {
      id: "description",
      title: "What was it for?",
      fields: ["description"],
      render: () => (
        <FormField
          id="description"
          label="Description"
          maxLength={100}
          autoComplete="off"
          placeholder="e.g. Dinner at the beach shack"
          error={errors.description?.message}
          {...register("description")}
        />
      ),
    },
    {
      id: "amount",
      title: "How much was it?",
      fields: ["amount"],
      render: () => (
        <FormField
          id="amount"
          label="Amount (₹)"
          inputMode="decimal"
          autoComplete="off"
          placeholder="e.g. 1200 or 1200.50"
          error={errors.amount?.message}
          {...register("amount")}
        />
      ),
    },
    {
      id: "payment-mode",
      title: "How did you pay?",
      fields: ["paymentModeId"],
      render: () =>
        setup.paymentModes.length === 0 ? (
          missing(
            "payment modes",
            "payment mode",
            `${expensePath}/payment-modes/new`,
          )
        ) : (
          <ChoiceList
            legend="Payment mode"
            name="payment-mode"
            choices={setup.paymentModes.map((m) => ({
              value: m.id,
              label: m.name,
            }))}
            value={paymentModeId}
            onChange={(v) =>
              setValue("paymentModeId", v, { shouldValidate: true })
            }
            error={errors.paymentModeId?.message}
          />
        ),
    },
    {
      id: "kind",
      title: "Who is this expense for?",
      fields: ["kind"],
      render: () => (
        <ChoiceList
          legend="Expense type"
          name="kind"
          choices={EXPENSE_KINDS.map((k) => ({
            value: k,
            label: KIND_LABELS[k],
            description: KIND_DESCRIPTIONS[k],
          }))}
          value={kind ?? ""}
          onChange={(v) =>
            setValue("kind", v as ExpenseInput["kind"], {
              shouldValidate: true,
            })
          }
          error={errors.kind?.message}
        />
      ),
    },
    ...(kind && kind !== "individual"
      ? [
          {
            id: "split",
            title:
              kind === "group" ? "Split with whom?" : "Who did you pay for?",
            fields: ["participantIds"],
            render: () => (
              <fieldset className="grid gap-3">
                <legend className="mb-1 flex w-full items-center justify-between text-sm font-medium">
                  <span>{kind === "group" ? "You and…" : "Paid for"}</span>
                  <span
                    className="text-muted-foreground font-normal"
                    aria-live="polite"
                  >
                    {participantIds.length} selected
                  </span>
                </legend>
                {others.length === 0 ? (
                  <p className="bg-card text-muted-foreground rounded-xl border px-4 py-6 text-center text-sm">
                    No one else is on this trip yet. Choose Individual instead.
                  </p>
                ) : (
                  <>
                    <div className="relative">
                      <Search
                        aria-hidden
                        className="text-muted-foreground pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2"
                      />
                      <Input
                        type="search"
                        aria-label="Filter participants"
                        placeholder="Search participants"
                        autoComplete="off"
                        autoCapitalize="none"
                        value={filter}
                        onChange={(e) => setFilter(e.target.value)}
                        className="h-11 pl-9 text-base"
                      />
                    </div>
                    <ul className="bg-card divide-y rounded-xl border">
                      <li>
                        <label className="flex min-h-14 cursor-pointer items-center gap-3 px-4 py-2 font-medium">
                          <input
                            type="checkbox"
                            className="peer sr-only"
                            checked={allChosen}
                            onChange={() =>
                              setParticipants(
                                allChosen ? [] : others.map((m) => m.userId),
                              )
                            }
                          />
                          <span className="flex-1">All</span>
                          <CheckMark checked={allChosen} />
                        </label>
                      </li>
                      {shown
                        .slice(splitPages.start, splitPages.end)
                        .map((m) => {
                          const checked = participantIds.includes(m.userId);
                          return (
                            <li key={m.userId}>
                              <label className="flex min-h-14 cursor-pointer items-center gap-3 px-4 py-2">
                                <input
                                  type="checkbox"
                                  className="peer sr-only"
                                  checked={checked}
                                  onChange={() => toggle(m.userId)}
                                />
                                <UserInitial username={m.username} />
                                <span className="min-w-0 flex-1 truncate font-medium">
                                  {m.username}
                                </span>
                                <CheckMark checked={checked} />
                              </label>
                            </li>
                          );
                        })}
                      {shown.length === 0 ? (
                        <li className="text-muted-foreground px-4 py-4 text-sm">
                          No participant matches “{filter}”.
                        </li>
                      ) : null}
                    </ul>
                    <PaginationControls
                      pagination={splitPages}
                      label="Participants"
                    />
                  </>
                )}
                {errors.participantIds?.message ? (
                  <p className="text-destructive text-sm">
                    {errors.participantIds.message}
                  </p>
                ) : null}
              </fieldset>
            ),
          } satisfies WizardStep<ExpenseInput>,
        ]
      : []),
    {
      id: "date",
      title: "When was it?",
      fields: ["spentOn"],
      render: () => (
        <FormField
          id="spent-on"
          label="Date"
          type="date"
          min={setup.minDate}
          max={setup.today}
          hint="Today or an earlier day of the trip"
          error={errors.spentOn?.message}
          {...register("spentOn")}
        />
      ),
    },
  ];

  const people = (v: ExpenseInput) =>
    v.kind === "group" ? v.participantIds.length + 1 : v.participantIds.length;

  return (
    <FormWizard
      form={form}
      steps={steps}
      review={[
        {
          label: "Category",
          stepId: "category",
          value: (v) => nameOf(setup.categories, v.categoryId),
        },
        {
          label: "Description",
          stepId: "description",
          value: (v) => v.description.trim(),
        },
        {
          label: "Amount",
          stepId: "amount",
          value: (v) => formatPaise(parseRupees(v.amount) ?? 0),
        },
        {
          label: "Payment mode",
          stepId: "payment-mode",
          value: (v) => nameOf(setup.paymentModes, v.paymentModeId),
        },
        {
          label: "Type",
          stepId: "kind",
          value: (v) => (v.kind ? KIND_LABELS[v.kind] : ""),
        },
        ...(kind && kind !== "individual"
          ? [
              {
                label: kind === "group" ? "Split with" : "Paid for",
                stepId: "split",
                value: (v: ExpenseInput) =>
                  `${[...(v.kind === "group" ? ["You"] : []), ...usernames(v.participantIds)].join(", ")} · ${eachText(parseRupees(v.amount) ?? 0, people(v))}`,
              },
            ]
          : []),
        { label: "Date", stepId: "date", value: (v) => formatDay(v.spentOn) },
      ]}
      submitLabel="Add expense"
      submittingLabel="Adding…"
      onSubmit={action}
    />
  );
}

function CheckMark({ checked }: { checked: boolean }) {
  return (
    <span
      aria-hidden
      className={cn(
        "peer-focus-visible:ring-ring/50 flex size-6 shrink-0 items-center justify-center rounded-md border-2 peer-focus-visible:ring-3",
        checked
          ? "border-primary bg-primary text-primary-foreground"
          : "border-input",
      )}
    >
      {checked ? <Check className="size-4" /> : null}
    </span>
  );
}
