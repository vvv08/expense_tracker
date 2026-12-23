import { expect, test } from "@playwright/test";

import { answerStep, logIn, logOut, newUser, signUp } from "./helpers";

test("homepage offers Create an account and Login", async ({ page }) => {
  await page.goto("/");
  await expect(
    page.getByRole("link", { name: "Create an account" }),
  ).toBeVisible();
  await expect(page.getByRole("link", { name: "Login" })).toBeVisible();
});

test("logged-out users are sent to the homepage", async ({ page }) => {
  await page.goto("/friends");
  await expect(page).toHaveURL(/\/$/);
});

test("sign up, log out and log back in", async ({ page }) => {
  const user = newUser();
  await signUp(page, user);

  await expect(
    page.getByRole("heading", { name: "Add friends" }),
  ).toBeVisible();
  await expect(
    page
      .getByRole("navigation", { name: "Main" })
      .getByRole("link", { name: "Trips" }),
  ).toBeVisible();

  await logOut(page);
  await logIn(page, user);

  await page
    .getByRole("navigation", { name: "Main" })
    .getByRole("link", { name: "Trips" })
    .click();
  await expect(page.getByRole("heading", { name: "Ongoing" })).toBeVisible();
});

test("sign-up wizard: one question at a time, Back keeps answers, review before creating", async ({
  page,
}) => {
  const user = newUser();
  await page.goto("/signup");
  await expect(page.getByText("Step 1 of 5")).toBeVisible();
  await expect(page.getByLabel("Username")).toHaveCount(0);

  // Enter does not move on.
  await page.getByLabel("Email").fill(user.email);
  await page.getByLabel("Email").press("Enter");
  await expect(page.getByText("Step 1 of 5")).toBeVisible();

  await page.getByRole("button", { name: "Next" }).click();
  await answerStep(page, "Username", user.username);
  await expect(page.getByText("Step 3 of 5")).toBeVisible();
  await page.getByRole("button", { name: "Back" }).click();
  await expect(page.getByLabel("Username")).toHaveValue(user.username);
  await page.getByRole("button", { name: "Next" }).click();
  await answerStep(page, "Password", user.password);
  await answerStep(page, "Phone number", user.phone);

  await expect(
    page.getByRole("heading", { name: "Review your answers" }),
  ).toBeVisible();
  await expect(page.getByText(user.email)).toBeVisible();
  await expect(page.getByText("••••••••")).toBeVisible();
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page).toHaveURL(/\/friends$/);
});

test("wrong password shows a generic error", async ({ page }) => {
  const user = newUser();
  await signUp(page, user);
  await logOut(page);

  await page.goto("/login");
  await answerStep(page, "Email", user.email);
  await page.getByLabel("Password").fill("not-the-password");
  await page.getByRole("button", { name: "Log in" }).click();
  await expect(
    page.getByRole("alert").filter({ hasText: "Invalid email or password" }),
  ).toBeVisible();
});

test("email, username and phone must be unique, checked at each step", async ({
  page,
}) => {
  const existing = newUser();
  await signUp(page, existing);
  await logOut(page);

  const other = newUser();
  await page.goto("/signup");
  await answerStep(page, "Email", existing.email);
  await expect(
    page.getByText("An account with this email already exists"),
  ).toBeVisible();
  await expect(page.getByText("Step 1 of 5")).toBeVisible();

  await answerStep(page, "Email", other.email);
  await answerStep(page, "Username", existing.username);
  await expect(page.getByText("This username is taken")).toBeVisible();
  await expect(page.getByText("Step 2 of 5")).toBeVisible();

  await answerStep(page, "Username", other.username);
  await answerStep(page, "Password", other.password);
  await answerStep(page, "Phone number", existing.phone);
  await expect(
    page.getByText("This phone number is already registered"),
  ).toBeVisible();
  await expect(page.getByText("Step 4 of 5")).toBeVisible();
});

test("log-in wizard says when no account has the email", async ({ page }) => {
  await page.goto("/login");
  await expect(page.getByText("Step 1 of 2")).toBeVisible();
  await answerStep(page, "Email", newUser().email);
  await expect(page.getByText("No account with this email")).toBeVisible();
  await expect(page.getByLabel("Password")).toHaveCount(0);
});

test("after 6 hours of inactivity the user is logged out", async ({
  page,
  context,
}) => {
  await signUp(page, newUser());

  // The last_active cookie lasts 6 hours; removing it is what its expiry looks like.
  await context.clearCookies({ name: "last_active" });
  await page.goto("/friends");

  await expect(page).toHaveURL(/\/\?expired=1$/);
  await expect(page.getByRole("status")).toContainText(
    "logged out after 6 hours of inactivity",
  );

  await page.goto("/friends");
  await expect(page).toHaveURL(/\/$/);
});
