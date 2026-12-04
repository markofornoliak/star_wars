import { expect, test } from "@playwright/test";

test("Chronicle can switch galactic and release order and restore an event", async ({
  page,
}) => {
  await page.goto("./#/chronicle/battle-yavin");
  await page.keyboard.press("Escape");
  await expect(
    page.getByRole("heading", { name: "Battle of Yavin", exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: "All eras" }).click();
  const first = page.locator(".chronicle-tick").first();
  await expect(first).toHaveAttribute("data-year", "-232");
  await page
    .getByRole("button", { name: "Release dates", exact: true })
    .click();
  await expect(first).toHaveAttribute("data-release", "1977-05-25");
  await expect(page.locator(".chronicle-alternate")).toContainText("0 ABY");
  await page
    .locator(".chronicle-record")
    .filter({ hasText: "Palpatine’s return" })
    .click();
  await expect(page).toHaveURL(/#\/chronicle\/palpatine-returns$/);
  await expect(
    page.getByRole("heading", { name: "Palpatine’s return", exact: true }),
  ).toBeVisible();
});
