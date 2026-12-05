import { expect, test } from "@playwright/test";
import axe from "axe-core";

test("the scene and keyboard search have no automated accessibility violations", async ({
  page,
}, info) => {
  const paths =
    info.project.name === "desktop"
      ? ["", "galaxy", "people", "factions", "worlds", "fleet", "chronicle"]
      : ["", "people"];
  for (const path of paths) {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("./#/" + path);
    await page.keyboard.press("Escape");
    await expect(
      page.locator(path ? "#" + path + "-heading" : "#main-title"),
    ).toBeVisible();
    if (path)
      await expect(
        page.locator("#" + path + " .scene-body h2").first(),
      ).toBeVisible();
    await page.addScriptTag({ content: axe.source });
    const result = await page.evaluate(async () => {
      const engine = (globalThis as typeof globalThis & { axe: typeof axe })
        .axe;
      const { violations } = await engine.run();
      return violations.map((item) => ({
        rule: item.id,
        nodes: item.nodes.map((node) => node.target),
      }));
    });
    expect(result, path || "home").toEqual([]);
  }
  await page.keyboard.press("/");
  await expect(
    page.getByRole("dialog", { name: "Search the saga" }),
  ).toBeVisible();
  await expect(page.locator("#saga-query")).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(
    page.getByRole("button", { name: "Search", exact: true }),
  ).toBeFocused();
});
