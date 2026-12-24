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

/** Answers one wizard question and presses Next. */
export async function answerStep(page: Page, label: string, value: string) {
  await page.getByLabel(label).fill(value);
  await page.getByRole("button", { name: "Next" }).click();
}

export async function signUp(page: Page, user: TestUser) {
  await page.goto("/signup");
  await answerStep(page, "Email", user.email);
  await answerStep(page, "Username", user.username);
  await answerStep(page, "Password", user.password);
  await answerStep(page, "Phone number", user.phone);
  await expect(
    page.getByRole("heading", { name: "Review your answers" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page).toHaveURL(/\/friends$/);
}

export async function logIn(page: Page, user: TestUser) {
  await page.goto("/login");
  await answerStep(page, "Email", user.email);
  await page.getByLabel("Password").fill(user.password);
  await page.getByRole("button", { name: "Log in" }).click();
  await expect(page).toHaveURL(/\/friends$/);
}

function isDesktop(page: Page) {
  return (page.viewportSize()?.width ?? 0) >= 1024;
}

/**
 * Opens a section (e.g. "Requests sent", "Participants") the way a user would:
 * from the sidebar on desktop, or the right-side drawer on phones and tablets.
 */
export async function goToSection(
  page: Page,
  label: string,
  heading: string = label,
) {
  const link = new RegExp(
    `^${label.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(, \\d+)?$`,
  );
  // Next keeps recently visited pages mounted but hidden, so match only what's on screen.
  if (isDesktop(page)) {
    await page
      .getByRole("navigation", { name: /sections$/ })
      .filter({ visible: true })
      .getByRole("link", { name: link })
      .click();
  } else {
    await page
      .getByRole("button", { name: /sections$/ })
      .filter({ visible: true })
      .click();
    await page.getByRole("dialog").getByRole("link", { name: link }).click();
    await expect(page.getByRole("dialog")).toHaveCount(0);
  }
  await expect(
    page
      .getByRole("heading", { level: 1, name: heading })
      .filter({ visible: true }),
  ).toBeVisible();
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
  await b.goto("/friends/pending");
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

/** Creates a trip through the wizard and waits for its page. */
export async function createTrip(page: Page, name: string, friends: string[]) {
  await page.goto("/trips/new");
  await answerStep(page, "Trip name", name);
  for (const friend of friends) {
    await page.getByRole("checkbox", { name: friend }).check({ force: true });
  }
  await page.getByRole("button", { name: "Next" }).click();
  await expect(
    page.getByRole("heading", { name: "Review your answers" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Create trip" }).click();
  await expect(page.getByRole("heading", { name })).toBeVisible();
}

/**
 * Presses a button at the end of a long page (e.g. a wizard's submit button
 * after a long Review). Scrolls to the bottom first, as a user would, so the
 * fixed bottom tab bar on phones isn't covering it.
 */
export async function pressAtBottom(page: Page, name: string) {
  await page.evaluate(() =>
    window.scrollTo(0, document.documentElement.scrollHeight),
  );
  // Activate it from the keyboard: on short phone screens Playwright's own
  // scroll-and-click can land on the review rows during the scroll. (Checked
  // by hand: once scrolled to the bottom the button is visible and tappable.)
  const button = page.getByRole("button", { name });
  await button.focus();
  await button.press("Enter");
}
