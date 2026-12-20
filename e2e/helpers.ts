import { expect, type Page } from "@playwright/test";

export type TestUser = {
  email: string;
  username: string;
  password: string;
  phone: string;
};

/** A throwaway account with random, valid details. */
export function newUser(): TestUser {
  const id =
    `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`.slice(
      -12,
    );
  return {
    email: `e2e-${id}@example.com`,
    username: `e2e_${id}`,
    password: "e2e-password",
    phone: String(Math.floor(6_000_000_000 + Math.random() * 3_999_999_999)),
  };
}

export async function signUp(page: Page, user: TestUser) {
  await page.goto("/signup");
  await page.getByLabel("Email").fill(user.email);
  await page.getByLabel("Username").fill(user.username);
  await page.getByLabel("Password").fill(user.password);
  await page.getByLabel("Phone number").fill(user.phone);
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page).toHaveURL(/\/friends$/);
}

export async function logIn(page: Page, user: TestUser) {
  await page.goto("/login");
  await page.getByLabel("Email").fill(user.email);
  await page.getByLabel("Password").fill(user.password);
  await page.getByRole("button", { name: "Log in" }).click();
  await expect(page).toHaveURL(/\/friends$/);
}

export async function logOut(page: Page) {
  await page.getByRole("button", { name: "Account menu" }).click();
  await page.getByRole("menuitem", { name: "Log out" }).click();
  await expect(page).toHaveURL(/\/$/);
}

export async function search(page: Page, query: string) {
  await page.getByRole("searchbox", { name: "Search users" }).fill(query);
  await page.getByRole("button", { name: "Search", exact: true }).click();
  await expect(page.getByText(`Results for “${query}”`)).toBeVisible();
}
