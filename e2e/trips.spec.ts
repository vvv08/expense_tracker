import { expect, test, type Page } from "@playwright/test";

import {
  answerStep,
  goToSection,
  makeFriends,
  newSignedInPage,
  newUser,
  visibleText,
} from "./helpers";

const TRIPS_PAGES = {
  ongoing: "/trips",
  pending: "/trips/pending",
  requests: "/trips/requests",
  completed: "/trips/completed",
} as const;

async function openTripsTab(page: Page, section: keyof typeof TRIPS_PAGES) {
  await page.goto(TRIPS_PAGES[section]);
}

async function createTrip(page: Page, name: string, friends: string[]) {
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

/** The trip's status badge (not the sidebar's section links of the same name). */
function statusBadge(page: Page, status: string) {
  return page
    .getByRole("main")
    .getByText(status, { exact: true })
    .filter({ visible: true });
}

/** Opens Participants or Trip actions from a trip page (sidebar or drawer). */
async function openSection(page: Page, title: "Participants" | "Trip actions") {
  await goToSection(page, title);
}

async function backToTrip(page: Page, trip: string) {
  await page.getByRole("link", { name: trip }).click();
  await expect(page.getByRole("heading", { name: trip })).toBeVisible();
}

test("create a trip, answer invites, then complete it", async ({
  browser,
}, testInfo) => {
  // Three accounts, two friendships and two invites: the longest flow.
  test.setTimeout(120_000);
  const [alice, bob, carol] = [newUser(), newUser(), newUser()];
  const a = await newSignedInPage(browser, testInfo, alice);
  const b = await newSignedInPage(browser, testInfo, bob);
  const c = await newSignedInPage(browser, testInfo, carol);
  await makeFriends(a, b, bob, alice);
  await makeFriends(a, c, carol, alice);

  const trip = `Goa ${Date.now()}`;
  await createTrip(a, trip, [bob.username, carol.username]);
  await expect(statusBadge(a, "Participation pending")).toBeVisible();

  // The trip page shows only the summary; sections are in the sidebar or drawer.
  await expect(
    a.getByRole("main").getByRole("button", {
      name: /Delete trip|Mark as completed|Cancel invite/,
    }),
  ).toHaveCount(0);
  await expect(a.getByRole("main").getByText(bob.username)).toHaveCount(0);
  await openTripsTab(a, "pending");
  await expect(a.getByRole("main").getByText(trip)).toBeVisible();

  // Bob sees the request with the creator and the other invitee, and accepts.
  await openTripsTab(b, "requests");
  await expect(visibleText(b, `Invited by ${alice.username}`)).toBeVisible();
  await expect(visibleText(b, `${carol.username} · invited`)).toBeVisible();
  await b.getByRole("button", { name: `Accept invite to ${trip}` }).click();
  await expect(visibleText(b, "No trip requests.")).toBeVisible();
  await openTripsTab(b, "pending");
  await expect(b.getByRole("main").getByText(trip)).toBeVisible();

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
    .getByRole("main")
    .getByRole("link", { name: new RegExp(trip) })
    .click();
  // Wait for the trip page itself: the Ongoing list's heading is also "Ongoing".
  await expect(a.getByRole("heading", { level: 1, name: trip })).toBeVisible();
  await expect(statusBadge(a, "Ongoing")).toBeVisible();

  await openSection(a, "Participants");
  await expect(visibleText(a, "Rejected")).toBeVisible();
  await backToTrip(a, trip);

  // Bob, a participant, can see Trip actions but not use them.
  await openTripsTab(b, "ongoing");
  await b
    .getByRole("main")
    .getByRole("link", { name: new RegExp(trip) })
    .click();
  await expect(b.getByRole("heading", { level: 1, name: trip })).toBeVisible();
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
  await expect(statusBadge(a, "Completed")).toBeVisible();
  await openSection(a, "Trip actions");
  await expect(
    visibleText(a, "This trip is completed. No actions available."),
  ).toBeVisible();

  await openTripsTab(b, "completed");
  await expect(b.getByRole("main").getByText(trip)).toBeVisible();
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
  await expect(statusBadge(a, "Ongoing")).toBeVisible();

  // Inside a trip, only that trip's sections are offered.
  if ((a.viewportSize()?.width ?? 0) >= 1024) {
    const tripNav = a.getByRole("navigation", { name: "Trip sections" });
    await expect(tripNav.getByText(solo)).toBeVisible();
    await expect(
      tripNav.getByRole("link", { name: "Overview" }),
    ).toHaveAttribute("aria-current", "page");
    await expect(
      a.getByRole("navigation", { name: "Trips sections" }),
    ).toHaveCount(0);
  } else {
    await a.getByRole("button", { name: `${solo} sections` }).click();
    const drawer = a.getByRole("dialog");
    await expect(drawer.getByRole("link")).toHaveText([
      "Overview",
      "Participants",
      "Trip actions",
    ]);
    await drawer.getByRole("button", { name: "Close sections" }).click();
    await expect(drawer).toHaveCount(0);
  }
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
  await expect(statusBadge(a, "Ongoing")).toBeVisible();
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
