import { expect, test, type Page } from "@playwright/test";

import {
  answerStep,
  createTrip,
  goToSection,
  makeFriends,
  newSignedInPage,
  newUser,
  pressAtBottom,
  visibleText,
} from "./helpers";

function main(page: Page) {
  return page.getByRole("main");
}

/** From a trip's page, opens the Expense level (lands on Overall expense). */
async function openExpense(page: Page) {
  await goToSection(page, "Expense", "Overall expense");
}

async function addNamed(
  page: Page,
  section: "Categories" | "Payment modes",
  label: string,
  name: string,
) {
  await goToSection(page, section);
  await main(page)
    .getByRole("link", {
      name: section === "Categories" ? "Add category" : "Add payment mode",
    })
    .click();
  await answerStep(page, label, name);
  await page
    .getByRole("button", {
      name: section === "Categories" ? "Add category" : "Add payment mode",
    })
    .click();
}

type NewExpense = {
  description: string;
  amount: string;
  kind: RegExp;
  people?: string[];
};

async function addExpense(page: Page, e: NewExpense) {
  await goToSection(page, "My expenses");
  await main(page).getByRole("link", { name: "Add expense" }).click();
  await page.getByRole("radio", { name: "Food" }).check({ force: true });
  await page.getByRole("button", { name: "Next" }).click();
  await answerStep(page, "Description", e.description);
  await answerStep(page, "Amount (₹)", e.amount);
  await page.getByRole("radio", { name: "UPI" }).check({ force: true });
  await page.getByRole("button", { name: "Next" }).click();
  await page.getByRole("radio", { name: e.kind }).check({ force: true });
  await page.getByRole("button", { name: "Next" }).click();
  for (const person of e.people ?? []) {
    await page.getByRole("checkbox", { name: person }).check({ force: true });
  }
  if (e.people) await page.getByRole("button", { name: "Next" }).click();
  await page.getByRole("button", { name: "Next" }).click(); // date: today
  await expect(
    page.getByRole("heading", { name: "Review your answers" }),
  ).toBeVisible();
  await pressAtBottom(page, "Add expense");
  await expect(
    page.getByRole("heading", { level: 1, name: "My expenses" }),
  ).toBeVisible();
}

async function participantRow(page: Page, username: string) {
  return main(page)
    .getByRole("region", { name: "By participant" })
    .getByRole("row", { name: new RegExp(username) });
}

test("categories, payment modes, three kinds of expense, report, settling up and deleting", async ({
  browser,
}, testInfo) => {
  // Three accounts, friendships, a trip and several wizards: the longest flow.
  test.setTimeout(240_000);
  const [alice, bob, carol] = [newUser(), newUser(), newUser()];
  const a = await newSignedInPage(browser, testInfo, alice);
  const b = await newSignedInPage(browser, testInfo, bob);
  const c = await newSignedInPage(browser, testInfo, carol);
  await makeFriends(a, b, bob, alice);
  await makeFriends(a, c, carol, alice);

  const trip = `Goa ${Date.now()}`;
  await createTrip(a, trip, [bob.username, carol.username]);
  const tripUrl = a.url();
  for (const page of [b, c]) {
    await page.goto("/trips/requests");
    await page
      .getByRole("button", { name: `Accept invite to ${trip}` })
      .click();
    await expect(visibleText(page, "No trip requests.")).toBeVisible();
  }

  // Bob sets up a category and a payment mode; duplicates are refused at the name step.
  await b.goto(tripUrl);
  await openExpense(b);
  const expenseNav = b
    .getByRole("navigation", { name: "Expense sections" })
    .filter({ visible: true });
  if ((b.viewportSize()?.width ?? 0) >= 1024) {
    await expect(
      expenseNav.getByRole("link", { name: `‹ ${trip}` }),
    ).toBeVisible();
    await expect(
      expenseNav.getByRole("link", { name: "Overall expense" }),
    ).toHaveAttribute("aria-current", "page");
  }
  await addNamed(b, "Categories", "Category name", "Food");
  await expect(main(b).getByText(`by ${bob.username}`)).toBeVisible();
  await addNamed(b, "Payment modes", "Payment mode name", "UPI");
  await main(b).getByRole("link", { name: "Add payment mode" }).click();
  await answerStep(b, "Payment mode name", "upi");
  await b.getByRole("button", { name: "Add payment mode" }).click();
  await expect(
    visibleText(b, "This trip already has a payment mode with that name"),
  ).toBeVisible();
  await expect(visibleText(b, "Step 1 of 2")).toBeVisible();

  // Alice: group ₹300 with Bob and Carol (₹100 each). The date can't be in the future.
  await a.goto(tripUrl);
  await openExpense(a);
  await addExpense(a, {
    description: "Dinner",
    amount: "300",
    kind: /^Group expense/,
    people: [bob.username, carol.username],
  });
  await expect(main(a).getByText("Total you entered")).toBeVisible();
  await expect(main(a).getByText("₹300.00").first()).toBeVisible();
  await expect(
    main(a).getByText(
      `Split: You, ${[bob.username, carol.username].sort().join(", ")}`,
    ),
  ).toBeVisible();

  // Bob: paid ₹100 on Carol's behalf. Carol: an individual ₹50.
  await addExpense(b, {
    description: "Taxi",
    amount: "100",
    kind: /^Paid on behalf/,
    people: [carol.username],
  });
  await c.goto(tripUrl);
  await openExpense(c);
  await addExpense(c, {
    description: "Souvenir",
    amount: "50",
    kind: /^Individual/,
  });

  await c.goto("/notifications");
  await expect(
    visibleText(
      c,
      `${alice.username} added Dinner in ${trip}, your share ₹100.00`,
    ),
  ).toBeVisible();
  await expect(
    visibleText(c, `${bob.username} added Taxi in ${trip}, your share ₹100.00`),
  ).toBeVisible();

  // Overall expense: shared ₹400; Alice paid 300/share 100, Bob 100/100, Carol 0/200.
  await a.goto(`${tripUrl}/expense`);
  await expect(main(a).getByText("₹400.00").first()).toBeVisible();
  await expect(await participantRow(a, alice.username)).toContainText(
    "₹300.00₹100.00",
  );
  await expect(await participantRow(a, bob.username)).toContainText(
    "₹100.00₹100.00",
  );
  await expect(await participantRow(a, carol.username)).toContainText(
    "₹0.00₹200.00",
  );
  await expect(
    main(a).getByRole("list", { name: "Suggested payments" }),
  ).toHaveText(`${carol.username} pays ${alice.username} ₹200.00`);

  // Carol's view also counts her individual ₹50.
  await c.goto(`${tripUrl}/expense`);
  await expect(
    main(c).getByText("Your share + your individual (₹50.00)"),
  ).toBeVisible();
  await expect(main(c).getByText("₹250.00")).toBeVisible();
  await expect(
    main(c)
      .getByRole("region", { name: "By category" })
      .getByRole("row", { name: /Food/ }),
  ).toContainText("₹400.00₹450.00");
  // Alice's view doesn't include Carol's individual spend.
  await expect(
    main(a)
      .getByRole("region", { name: "By category" })
      .getByRole("row", { name: /Food/ }),
  ).toContainText("₹400.00₹400.00");

  // Category details: Carol sees every shared Food expense plus her own individual one.
  await main(c).getByRole("link", { name: "Details for Food" }).click();
  await expect(
    c.getByRole("heading", { level: 1, name: "Food" }),
  ).toBeVisible();
  await expect(
    main(c).getByText("₹450.00").filter({ visible: true }),
  ).toBeVisible();
  const rowFor = (page: Page, description: string) =>
    main(page)
      .getByRole("listitem")
      .filter({ hasText: description, visible: true });
  await expect(rowFor(c, "Dinner")).toContainText("Your share ₹100.00");
  await expect(rowFor(c, "Dinner")).toContainText(`Paid by ${alice.username}`);
  await expect(rowFor(c, "Taxi")).toContainText("Your share ₹100.00");
  await expect(rowFor(c, "Souvenir")).toContainText("Yours (individual)");

  // Alice's details for Food never show Carol's individual expense.
  await main(a).getByRole("link", { name: "Details for Food" }).click();
  await expect(
    a.getByRole("heading", { level: 1, name: "Food" }),
  ).toBeVisible();
  await expect(rowFor(a, "Dinner")).toContainText("Paid by You");
  await expect(rowFor(a, "Taxi")).toContainText("Your share ₹0.00");
  await expect(rowFor(a, "Souvenir")).toHaveCount(0);

  // Carol deletes her individual Souvenir from the details page.
  await main(c).getByRole("button", { name: "Delete Souvenir" }).click();
  await c
    .getByRole("alertdialog")
    .getByRole("button", { name: "Delete expense" })
    .click();
  await expect(rowFor(c, "Souvenir")).toHaveCount(0);
  await expect(
    main(c).getByText("₹450.00").filter({ visible: true }),
  ).toHaveCount(0);
  await a.goto(`${tripUrl}/expense`);

  // Alice records that Carol paid her ₹200: everyone is settled and Carol is told.
  await main(a).getByRole("link", { name: "Record a payment" }).click();
  await a.getByRole("radio", { name: carol.username }).check({ force: true });
  await a.getByRole("button", { name: "Next" }).click();
  await answerStep(a, "Amount (₹)", "200");
  await a.getByRole("button", { name: "Record payment" }).click();
  await expect(
    a.getByRole("heading", { level: 1, name: "Overall expense" }),
  ).toBeVisible();
  await expect(main(a).getByText("Everyone is settled up.")).toBeVisible();
  await c.goto("/notifications");
  await expect(
    visibleText(
      c,
      `${alice.username} recorded your payment of ₹200.00 in ${trip}`,
    ),
  ).toBeVisible();

  // Alice deletes Dinner: Bob and Carol are told, and the shared total drops to ₹100.
  await a.goto(`${tripUrl}/expense/mine`);
  await main(a).getByRole("button", { name: "Delete Dinner" }).click();
  await a
    .getByRole("alertdialog")
    .getByRole("button", { name: "Delete expense" })
    .click();
  await expect(
    main(a).getByText("You haven't added any expenses yet."),
  ).toBeVisible();
  await b.goto("/notifications");
  await expect(
    visibleText(
      b,
      `${alice.username} deleted Dinner in ${trip} (your share was ₹100.00)`,
    ),
  ).toBeVisible();
  await a.goto(`${tripUrl}/expense`);
  await expect(main(a).getByText("₹100.00").first()).toBeVisible();
});

test("the date step can't go past today, and Expense is reachable from the trip", async ({
  browser,
}, testInfo) => {
  const a = await newSignedInPage(browser, testInfo, newUser());
  const trip = `Solo ${Date.now()}`;
  await createTrip(a, trip, []);
  await openExpense(a);
  await addNamed(a, "Categories", "Category name", "Food");
  await addNamed(a, "Payment modes", "Payment mode name", "UPI");

  await goToSection(a, "My expenses");
  await main(a).getByRole("link", { name: "Add expense" }).click();
  await a.getByRole("radio", { name: "Food" }).check({ force: true });
  await a.getByRole("button", { name: "Next" }).click();
  await answerStep(a, "Description", "Lunch");
  await answerStep(a, "Amount (₹)", "120");
  await a.getByRole("radio", { name: "UPI" }).check({ force: true });
  await a.getByRole("button", { name: "Next" }).click();
  await a.getByRole("radio", { name: /^Individual/ }).check({ force: true });
  await a.getByRole("button", { name: "Next" }).click();

  const date = a.getByLabel("Date");
  const today = await date.inputValue();
  await expect(date).toHaveAttribute("max", today);
  const tomorrow = new Date(`${today}T00:00:00Z`);
  tomorrow.setUTCDate(tomorrow.getUTCDate() + 1);
  await date.fill(tomorrow.toISOString().slice(0, 10));
  await a.getByRole("button", { name: "Next" }).click();
  await expect(visibleText(a, "The date can't be in the future")).toBeVisible();
});
