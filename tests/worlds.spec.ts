import { expect, test } from "@playwright/test";

test("the orbit rail preserves a renderer across hand-tuned and generated worlds", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("./#/worlds/hoth");
  await page.keyboard.press("Escape");
  const stage = page.locator(".planet-stage");
  await expect(
    page.getByRole("heading", { name: "Hoth", exact: true }),
  ).toBeVisible();
  await expect(stage).toHaveAttribute("data-rendered-world", "hoth", {
    timeout: 15000,
  });
  const original = await stage.elementHandle();
  await page.locator("#orbit-picker").selectOption("bespin");
  await expect(
    page.getByRole("heading", { name: "Bespin", exact: true }),
  ).toBeVisible();
  await expect(stage).toHaveAttribute("data-rendered-world", "bespin", {
    timeout: 15000,
  });
  expect(await original!.evaluate((node) => node.isConnected)).toBe(true);
  await page.getByRole("link", { name: "Locate on the galaxy map" }).click();
  await expect(page).toHaveURL(/#\/galaxy\/bespin$/);
  await expect(stage).toHaveAttribute("data-renderer", "idle");
});
