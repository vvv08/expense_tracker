import {
  expect,
  test,
  type Browser,
  type Page,
  type TestInfo,
} from "@playwright/test";

import { newUser, search, signUp, type TestUser } from "./helpers";

async function newSignedInPage(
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

async function openTab(page: Page, name: RegExp) {
  await page.goto("/friends");
  await page.getByRole("tab", { name }).click();
}

test("send, accept and remove a friend", async ({ browser }, testInfo) => {
  const alice = newUser();
  const bob = newUser();
  const a = await newSignedInPage(browser, testInfo, alice);
  const b = await newSignedInPage(browser, testInfo, bob);

  // Search by exact email and exact phone, then by part of the username.
  await search(a, bob.email);
  await expect(a.getByText(bob.username)).toBeVisible();
  await search(a, bob.phone);
  await expect(a.getByText(bob.username)).toBeVisible();
  await search(a, bob.email.slice(0, 8));
  await expect(a.getByText("No users found.")).toBeVisible();
  await search(a, bob.username.slice(0, 10));
  await a.getByRole("button", { name: "Add friend" }).first().waitFor();
  await search(a, bob.username);
  await a.getByRole("button", { name: "Add friend" }).click();
  await expect(a.getByText("Requested")).toBeVisible();

  await openTab(a, /Requests sent/);
  await expect(a.getByRole("tabpanel").getByText(bob.username)).toBeVisible();

  // Bob sees it as pending, can't send one back, and gets a notification.
  await search(b, alice.username);
  await expect(b.getByRole("button", { name: "Add friend" })).toHaveCount(0);
  await openTab(b, /Request pending/);
  await expect(
    b.getByRole("link", { name: /Notifications, 1 unread/ }),
  ).toBeVisible();
  await b
    .getByRole("button", { name: `Accept request from ${alice.username}` })
    .click();
  await expect(b.getByText("No requests waiting for you.")).toBeVisible();
  await b
    .getByRole("tab", { name: /Friends/ })
    .first()
    .click();
  await expect(b.getByRole("tabpanel").getByText(alice.username)).toBeVisible();

  // Alice is notified and sees Bob as a friend.
  await a.goto("/friends");
  await expect(a.getByRole("tabpanel").getByText(bob.username)).toBeVisible();
  await a.getByRole("link", { name: /Notifications, 1 unread/ }).click();
  await expect(
    a.getByText(`${bob.username} accepted your friend request`),
  ).toBeVisible();
  await expect(
    a.getByRole("link", { name: "Notifications", exact: true }),
  ).toBeVisible();

  // Removing asks for confirmation.
  await a.goto("/friends");
  await a.getByRole("button", { name: `Remove ${bob.username}` }).click();
  await a.getByRole("button", { name: "Remove", exact: true }).click();
  await expect(a.getByText("No friends yet.")).toBeVisible();
});

test("reject, re-send and cancel a request", async ({ browser }, testInfo) => {
  const alice = newUser();
  const carol = newUser();
  const a = await newSignedInPage(browser, testInfo, alice);
  const c = await newSignedInPage(browser, testInfo, carol);

  await search(a, carol.username);
  await a.getByRole("button", { name: "Add friend" }).click();
  await expect(a.getByText("Requested")).toBeVisible();

  await openTab(c, /Request pending/);
  await c
    .getByRole("button", { name: `Reject request from ${alice.username}` })
    .click();
  await expect(c.getByText("No requests waiting for you.")).toBeVisible();

  await a.goto("/notifications");
  await expect(
    a.getByText(`${carol.username} rejected your friend request`),
  ).toBeVisible();

  // Re-send after rejection, then cancel it.
  await a.goto("/friends");
  await search(a, carol.username);
  await a.getByRole("button", { name: "Add friend" }).click();
  await a
    .getByRole("button", { name: `Cancel request to ${carol.username}` })
    .click();
  await expect(a.getByRole("button", { name: "Add friend" })).toBeVisible();

  await openTab(c, /Request pending/);
  await expect(c.getByText("No requests waiting for you.")).toBeVisible();
});
