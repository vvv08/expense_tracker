"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useForm } from "react-hook-form";

import { FormField } from "@/components/shared/form-field";
import { FormWizard, type WizardStep } from "@/components/shared/form-wizard";

import * as actions from "./actions";
import { logInSchema, type LogInInput } from "./schemas";

type LogInFormProps = {
  action?: typeof actions.logIn;
  checkEmail?: typeof actions.checkEmailRegistered;
};

export function LogInForm({
  action = actions.logIn,
  checkEmail = actions.checkEmailRegistered,
}: LogInFormProps) {
  const form = useForm<LogInInput>({
    resolver: zodResolver(logInSchema),
    defaultValues: { email: "", password: "" },
  });
  const {
    register,
    formState: { errors },
  } = form;

  const steps: WizardStep<LogInInput>[] = [
    {
      id: "email",
      title: "What's your email?",
      fields: ["email"],
      check: (v) => checkEmail(v.email),
      render: () => (
        <FormField
          id="email"
          label="Email"
          type="email"
          autoComplete="email"
          inputMode="email"
          error={errors.email?.message}
          {...register("email")}
        />
      ),
    },
    {
      id: "password",
      title: "Enter your password",
      fields: ["password"],
      render: () => (
        <FormField
          id="password"
          label="Password"
          type="password"
          autoComplete="current-password"
          error={errors.password?.message}
          {...register("password")}
        />
      ),
    },
  ];

  return (
    <div className="grid gap-4">
      <FormWizard
        form={form}
        steps={steps}
        submitLabel="Log in"
        submittingLabel="Logging in…"
        onSubmit={action}
      />
      <p className="text-muted-foreground text-center text-sm">
        New here?{" "}
        <Link
          href="/signup"
          className="text-primary font-medium underline-offset-4 hover:underline"
        >
          Create an account
        </Link>
      </p>
    </div>
  );
}
