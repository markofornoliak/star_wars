import { expect, test } from "@playwright/test";
import { hasDrawing } from "../src/archive/ships-art";
import craft from "../src/archive/data/fleet.json" with { type: "json" };

test("the fleet includes twelve hand-drawn schematics", () => {
  expect(craft.filter((record) => hasDrawing(record.id))).toHaveLength(12);
});

test("fleet dimensions use the same linear scale", async ({ page }) => {
  await page.goto("./#/fleet/falcon");
  await page.keyboard.press("Escape");
  await expect(
    page.getByRole("img", { name: "Line schematic of Millennium Falcon" }),
  ).toBeVisible();
  const row = page.locator('.length-row[data-length="34.75"]');
  await expect(row.locator(".length-mark")).toHaveAttribute(
    "style",
    "--length: 69.5%;",
  );
  await page.getByRole("button", { name: "4 km", exact: true }).click();
  await expect(
    page.locator('.length-row[data-length="1600"] .length-mark'),
  ).toHaveAttribute("style", "--length: 40%;");
  await page.locator("#ship-picker").selectOption("y-wing");
  await expect(
    page.getByRole("heading", { name: "BTL-A4 Y-wing" }),
  ).toBeVisible();
  await expect(page.locator(".ship-drawing")).toHaveCount(0);
});
