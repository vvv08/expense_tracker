import { expect, test } from "@playwright/test";

import {
  answerStep,
  createTrip,
  goToSection,
  newSignedInPage,
  newUser,
} from "./helpers";

test("long lists page 10 at a time, with rows per page, and start over on return", async ({
  browser,
}, testInfo) => {
  test.setTimeout(180_000);
  const page = await newSignedInPage(browser, testInfo, newUser());
  await createTrip(page, `Paging ${Date.now()}`, []);
  await goToSection(page, "Expense", "Overall expense");
  await goToSection(page, "Categories");

  // 12 categories, named so they sort as Cat 01 … Cat 12.
  for (let i = 1; i <= 12; i++) {
    await page
      .getByRole("main")
      .getByRole("link", { name: "Add category" })
      .click();
    await answerStep(
      page,
      "Category name",
      `Cat ${String(i).padStart(2, "0")}`,
    );
    await page.getByRole("button", { name: "Add category" }).click();
    await expect(
      page.getByRole("heading", { level: 1, name: "Categories" }),
    ).toBeVisible();
  }

  const main = page.getByRole("main");
  const pager = main.getByRole("navigation", { name: "Categories pages" });
  await expect(main.getByRole("listitem")).toHaveCount(10);
  await expect(pager.getByText("1–10 of 12")).toBeVisible();
  await pager.getByRole("button", { name: "Next" }).click();
  await expect(main.getByRole("listitem")).toHaveCount(2);
  await expect(main.getByText("Cat 12")).toBeVisible();
  await pager.getByLabel("Rows per page").selectOption("20");
  await expect(main.getByRole("listitem")).toHaveCount(12);
  await expect(pager.getByText("1–12 of 12")).toBeVisible();

  // Leaving and coming back starts at page 1 with 10 rows.
  await goToSection(page, "Payment modes");
  await page
    .getByRole("main")
    .getByRole("link", { name: "Add payment mode" })
    .click();
  await answerStep(page, "Payment mode name", "UPI");
  await page.getByRole("button", { name: "Add payment mode" }).click();
  await goToSection(page, "Categories");
  await expect(page.getByRole("main").getByRole("listitem")).toHaveCount(10);
  await expect(page.getByRole("main").getByText("1–10 of 12")).toBeVisible();

  // The add-expense wizard's category step pages too; a choice on page 2 is kept.
  await goToSection(page, "My expenses");
  await page
    .getByRole("main")
    .getByRole("link", { name: "Add expense" })
    .click();
  const choices = page.getByRole("navigation", { name: "Category pages" });
  await expect(choices.getByText("1–10 of 12")).toBeVisible();
  await expect(page.getByRole("radio", { name: "Cat 12" })).toHaveCount(0);
  await choices.getByRole("button", { name: "Next" }).click();
  await page.getByRole("radio", { name: "Cat 12" }).check({ force: true });
  await page.getByRole("button", { name: "Next", exact: true }).last().click();
  await answerStep(page, "Description", "Lunch");
  await answerStep(page, "Amount (₹)", "80");
  await page.getByRole("radio", { name: "UPI" }).check({ force: true });
  await page.getByRole("button", { name: "Next" }).click();
  await page.getByRole("radio", { name: /^Individual/ }).check({ force: true });
  await page.getByRole("button", { name: "Next" }).click();
  await page.getByRole("button", { name: "Next" }).click();
  await expect(
    page.getByRole("heading", { name: "Review your answers" }),
  ).toBeVisible();
  await expect(page.getByRole("main").getByText("Cat 12")).toBeVisible();
});
