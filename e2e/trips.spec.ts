import { expect, test, type Page } from "@playwright/test";

import { makeFriends, newSignedInPage, newUser, visibleText } from "./helpers";

async function openTripsTab(page: Page, tab: string) {
  await page.goto(`/trips?tab=${tab}`);
}

async function createTrip(page: Page, name: string, friends: string[]) {
  await page.goto("/trips");
  await page.getByRole("link", { name: "Create trip" }).click();
  await page.getByLabel("Trip name").fill(name);
  for (const friend of friends) {
    await page.getByRole("checkbox", { name: friend }).check({ force: true });
  }
  await page.getByRole("button", { name: "Create trip" }).click();
  await expect(page.getByRole("heading", { name })).toBeVisible();
}

/** Opens Participants or Trip actions from the trip's landing page. */
async function openSection(page: Page, title: "Participants" | "Trip actions") {
  await page.getByRole("link", { name: new RegExp(`^${title}`) }).click();
  await expect(page.getByRole("heading", { name: title })).toBeVisible();
}

async function backToTrip(page: Page, trip: string) {
  await page.getByRole("link", { name: trip }).click();
  await expect(page.getByRole("heading", { name: trip })).toBeVisible();
}

test("create a trip, answer invites, then complete it", async ({
  browser,
}, testInfo) => {
  const [alice, bob, carol] = [newUser(), newUser(), newUser()];
  const a = await newSignedInPage(browser, testInfo, alice);
  const b = await newSignedInPage(browser, testInfo, bob);
  const c = await newSignedInPage(browser, testInfo, carol);
  await makeFriends(a, b, bob, alice);
  await makeFriends(a, c, carol, alice);

  const trip = `Goa ${Date.now()}`;
  await createTrip(a, trip, [bob.username, carol.username]);
  await expect(visibleText(a, "Participation pending")).toBeVisible();

  // The landing page shows only the summary and the two sections.
  await expect(a.getByRole("link", { name: /^Participants/ })).toContainText(
    "1 going · 2 pending",
  );
  await expect(a.getByRole("link", { name: /^Trip actions/ })).toBeVisible();
  await expect(
    a.getByRole("button", {
      name: /Delete trip|Mark as completed|Cancel invite/,
    }),
  ).toHaveCount(0);
  await expect(visibleText(a, bob.username)).toHaveCount(0);
  await openTripsTab(a, "pending");
  await expect(a.getByRole("tabpanel").getByText(trip)).toBeVisible();

  // Bob sees the request with the creator and the other invitee, and accepts.
  await openTripsTab(b, "requests");
  await expect(visibleText(b, `Invited by ${alice.username}`)).toBeVisible();
  await expect(visibleText(b, `${carol.username} · invited`)).toBeVisible();
  await b.getByRole("button", { name: `Accept invite to ${trip}` }).click();
  await expect(visibleText(b, "No trip requests.")).toBeVisible();
  await openTripsTab(b, "pending");
  await expect(b.getByRole("tabpanel").getByText(trip)).toBeVisible();

  // Carol rejects: everyone has answered, so the trip becomes ongoing.
  await openTripsTab(c, "requests");
  await expect(visibleText(c, `${bob.username} · going`)).toBeVisible();
  await c.getByRole("button", { name: `Reject invite to ${trip}` }).click();
  await expect(visibleText(c, "No trip requests.")).toBeVisible();

  await a.goto("/notifications");
  await expect(
    visibleText(a, `${bob.username} accepted your invite to ${trip}`),
  ).toBeVisible();
  await expect(
    visibleText(a, `${carol.username} rejected your invite to ${trip}`),
  ).toBeVisible();

  await openTripsTab(a, "ongoing");
  await a
    .getByRole("tabpanel")
    .getByRole("link", { name: new RegExp(trip) })
    .click();
  await expect(visibleText(a, "Ongoing", { exact: true })).toBeVisible();
  await expect(a.getByRole("link", { name: /^Participants/ })).toContainText(
    "2 going",
  );

  await openSection(a, "Participants");
  await expect(visibleText(a, "Rejected")).toBeVisible();
  await backToTrip(a, trip);

  // Bob, a participant, can see Trip actions but not use them.
  await openTripsTab(b, "ongoing");
  await b
    .getByRole("tabpanel")
    .getByRole("link", { name: new RegExp(trip) })
    .click();
  await openSection(b, "Trip actions");
  await expect(
    visibleText(b, `Only ${alice.username} can complete or delete this trip.`),
  ).toBeVisible();

  await openSection(a, "Trip actions");
  await a.getByRole("button", { name: "Mark as completed" }).click();
  await a
    .getByRole("alertdialog")
    .getByRole("button", { name: "Mark as completed" })
    .click();
  await expect(a.getByRole("heading", { name: trip })).toBeVisible();
  await expect(visibleText(a, "Completed", { exact: true })).toBeVisible();
  await openSection(a, "Trip actions");
  await expect(
    visibleText(a, "This trip is completed. No actions available."),
  ).toBeVisible();

  await openTripsTab(b, "completed");
  await expect(b.getByRole("tabpanel").getByText(trip)).toBeVisible();
});

test("solo trip, cancelled invite and deleted trip", async ({
  browser,
}, testInfo) => {
  const [alice, bob] = [newUser(), newUser()];
  const a = await newSignedInPage(browser, testInfo, alice);
  const b = await newSignedInPage(browser, testInfo, bob);

  // Solo trips start straight away.
  const solo = `Solo ${Date.now()}`;
  await createTrip(a, solo, []);
  await expect(visibleText(a, "Ongoing", { exact: true })).toBeVisible();
  await openSection(a, "Participants");
  await expect(visibleText(a, "Just you on this trip.")).toBeVisible();

  await makeFriends(a, b, bob, alice);

  // Cancelling the last pending invite makes the trip ongoing.
  const cancelled = `Cancel ${Date.now()}`;
  await createTrip(a, cancelled, [bob.username]);
  await openSection(a, "Participants");
  await a
    .getByRole("button", { name: `Cancel invite for ${bob.username}` })
    .click();
  await expect(visibleText(a, "Just you on this trip.")).toBeVisible();
  await backToTrip(a, cancelled);
  await expect(visibleText(a, "Ongoing", { exact: true })).toBeVisible();
  await openTripsTab(b, "requests");
  await expect(visibleText(b, "No trip requests.")).toBeVisible();

  // Deleting a pending trip tells the invitee and removes the request.
  const deleted = `Delete ${Date.now()}`;
  await createTrip(a, deleted, [bob.username]);
  await openTripsTab(b, "requests");
  await expect(visibleText(b, deleted)).toBeVisible();

  await openSection(a, "Trip actions");
  await expect(
    a.getByRole("button", { name: "Mark as completed" }),
  ).toHaveCount(0);
  await a.getByRole("button", { name: "Delete trip" }).click();
  await a
    .getByRole("alertdialog")
    .getByRole("button", { name: "Delete trip" })
    .click();
  await expect(a).toHaveURL(/\/trips$/);

  await openTripsTab(b, "requests");
  await expect(visibleText(b, "No trip requests.")).toBeVisible();
  await b.goto("/notifications");
  await expect(
    visibleText(b, `${alice.username} deleted ${deleted}`),
  ).toBeVisible();
});
