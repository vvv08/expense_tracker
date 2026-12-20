import { expect, test } from "@playwright/test";

import { logIn, logOut, newUser, signUp } from "./helpers";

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

  await expect(page.getByRole("heading", { name: "Friends" })).toBeVisible();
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
  await expect(page.getByRole("heading", { name: "Trips" })).toBeVisible();
});

test("wrong password shows a generic error", async ({ page }) => {
  const user = newUser();
  await signUp(page, user);
  await logOut(page);

  await page.goto("/login");
  await page.getByLabel("Email").fill(user.email);
  await page.getByLabel("Password").fill("not-the-password");
  await page.getByRole("button", { name: "Log in" }).click();
  await expect(
    page.getByRole("alert").filter({ hasText: "Invalid email or password" }),
  ).toBeVisible();
});

test("email, username and phone must be unique", async ({ page }) => {
  const existing = newUser();
  await signUp(page, existing);
  await logOut(page);

  const other = newUser();
  await page.goto("/signup");
  await page.getByLabel("Email").fill(other.email);
  await page.getByLabel("Username").fill(existing.username);
  await page.getByLabel("Password").fill(other.password);
  await page.getByLabel("Phone number").fill(existing.phone);
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page.getByText("This username is taken")).toBeVisible();
  await expect(
    page.getByText("This phone number is already registered"),
  ).toBeVisible();

  await page.getByLabel("Email").fill(existing.email);
  await page.getByLabel("Username").fill(other.username);
  await page.getByLabel("Phone number").fill(other.phone);
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(
    page.getByText("An account with this email already exists"),
  ).toBeVisible();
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
