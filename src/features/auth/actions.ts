"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import type { ActionResult } from "@/lib/action-result";
import { LAST_ACTIVE_COOKIE, lastActiveCookieOptions } from "@/lib/session";
import { createClient } from "@/lib/supabase/server";

import {
  emailSchema,
  logInSchema,
  phoneSchema,
  signUpSchema,
  usernameSchema,
  type LogInInput,
  type SignUpInput,
} from "./schemas";

const TOO_MANY_ATTEMPTS =
  "Too many attempts. Please wait a few minutes and try again.";

function isRateLimited(code: string | undefined) {
  return (
    code === "over_request_rate_limit" || code === "over_email_send_rate_limit"
  );
}

async function markActive() {
  (await cookies()).set(LAST_ACTIVE_COOKIE, "1", lastActiveCookieOptions);
}

export async function signUp(
  input: SignUpInput,
): Promise<ActionResult<keyof SignUpInput>> {
  const parsed = signUpSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: "Please fix the highlighted fields." };
  }
  const { email, username, password, phone } = parsed.data;
  const supabase = await createClient();

  const { data: availability, error: availabilityError } = await supabase
    .rpc("check_signup_available", { p_username: username, p_phone: phone })
    .single<{ username_taken: boolean; phone_taken: boolean }>();
  if (availabilityError) {
    return { ok: false, error: "Something went wrong. Please try again." };
  }
  if (availability.username_taken || availability.phone_taken) {
    return {
      ok: false,
      fieldErrors: {
        ...(availability.username_taken && {
          username: "This username is taken",
        }),
        ...(availability.phone_taken && {
          phone: "This phone number is already registered",
        }),
      },
    };
  }

  const { error } = await supabase.auth.signUp({
    email,
    password,
    options: { data: { username, phone } },
  });
  if (error) {
    if (error.code === "user_already_exists" || error.code === "email_exists") {
      return {
        ok: false,
        fieldErrors: { email: "An account with this email already exists" },
      };
    }
    if (error.code === "weak_password") {
      return { ok: false, fieldErrors: { password: error.message } };
    }
    if (isRateLimited(error.code)) {
      return { ok: false, error: TOO_MANY_ATTEMPTS };
    }
    // Code and status only: never log the user's details.
    console.error("Sign-up failed", { code: error.code, status: error.status });
    return {
      ok: false,
      error: "Could not create your account. Please try again.",
    };
  }

  await markActive();
  redirect("/friends");
}

export async function logIn(input: LogInInput): Promise<ActionResult> {
  const parsed = logInSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: "Invalid email or password" };
  }
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword(parsed.data);
  if (error) {
    if (isRateLimited(error.code)) {
      return { ok: false, error: TOO_MANY_ATTEMPTS };
    }
    return { ok: false, error: "Invalid email or password" };
  }

  await markActive();
  redirect("/friends");
}

export async function logOut(reason?: "expired") {
  const supabase = await createClient();
  await supabase.auth.signOut({ scope: "local" });
  (await cookies()).delete(LAST_ACTIVE_COOKIE);
  redirect(reason === "expired" ? "/?expired=1" : "/");
}

/** Keeps the inactivity cookie alive while the user is active in an open tab. */
export async function touchSession() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (data?.claims) {
    await markActive();
  }
}

// Wizard step checks. Each returns a message to show, or undefined if fine.

const CHECK_FAILED = "Could not check right now. Please try again.";

async function emailRegistered(email: string): Promise<boolean | null> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("check_email_registered", {
    p_email: email,
  });
  return error ? null : data === true;
}

async function availability(username: string, phone: string) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .rpc("check_signup_available", { p_username: username, p_phone: phone })
    .single<{ username_taken: boolean; phone_taken: boolean }>();
  return error ? null : data;
}

export async function checkEmailAvailable(
  email: string,
): Promise<string | undefined> {
  const parsed = emailSchema.safeParse(email);
  if (!parsed.success) return parsed.error.issues[0]?.message;
  const taken = await emailRegistered(parsed.data);
  if (taken === null) return CHECK_FAILED;
  return taken ? "An account with this email already exists" : undefined;
}

export async function checkUsernameAvailable(
  username: string,
): Promise<string | undefined> {
  const parsed = usernameSchema.safeParse(username);
  if (!parsed.success) return parsed.error.issues[0]?.message;
  const result = await availability(parsed.data, "");
  if (!result) return CHECK_FAILED;
  return result.username_taken ? "This username is taken" : undefined;
}

export async function checkPhoneAvailable(
  phone: string,
): Promise<string | undefined> {
  const parsed = phoneSchema.safeParse(phone);
  if (!parsed.success) return parsed.error.issues[0]?.message;
  const result = await availability("", parsed.data);
  if (!result) return CHECK_FAILED;
  return result.phone_taken
    ? "This phone number is already registered"
    : undefined;
}

export async function checkEmailRegistered(
  email: string,
): Promise<string | undefined> {
  const parsed = emailSchema.safeParse(email);
  if (!parsed.success) return parsed.error.issues[0]?.message;
  const registered = await emailRegistered(parsed.data);
  if (registered === null) return CHECK_FAILED;
  return registered ? undefined : "No account with this email";
}
