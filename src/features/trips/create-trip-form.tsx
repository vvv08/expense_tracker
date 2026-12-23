"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Check } from "lucide-react";
import Link from "next/link";
import { useForm, useWatch } from "react-hook-form";

import { FormField } from "@/components/shared/form-field";
import { FormWizard, type WizardStep } from "@/components/shared/form-wizard";
import { UserInitial } from "@/components/shared/person-row";
import { cn } from "@/lib/utils";

import { createTrip } from "./actions";
import { createTripSchema, type CreateTripInput } from "./schemas";

type Friend = { userId: string; username: string };

type CreateTripFormProps = {
  friends: Friend[];
  action?: typeof createTrip;
};

export function CreateTripForm({
  friends,
  action = createTrip,
}: CreateTripFormProps) {
  const form = useForm<CreateTripInput>({
    resolver: zodResolver(createTripSchema),
    defaultValues: { name: "", participantIds: [] },
  });
  const {
    register,
    control,
    setValue,
    formState: { errors },
  } = form;
  const selected = useWatch({ control, name: "participantIds" });

  const toggle = (userId: string) => {
    setValue(
      "participantIds",
      selected.includes(userId)
        ? selected.filter((id) => id !== userId)
        : [...selected, userId],
    );
  };

  const usernames = (ids: string[]) =>
    friends.filter((f) => ids.includes(f.userId)).map((f) => f.username);

  const steps: WizardStep<CreateTripInput>[] = [
    {
      id: "name",
      title: "What's the trip called?",
      fields: ["name"],
      render: () => (
        <FormField
          id="trip-name"
          label="Trip name"
          maxLength={50}
          autoComplete="off"
          placeholder="e.g. Goa with college friends"
          error={errors.name?.message}
          {...register("name")}
        />
      ),
    },
    {
      id: "friends",
      title: "Who's coming?",
      fields: ["participantIds"],
      render: () => (
        <fieldset className="grid gap-2">
          <legend className="mb-2 flex w-full items-center justify-between text-sm font-medium">
            <span>Choose friends</span>
            <span
              className="text-muted-foreground font-normal"
              aria-live="polite"
            >
              {selected.length} selected
            </span>
          </legend>
          {friends.length === 0 ? (
            <p className="bg-card text-muted-foreground rounded-xl border px-4 py-6 text-center text-sm">
              You can create a solo trip, or{" "}
              <Link
                href="/friends"
                className="text-primary font-medium underline-offset-4 hover:underline"
              >
                add friends first
              </Link>
              .
            </p>
          ) : (
            <ul className="bg-card divide-y rounded-xl border">
              {friends.map((friend) => {
                const checked = selected.includes(friend.userId);
                return (
                  <li key={friend.userId}>
                    <label className="flex min-h-14 cursor-pointer items-center gap-3 px-4 py-2">
                      <input
                        type="checkbox"
                        className="peer sr-only"
                        checked={checked}
                        onChange={() => toggle(friend.userId)}
                      />
                      <UserInitial username={friend.username} />
                      <span className="min-w-0 flex-1 truncate font-medium">
                        {friend.username}
                      </span>
                      <span
                        aria-hidden
                        className={cn(
                          "peer-focus-visible:ring-ring/50 flex size-6 items-center justify-center rounded-md border-2 peer-focus-visible:ring-3",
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
          )}
        </fieldset>
      ),
    },
  ];

  return (
    <FormWizard
      form={form}
      steps={steps}
      review={[
        { label: "Trip name", stepId: "name", value: (v) => v.name },
        {
          label: "Friends",
          stepId: "friends",
          value: (v) => usernames(v.participantIds).join(", ") || "Just you",
        },
      ]}
      submitLabel="Create trip"
      submittingLabel="Creating trip…"
      onSubmit={action}
    />
  );
}
