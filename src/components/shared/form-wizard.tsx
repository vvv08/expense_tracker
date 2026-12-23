"use client";

import { ChevronLeft } from "lucide-react";
import {
  useEffect,
  useRef,
  useState,
  useTransition,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import type { FieldValues, Path, UseFormReturn } from "react-hook-form";

import { Button } from "@/components/ui/button";

export type WizardStep<V extends FieldValues> = {
  id: string;
  /** The question shown as the step's heading. */
  title: string;
  /** Fields validated when Next is pressed. */
  fields: Path<V>[];
  render: () => ReactNode;
  /** Server-side check after the format is valid; return a message to stay on the step. */
  check?: (values: V) => Promise<string | undefined>;
};

export type WizardReviewItem<V extends FieldValues> = {
  label: string;
  /** The step that edits this answer. */
  stepId: string;
  value: (values: V) => ReactNode;
};

export type WizardSubmitResult<V extends FieldValues> =
  | { ok: true }
  | {
      ok: false;
      error?: string;
      fieldErrors?: Partial<Record<Path<V>, string>>;
    };

type FormWizardProps<V extends FieldValues> = {
  form: UseFormReturn<V>;
  steps: WizardStep<V>[];
  /** Adds a Review step before submitting. Omit for very short forms (Log in). */
  review?: WizardReviewItem<V>[];
  submitLabel: string;
  submittingLabel: string;
  onSubmit: (values: V) => Promise<WizardSubmitResult<V>>;
};

/**
 * One question per screen: Step n of N, Back keeps answers, Next checks the
 * answer (format, then any server check), optional Review, then submit.
 * The Enter key never moves forward; only the buttons do.
 */
export function FormWizard<V extends FieldValues>({
  form,
  steps,
  review,
  submitLabel,
  submittingLabel,
  onSubmit,
}: FormWizardProps<V>) {
  const reviewIndex = review ? steps.length : -1;
  const total = steps.length + (review ? 1 : 0);
  const [index, setIndex] = useState(0);
  const [returnToReview, setReturnToReview] = useState(false);
  const [checking, setChecking] = useState(false);
  const [formError, setFormError] = useState<string>();
  const [isSubmitting, startSubmit] = useTransition();
  const body = useRef<HTMLDivElement>(null);
  const moved = useRef(false);

  const isReview = index === reviewIndex;
  const isLast = review ? isReview : index === steps.length - 1;
  const step = steps[index];

  // Move focus to the new question (not on first load, to avoid popping the keyboard).
  useEffect(() => {
    if (!moved.current) return;
    body.current?.querySelector<HTMLElement>("input, button")?.focus();
  }, [index]);

  const goTo = (next: number) => {
    moved.current = true;
    setFormError(undefined);
    setIndex(next);
  };

  const submit = () => {
    setFormError(undefined);
    void form.handleSubmit((values) => {
      startSubmit(async () => {
        const result = await onSubmit(values);
        if (result.ok) return;
        setFormError(result.error);
        const entries = Object.entries(result.fieldErrors ?? {}) as [
          Path<V>,
          string,
        ][];
        for (const [field, message] of entries)
          form.setError(field, { message });
        const first = entries[0]?.[0];
        const target = first
          ? steps.findIndex((s) => s.fields.includes(first))
          : -1;
        if (target >= 0) {
          setReturnToReview(Boolean(review));
          goTo(target);
        }
      });
    })();
  };

  const next = async () => {
    if (!step) return;
    if (!(await form.trigger(step.fields))) return;
    if (step.check) {
      setChecking(true);
      try {
        const message = await step.check(form.getValues());
        if (message) {
          form.setError(step.fields[0]!, { message });
          return;
        }
      } catch {
        setFormError("Something went wrong. Please try again.");
        return;
      } finally {
        setChecking(false);
      }
    }
    if (isLast) submit();
    else goTo(returnToReview ? reviewIndex : index + 1);
  };

  const back = () => {
    setReturnToReview(false);
    goTo(index - 1);
  };

  const edit = (stepId: string) => {
    setReturnToReview(true);
    goTo(steps.findIndex((s) => s.id === stepId));
  };

  // Enter in a text box does nothing; only the buttons move the wizard.
  const onKeyDown = (event: KeyboardEvent<HTMLFormElement>) => {
    if (
      event.key === "Enter" &&
      (event.target as HTMLElement).tagName === "INPUT"
    ) {
      event.preventDefault();
    }
  };

  const busy = checking || isSubmitting;
  const heading = isReview ? "Review your answers" : step?.title;

  return (
    <form
      noValidate
      onSubmit={(event) => event.preventDefault()}
      onKeyDown={onKeyDown}
      className="grid gap-5"
    >
      <div className="grid gap-2">
        <p className="text-muted-foreground text-sm">
          Step {index + 1} of {total}
        </p>
        <div
          role="progressbar"
          aria-label="Progress"
          aria-valuemin={1}
          aria-valuemax={total}
          aria-valuenow={index + 1}
          className="bg-muted h-1 overflow-hidden rounded-full"
        >
          <div
            className="bg-primary h-full transition-[width]"
            style={{ width: `${((index + 1) / total) * 100}%` }}
          />
        </div>
      </div>

      <h2 className="text-lg font-semibold">{heading}</h2>

      <div ref={body} className="grid gap-4">
        {isReview && review ? (
          <dl className="divide-y rounded-xl border">
            {review.map((item) => (
              <div
                key={item.label}
                className="flex min-h-14 items-center gap-3 px-4 py-2"
              >
                <div className="min-w-0 flex-1">
                  <dt className="text-muted-foreground text-xs">
                    {item.label}
                  </dt>
                  <dd className="truncate">{item.value(form.getValues())}</dd>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  className="h-10 px-3"
                  aria-label={`Edit ${item.label.toLowerCase()}`}
                  onClick={() => edit(item.stepId)}
                >
                  Edit
                </Button>
              </div>
            ))}
          </dl>
        ) : (
          step?.render()
        )}
      </div>

      {formError ? (
        <p role="alert" className="text-destructive text-sm">
          {formError}
        </p>
      ) : null}

      <div className="flex gap-2">
        {index > 0 ? (
          <Button
            type="button"
            variant="outline"
            className="h-11 px-4"
            disabled={busy}
            onClick={back}
          >
            <ChevronLeft aria-hidden />
            Back
          </Button>
        ) : null}
        <Button
          type="button"
          className="h-11 flex-1 text-base"
          disabled={busy}
          onClick={isReview ? submit : () => void next()}
        >
          {isSubmitting
            ? submittingLabel
            : checking
              ? "Checking…"
              : isLast
                ? submitLabel
                : "Next"}
        </Button>
      </div>
    </form>
  );
}
