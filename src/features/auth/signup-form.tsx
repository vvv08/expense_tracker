"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useForm } from "react-hook-form";

import { FormField } from "@/components/shared/form-field";
import { FormWizard, type WizardStep } from "@/components/shared/form-wizard";

import * as actions from "./actions";
import { signUpSchema, type SignUpInput } from "./schemas";

type SignUpFormProps = {
  action?: typeof actions.signUp;
  checks?: {
    email: typeof actions.checkEmailAvailable;
    username: typeof actions.checkUsernameAvailable;
    phone: typeof actions.checkPhoneAvailable;
  };
};

const defaultChecks = {
  email: actions.checkEmailAvailable,
  username: actions.checkUsernameAvailable,
  phone: actions.checkPhoneAvailable,
};

export function SignUpForm({
  action = actions.signUp,
  checks = defaultChecks,
}: SignUpFormProps) {
  const form = useForm<SignUpInput>({
    resolver: zodResolver(signUpSchema),
    defaultValues: { email: "", username: "", password: "", phone: "" },
  });
  const {
    register,
    formState: { errors },
  } = form;

  const steps: WizardStep<SignUpInput>[] = [
    {
      id: "email",
      title: "What's your email?",
      fields: ["email"],
      check: (v) => checks.email(v.email),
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
      id: "username",
      title: "Choose a username",
      fields: ["username"],
      check: (v) => checks.username(v.username),
      render: () => (
        <FormField
          id="username"
          label="Username"
          autoComplete="username"
          autoCapitalize="none"
          spellCheck={false}
          hint="3–20 characters: lowercase letters, numbers or _"
          error={errors.username?.message}
          {...register("username")}
        />
      ),
    },
    {
      id: "password",
      title: "Create a password",
      fields: ["password"],
      render: () => (
        <FormField
          id="password"
          label="Password"
          type="password"
          autoComplete="new-password"
          hint="At least 8 characters"
          error={errors.password?.message}
          {...register("password")}
        />
      ),
    },
    {
      id: "phone",
      title: "What's your phone number?",
      fields: ["phone"],
      check: (v) => checks.phone(v.phone),
      render: () => (
        <FormField
          id="phone"
          label="Phone number"
          type="tel"
          inputMode="numeric"
          autoComplete="tel-national"
          maxLength={10}
          placeholder="10-digit mobile number"
          error={errors.phone?.message}
          {...register("phone")}
        />
      ),
    },
  ];

  return (
    <div className="grid gap-4">
      <FormWizard
        form={form}
        steps={steps}
        review={[
          { label: "Email", stepId: "email", value: (v) => v.email },
          { label: "Username", stepId: "username", value: (v) => v.username },
          { label: "Password", stepId: "password", value: () => "••••••••" },
          { label: "Phone number", stepId: "phone", value: (v) => v.phone },
        ]}
        submitLabel="Create account"
        submittingLabel="Creating account…"
        onSubmit={action}
      />
      <p className="text-muted-foreground text-center text-sm">
        Already have an account?{" "}
        <Link
          href="/login"
          className="text-primary font-medium underline-offset-4 hover:underline"
        >
          Log in
        </Link>
      </p>
    </div>
  );
}
