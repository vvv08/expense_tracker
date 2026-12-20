import { expect, test, type Page } from "@playwright/test";

import { makeFriends, newSignedInPage, newUser } from "./helpers";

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
  await expect(a.getByText("Participation pending")).toBeVisible();
  await openTripsTab(a, "pending");
  await expect(a.getByRole("tabpanel").getByText(trip)).toBeVisible();

  // Bob sees the request with the creator and the other invitee, and accepts.
  await openTripsTab(b, "requests");
  await expect(b.getByText(`Invited by ${alice.username}`)).toBeVisible();
  await expect(b.getByText(`${carol.username} · invited`)).toBeVisible();
  await b.getByRole("button", { name: `Accept invite to ${trip}` }).click();
  await expect(b.getByText("No trip requests.")).toBeVisible();
  await openTripsTab(b, "pending");
  await expect(b.getByRole("tabpanel").getByText(trip)).toBeVisible();

  // Carol rejects: everyone has answered, so the trip becomes ongoing.
  await openTripsTab(c, "requests");
  await expect(c.getByText(`${bob.username} · going`)).toBeVisible();
  await c.getByRole("button", { name: `Reject invite to ${trip}` }).click();
  await expect(c.getByText("No trip requests.")).toBeVisible();

  await a.goto("/notifications");
  await expect(
    a.getByText(`${bob.username} accepted your invite to ${trip}`),
  ).toBeVisible();
  await expect(
    a.getByText(`${carol.username} rejected your invite to ${trip}`),
  ).toBeVisible();

  await openTripsTab(a, "ongoing");
  await a
    .getByRole("tabpanel")
    .getByRole("link", { name: new RegExp(trip) })
    .click();
  await expect(a.getByText("Ongoing", { exact: true })).toBeVisible();
  await expect(a.getByText("Rejected")).toBeVisible();

  await a.getByRole("button", { name: "Mark as completed" }).click();
  await a
    .getByRole("alertdialog")
    .getByRole("button", { name: "Mark as completed" })
    .click();
  await expect(a.getByText("Completed", { exact: true })).toBeVisible();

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
  await expect(a.getByText("Ongoing", { exact: true })).toBeVisible();
  await expect(a.getByText("Just you on this trip.")).toBeVisible();

  await makeFriends(a, b, bob, alice);

  // Cancelling the last pending invite makes the trip ongoing.
  const cancelled = `Cancel ${Date.now()}`;
  await createTrip(a, cancelled, [bob.username]);
  await a
    .getByRole("button", { name: `Cancel invite for ${bob.username}` })
    .click();
  await expect(a.getByText("Ongoing", { exact: true })).toBeVisible();
  await openTripsTab(b, "requests");
  await expect(b.getByText("No trip requests.")).toBeVisible();

  // Deleting a pending trip tells the invitee and removes the request.
  const deleted = `Delete ${Date.now()}`;
  await createTrip(a, deleted, [bob.username]);
  await openTripsTab(b, "requests");
  await expect(b.getByText(deleted)).toBeVisible();

  await a.getByRole("button", { name: "Delete trip" }).click();
  await a
    .getByRole("alertdialog")
    .getByRole("button", { name: "Delete trip" })
    .click();
  await expect(a).toHaveURL(/\/trips$/);

  await openTripsTab(b, "requests");
  await expect(b.getByText("No trip requests.")).toBeVisible();
  await b.goto("/notifications");
  await expect(
    b.getByText(`${alice.username} deleted ${deleted}`),
  ).toBeVisible();
});
