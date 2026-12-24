"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";

import { FormField } from "@/components/shared/form-field";
import {
  FormWizard,
  type WizardSubmitResult,
} from "@/components/shared/form-wizard";

import { nameFormSchema, type NameFormInput } from "./schemas";

type NameFormProps = {
  /** e.g. "What's the category called?" */
  question: string;
  /** e.g. "Category name" */
  label: string;
  placeholder?: string;
  submitLabel: string;
  action: (input: NameFormInput) => Promise<WizardSubmitResult<NameFormInput>>;
};

/** Name → Review → Create. Used for both categories and payment modes. */
export function NameForm({
  question,
  label,
  placeholder,
  submitLabel,
  action,
}: NameFormProps) {
  const form = useForm<NameFormInput>({
    resolver: zodResolver(nameFormSchema),
    defaultValues: { name: "" },
  });
  const {
    register,
    formState: { errors },
  } = form;

  return (
    <FormWizard
      form={form}
      steps={[
        {
          id: "name",
          title: question,
          fields: ["name"],
          render: () => (
            <FormField
              id="name"
              label={label}
              maxLength={30}
              autoComplete="off"
              placeholder={placeholder}
              error={errors.name?.message}
              {...register("name")}
            />
          ),
        },
      ]}
      review={[{ label, stepId: "name", value: (v) => v.name.trim() }]}
      submitLabel={submitLabel}
      submittingLabel="Adding…"
      onSubmit={action}
    />
  );
}
