import { expect, test } from "@playwright/test";

const frames = [
  "",
  "galaxy",
  "people",
  "factions",
  "worlds",
  "fleet",
  "chronicle",
];

test("capture the deployed scenes at the requested viewport", async ({
  page,
}, info) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  for (const route of frames) {
    await page.goto("./?intro=1#/" + route);
    await page.keyboard.press("Escape");
    await expect(page.locator("#opening")).toBeHidden();
    await expect(page.locator("main h1:visible")).toBeVisible();
    if (route)
      await expect(
        page.locator(".scene-body").locator("h2").first(),
      ).toBeVisible();
    if (route === "worlds")
      await expect(page.locator(".planet-stage")).toHaveAttribute(
        "data-rendered-world",
        "tatooine",
        { timeout: 15000 },
      );
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({
      path:
        "test-results/cinema-live/" +
        info.project.name +
        "/" +
        (route || "opening-shot") +
        ".jpg",
      type: "jpeg",
      quality: 87,
    });
  }
});
