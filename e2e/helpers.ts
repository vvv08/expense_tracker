import {
  expect,
  type Browser,
  type Page,
  type TestInfo,
} from "@playwright/test";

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

/** Types into the instant search (no button) and waits for this query's results. */
export async function search(page: Page, query: string) {
  await page.getByRole("searchbox", { name: "Search users" }).fill(query);
  await expect(visibleText(page, `Results for “${query}”`)).toBeVisible();
}

/** A new browser session (same device as the test) with a freshly signed-up user. */
export async function newSignedInPage(
  browser: Browser,
  testInfo: TestInfo,
  user: TestUser,
) {
  const context = await browser.newContext({
    ...testInfo.project.use,
    baseURL: testInfo.project.use.baseURL,
  });
  const page = await context.newPage();
  await signUp(page, user);
  return page;
}

/** Makes two users friends: the first sends a request, the second accepts it. */
export async function makeFriends(
  a: Page,
  b: Page,
  bUser: TestUser,
  aUser: TestUser,
) {
  await a.goto("/friends");
  await search(a, bUser.username);
  await a.getByRole("button", { name: "Add friend" }).click();
  await expect(a.getByText("Requested")).toBeVisible();
  await b.goto("/friends?tab=pending");
  await b
    .getByRole("button", { name: `Accept request from ${aUser.username}` })
    .click();
  await expect(b.getByText("No requests waiting for you.")).toBeVisible();
}

/**
 * Text that is actually on screen. Next.js keeps recently visited pages in the
 * DOM but hidden (React Activity), and getByText would match those copies too.
 */
export function visibleText(
  page: Page,
  text: string | RegExp,
  options?: { exact?: boolean },
) {
  return page.getByText(text, options).filter({ visible: true });
}
