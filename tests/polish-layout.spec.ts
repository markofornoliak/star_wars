import { mkdir, writeFile } from "node:fs/promises";
import { expect, test } from "@playwright/test";
import type { Locator, Page } from "@playwright/test";

const before = process.env.POLISH_STAGE === "before";

async function open(page: Page, hash: string) {
  await page.goto("./?intro=1#/" + hash);
  await page.keyboard.press("Escape");
  await expect(page.locator("#opening")).toBeHidden();
  await page.evaluate(() => document.fonts.ready);
}

async function textRects(locator: Locator) {
  return locator.evaluateAll((elements) =>
    elements.map((element) => {
      const range = document.createRange();
      range.selectNodeContents(element);
      return [...range.getClientRects()].map(
        (rect) => rect.toJSON() as DOMRect,
      );
    }),
  );
}

function overlaps(a: DOMRect, b: DOMRect) {
  return (
    a.left < b.right - 1 &&
    b.left < a.right - 1 &&
    a.top < b.bottom - 1 &&
    b.top < a.bottom - 1
  );
}

test("Fleet manufacturer label and value", async ({ page }, info) => {
  await open(page, "fleet/falcon");
  const spec = page.locator(".fleet-spec");
  await expect(spec).toBeVisible();
  const [label, value] = await textRects(
    spec.locator("dt:first-child, dd:nth-child(2)"),
  );
  const overlap = label.some((a) => value.some((b) => overlaps(a, b)));
  const dir = "evidence/" + info.project.name;
  await mkdir(dir, { recursive: true });
  await writeFile(
    dir + "/fleet.json",
    JSON.stringify({ overlap, label, value }, null, 2),
  );
  await spec.screenshot({ path: dir + "/fleet-manufacturer.png" });
  if (!before) expect(overlap).toBe(false);
});

test("Chronicle rows and panel alignment", async ({ page, viewport }, info) => {
  await open(page, "chronicle");
  await page.getByRole("button", { name: "All eras" }).click();
  const deck = page.locator(".chronicle-deck");
  await expect(deck).toBeVisible();
  const list = (await deck.locator(".chronicle-list").boundingBox())!;
  const sheet = (await deck.locator(".chronicle-dossier").boundingBox())!;
  const rows = deck.locator(".chronicle-record");
  const bounds = await rows.evaluateAll((nodes) =>
    nodes.map((node) => {
      const rect = node.getBoundingClientRect();
      const columns = [...node.children].map((column) => {
        const range = document.createRange();
        range.selectNodeContents(column);
        return [...range.getClientRects()].map(
          (part) => part.toJSON() as DOMRect,
        );
      });
      return { rect: rect.toJSON() as DOMRect, columns };
    }),
  );
  const collisions = bounds.filter(({ columns }) =>
    columns.some((parts, index) =>
      parts.some((a) =>
        columns
          .slice(index + 1)
          .some((next) => next.some((b) => overlaps(a, b))),
      ),
    ),
  ).length;
  const dir = "evidence/" + info.project.name;
  await mkdir(dir, { recursive: true });
  await writeFile(
    dir + "/chronicle.json",
    JSON.stringify({ list, sheet, collisions }, null, 2),
  );
  await page.screenshot({ path: dir + "/chronicle.png" });
  await page.getByRole("button", { name: "Release dates" }).click();
  await page.screenshot({ path: dir + "/chronicle-release.png" });
  if (!before) {
    expect(collisions).toBe(0);
    expect(bounds.every(({ rect }) => rect.height >= 44)).toBe(true);
    if (viewport!.width === 1440)
      expect(Math.abs(list.y - sheet.y)).toBeLessThanOrEqual(1);
  }
});

test("Galaxy systems remain legible and selectable", async ({ page }, info) => {
  await open(page, "galaxy");
  await expect(page.locator(".chart")).toBeVisible();
  if (!before && page.viewportSize()!.width <= 830) {
    await expect(page.locator(".chart-label").first()).toBeHidden();
    const rows = page.locator(".chart-system");
    expect(await rows.count()).toBeGreaterThan(1);
    const sizes = await rows.evaluateAll((items) =>
      items.map((item) => ({
        text: parseFloat(getComputedStyle(item).fontSize),
        height: item.getBoundingClientRect().height,
        width: item.getBoundingClientRect().width,
      })),
    );
    expect(
      sizes.every(
        ({ text, height, width }) => text >= 12 && height >= 44 && width >= 44,
      ),
    ).toBe(true);
    await rows.filter({ hasText: "Tatooine" }).click();
    await expect(page.locator(".map-sidebar h2")).toHaveText("Tatooine");
  }
  await page.screenshot({
    path: "evidence/" + info.project.name + "/galaxy.png",
  });
});

test("Faction dossier emblem", async ({ page }, info) => {
  await open(page, "factions/partisans");
  const title = page.locator("#factions .dossier-heading");
  await expect(title.getByRole("heading", { name: "Partisans" })).toBeVisible();
  if (!before) {
    await expect(title.locator(".faction-seal")).toHaveAttribute(
      "data-editorial-emblem",
      "partisans",
    );
    await expect(title.locator(".faction-seal")).toHaveAttribute(
      "viewBox",
      "0 0 120 120",
    );
  }
  await title.screenshot({
    path: "evidence/" + info.project.name + "/faction.png",
  });
});

test("Normal-motion crawl runs and Skip and Esc dismiss it", async ({
  page,
}, info) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("./?intro=1");
  const opening = page.locator("#opening");
  await expect(opening).toHaveAttribute("data-mode", "crawl");
  const story = opening.locator(".opening-story");
  await expect
    .poll(() =>
      story.evaluate((node) =>
        node
          .getAnimations()
          .some(
            (animation) =>
              animation.playState === "running" &&
              Number(animation.currentTime) > 0,
          ),
      ),
    )
    .toBe(true);
  await page.screenshot({
    path: "evidence/" + info.project.name + "/crawl.png",
  });
  await page.getByRole("button", { name: "Skip opening" }).click();
  await expect(opening).toBeHidden();
  await page.getByRole("button", { name: "Opening", exact: true }).click();
  await expect(opening).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(opening).toBeHidden();
});

test("capture the documentation screenshots", async ({ page }, info) => {
  test.skip(
    process.env.POLISH_CAPTURE !== "1",
    "Screenshots are regenerated in the polish workflow",
  );
  const directory = "evidence/docs/screens/" + info.project.name;
  await mkdir(directory, { recursive: true });
  const capture = async (name: string) => {
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({
      path: directory + "/" + name + ".jpg",
      type: "jpeg",
      quality: 81,
    });
  };
  await page.emulateMedia({ reducedMotion: "reduce" });
  for (const [name, route] of Object.entries({
    hero: "",
    galaxy: "galaxy/yavin",
    characters: "people/luke",
    factions: "factions/partisans",
    worlds: "worlds/tatooine",
    fleet: "fleet/falcon",
    timeline: "chronicle/battle-yavin",
  })) {
    await open(page, route);
    if (route)
      await expect(
        page.locator("#" + route.split("/")[0] + " .scene-body h2").first(),
      ).toBeVisible();
    if (name === "worlds")
      await expect(page.locator(".planet-stage")).toHaveAttribute(
        "data-rendered-world",
        "tatooine",
      );
    await capture(name);
  }
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("./?intro=1");
  const story = page.locator(".opening-story");
  await expect(page.locator("#opening")).toBeVisible();
  for (const [name, fraction] of Object.entries({
    "intro-line": 0.15,
    "intro-crawl": 0.42,
    "intro-crawl-late": 0.74,
    finale: 0.91,
  })) {
    await story.evaluate((node, at) => {
      const animation = node.getAnimations()[0];
      animation.pause();
      animation.currentTime =
        Number(animation.effect!.getTiming().duration) * at;
    }, fraction);
    await capture(name);
  }
});
