"use client";

import { Check } from "lucide-react";

import { PaginationControls } from "@/components/shared/pagination-controls";
import { usePagination } from "@/components/shared/use-pagination";
import { cn } from "@/lib/utils";

export type Choice = { value: string; label: string; description?: string };

type ChoiceListProps = {
  legend: string;
  name: string;
  choices: Choice[];
  value: string;
  onChange: (value: string) => void;
  error?: string;
};

/** One-of-many choice as large tappable rows (radio buttons), paged when long. */
export function ChoiceList({
  legend,
  name,
  choices,
  value,
  onChange,
  error,
}: ChoiceListProps) {
  const pagination = usePagination(choices.length);

  return (
    <fieldset
      className="grid gap-2"
      aria-describedby={error ? `${name}-error` : undefined}
    >
      <legend className="mb-2 text-sm font-medium">{legend}</legend>
      <ul className="bg-card divide-y rounded-xl border">
        {choices.slice(pagination.start, pagination.end).map((choice) => {
          const checked = choice.value === value;
          return (
            <li key={choice.value}>
              <label className="flex min-h-14 cursor-pointer items-center gap-3 px-4 py-2">
                <input
                  type="radio"
                  name={name}
                  value={choice.value}
                  checked={checked}
                  onChange={() => onChange(choice.value)}
                  className="peer sr-only"
                />
                <span className="min-w-0 flex-1">
                  <span className="block font-medium">{choice.label}</span>
                  {choice.description ? (
                    <span className="text-muted-foreground block text-sm">
                      {choice.description}
                    </span>
                  ) : null}
                </span>
                <span
                  aria-hidden
                  className={cn(
                    "peer-focus-visible:ring-ring/50 flex size-6 shrink-0 items-center justify-center rounded-full border-2 peer-focus-visible:ring-3",
                    checked
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-input",
                  )}
                >
                  {checked ? <Check className="size-4" /> : null}
                </span>
              </label>
            </li>
          );
        })}
      </ul>
      <PaginationControls pagination={pagination} label={legend} />
      {error ? (
        <p id={`${name}-error`} className="text-destructive text-sm">
          {error}
        </p>
      ) : null}
    </fieldset>
  );
}
