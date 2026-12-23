import { expect, test, type Page } from "@playwright/test";

import {
  goToSection,
  newSignedInPage,
  newUser,
  search,
  visibleText,
} from "./helpers";

/** Opens a Friends section from the Add friends page. */
async function openSection(page: Page, label: string) {
  await page.goto("/friends");
  await goToSection(page, label);
}

test("send, accept and remove a friend", async ({ browser }, testInfo) => {
  const alice = newUser();
  const bob = newUser();
  const a = await newSignedInPage(browser, testInfo, alice);
  const b = await newSignedInPage(browser, testInfo, bob);

  // Instant search: a hint below 2 characters, results as you type.
  const searchBox = a.getByRole("searchbox", { name: "Search users" });
  await searchBox.fill(bob.username.charAt(0));
  await expect(visibleText(a, "Type at least 2 characters")).toBeVisible();
  await expect(
    a.getByRole("button", { name: "Search", exact: true }),
  ).toHaveCount(0);

  // Search by exact email and exact phone, then by part of the username.
  await search(a, bob.email);
  await expect(visibleText(a, bob.username)).toBeVisible();
  await search(a, bob.phone);
  await expect(visibleText(a, bob.username)).toBeVisible();
  await search(a, bob.email.slice(0, 8));
  await expect(visibleText(a, "No users found.")).toBeVisible();
  await search(a, bob.username.slice(0, 10));
  await a.getByRole("button", { name: "Add friend" }).first().waitFor();
  await search(a, bob.username);
  await a.getByRole("button", { name: "Add friend" }).click();
  await expect(visibleText(a, "Requested")).toBeVisible();

  // The search is cleared by a refresh and by leaving the page.
  await a.reload();
  await expect(searchBox).toHaveValue("");
  await expect(visibleText(a, /Results for/)).toHaveCount(0);
  await search(a, bob.username);
  await a
    .getByRole("navigation", { name: "Main" })
    .getByRole("link", { name: "Trips" })
    .click();
  await expect(a.getByRole("heading", { name: "Ongoing" })).toBeVisible();
  await a
    .getByRole("navigation", { name: "Main" })
    .getByRole("link", { name: "Friends" })
    .click();
  await expect(searchBox).toHaveValue("");
  await expect(visibleText(a, /Results for/)).toHaveCount(0);

  await openSection(a, "Requests sent");
  await expect(a.getByRole("main").getByText(bob.username)).toBeVisible();
  await expect(a.getByRole("button", { name: /View info/ })).toHaveCount(0);

  // Bob sees it as pending, can't send one back, and gets a notification.
  await search(b, alice.username);
  await expect(b.getByRole("button", { name: "Add friend" })).toHaveCount(0);
  await openSection(b, "Request pending");
  await expect(
    b.getByRole("link", { name: /Notifications, 1 unread/ }),
  ).toBeVisible();
  await b
    .getByRole("button", { name: `Accept request from ${alice.username}` })
    .click();
  await expect(visibleText(b, "No requests waiting for you.")).toBeVisible();
  await goToSection(b, "Friends");
  await expect(b.getByRole("main").getByText(alice.username)).toBeVisible();

  // Alice is notified and sees Bob as a friend.
  await openSection(a, "Friends");
  await expect(a.getByRole("main").getByText(bob.username)).toBeVisible();
  await a.getByRole("link", { name: /Notifications, 1 unread/ }).click();
  await expect(
    visibleText(a, `${bob.username} accepted your friend request`),
  ).toBeVisible();
  await expect(
    a.getByRole("link", { name: "Notifications", exact: true }),
  ).toBeVisible();

  // Friends can see each other's contact details.
  await a.goto("/friends/list");
  await a
    .getByRole("button", { name: `View info for ${bob.username}` })
    .click();
  const sheet = a.getByRole("dialog");
  await expect(sheet.getByText(bob.email)).toBeVisible();
  await expect(sheet.getByText(bob.phone)).toBeVisible();
  await expect(sheet.getByText("Friends since")).toBeVisible();
  await a.keyboard.press("Escape");

  // Removing asks for confirmation.
  await a.goto("/friends/list");
  await a.getByRole("button", { name: `Remove ${bob.username}` }).click();
  await a.getByRole("button", { name: "Remove", exact: true }).click();
  await expect(visibleText(a, "No friends yet.")).toBeVisible();
});

test("reject, re-send and cancel a request", async ({ browser }, testInfo) => {
  const alice = newUser();
  const carol = newUser();
  const a = await newSignedInPage(browser, testInfo, alice);
  const c = await newSignedInPage(browser, testInfo, carol);

  await search(a, carol.username);
  await a.getByRole("button", { name: "Add friend" }).click();
  await expect(visibleText(a, "Requested")).toBeVisible();

  await openSection(c, "Request pending");
  await c
    .getByRole("button", { name: `Reject request from ${alice.username}` })
    .click();
  await expect(visibleText(c, "No requests waiting for you.")).toBeVisible();

  await a.goto("/notifications");
  await expect(
    visibleText(a, `${carol.username} rejected your friend request`),
  ).toBeVisible();

  // Re-send after rejection, then cancel it.
  await a.goto("/friends");
  await search(a, carol.username);
  await a.getByRole("button", { name: "Add friend" }).click();
  await a
    .getByRole("button", { name: `Cancel request to ${carol.username}` })
    .click();
  await expect(a.getByRole("button", { name: "Add friend" })).toBeVisible();

  await openSection(c, "Request pending");
  await expect(visibleText(c, "No requests waiting for you.")).toBeVisible();
});

test("sections: sidebar on desktop, right-side drawer on phones and tablets", async ({
  browser,
}, testInfo) => {
  const a = await newSignedInPage(browser, testInfo, newUser());
  const desktop = (a.viewportSize()?.width ?? 0) >= 1024;

  if (desktop) {
    const sidebar = a.getByRole("navigation", { name: "Friends sections" });
    await expect(
      sidebar.getByRole("link", { name: "Add friends" }),
    ).toHaveAttribute("aria-current", "page");
    await expect(
      sidebar.getByRole("link", { name: "Request pending, 0" }),
    ).toBeVisible();
    await expect(a.getByRole("button", { name: /sections$/ })).toBeHidden();

    await a
      .getByRole("navigation", { name: "Main" })
      .getByRole("link", { name: "Trips" })
      .click();
    await expect(
      a
        .getByRole("navigation", { name: "Trips sections" })
        .getByRole("link", { name: "Create trip" }),
    ).toBeVisible();
    await expect(
      a.getByRole("navigation", { name: "Friends sections" }),
    ).toHaveCount(0);

    await a.getByRole("link", { name: /Notifications/ }).click();
    await expect(
      a.getByRole("heading", { name: "Notifications" }),
    ).toBeVisible();
    await expect(a.getByRole("navigation", { name: /sections$/ })).toHaveCount(
      0,
    );
    return;
  }

  const open = () =>
    a.getByRole("button", { name: "Friends sections" }).click();
  const drawer = a.getByRole("dialog");

  await open();
  await expect(
    drawer.getByRole("link", { name: "Add friends" }),
  ).toHaveAttribute("aria-current", "page");
  await drawer.getByRole("button", { name: "Close sections" }).click();
  await expect(drawer).toHaveCount(0);

  // Tapping outside the drawer (the dimmed page on the left) closes it.
  await open();
  await expect(drawer).toBeVisible();
  await a.mouse.click(10, (a.viewportSize()?.height ?? 600) / 2);
  await expect(drawer).toHaveCount(0);

  // Choosing a section closes it and opens that page.
  await goToSection(a, "Requests sent");
  await expect(a).toHaveURL(/\/friends\/sent$/);
});
