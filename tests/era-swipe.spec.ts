import { mkdir, writeFile } from "node:fs/promises";
import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";

const baseline = process.env.ERA_BASELINE === "1";
const output = "evidence/" + (baseline ? "before" : "after");

async function touchSwipe(page: Page, x: number, y: number, dx: number, dy = 0) {
  const session = await page.context().newCDPSession(page);
  try {
    await session.send("Emulation.setTouchEmulationEnabled", {
      enabled: true,
      maxTouchPoints: 1,
    });
    await session.send("Input.dispatchTouchEvent", {
      type: "touchStart",
      touchPoints: [{ x, y }],
    });
    for (let i = 1; i <= 8; i++) {
      await session.send("Input.dispatchTouchEvent", {
        type: "touchMove",
        touchPoints: [{ x: x + (dx * i) / 8, y: y + (dy * i) / 8 }],
      });
    }
    await session.send("Input.dispatchTouchEvent", {
      type: "touchEnd",
      touchPoints: [],
    });
  } finally {
    if (page.viewportSize()?.width === 1440)
      await session.send("Emulation.setTouchEmulationEnabled", {
        enabled: false,
      });
    await session.detach();
  }
}

async function start(page: Page, path = "") {
  await page.goto("./?intro=1#/" + path);
  await page.keyboard.press("Escape");
  await expect(page.locator("#opening")).toBeHidden();
}

async function go(page: Page, section: string) {
  await page.locator(`.sections a[href="#/${section}"]`).click();
  await expect(page.locator(".scene-body h2").first()).toBeVisible();
}

// prettier-ignore
test("mobile rail swipe changes era; desktop header swipe and native range work", async ({ page }, info) => {
  test.skip(info.project.name === "tablet");
  await mkdir(output, { recursive: true });
  await start(page, "people");
  await expect(page.locator(".scene-body h2").first()).toBeVisible();
  const era = page.locator("html");
  const rail = page.locator(".transport-rail");
  if (!baseline) await expect(page.locator(".era-touch-track")).toHaveCount(2);
  if (info.project.name === "mobile") {
    const box = (await rail.boundingBox())!;
    await touchSwipe(page, box.x + box.width * .42, box.y + 12, -55);
  } else {
    const box = (await page.locator(".era-stops").boundingBox())!;
    await touchSwipe(page, box.x + box.width * .55, box.y + box.height / 2, -60);
  }
  if (!baseline) await expect(era).toHaveAttribute("data-era", "new");
  await page.screenshot({ path: output + "/" + info.project.name + "-rail-swipe.png" });
  const afterSwipe = await era.getAttribute("data-era");
  await page.locator("#era").focus();
  await page.keyboard.press("ArrowLeft");
  if (!baseline) await expect(era).toHaveAttribute("data-era", "rebellion");
  const afterArrow = await era.getAttribute("data-era");
  if (info.project.name === "desktop") {
    const box = (await page.locator("#era").boundingBox())!;
    await page.mouse.move(box.x + box.width * .625, box.y + box.height / 2);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width * .75, box.y + box.height / 2);
    await page.mouse.up();
    if (!baseline) await expect(era).toHaveAttribute("data-era", "new");
    if (!baseline) {
      const labels = (await page.locator(".era-stops").boundingBox())!;
      await page.mouse.move(labels.x + labels.width * .5, labels.y + labels.height / 2);
      await page.mouse.down();
      await page.mouse.move(labels.x + labels.width * .5 + 65, labels.y + labels.height / 2);
      await page.mouse.up();
      await expect(era).toHaveAttribute("data-era", "rebellion");
      await page.getByRole("button", { name: "The New Republic", exact: true }).click();
      await expect(era).toHaveAttribute("data-era", "new");
    }
  }
  await writeFile(output + "/" + info.project.name + "-rail.json", JSON.stringify({
    afterSwipe, afterArrow, afterDrag: await era.getAttribute("data-era"),
  }, null, 2));
});

// prettier-ignore
test("era and date persist across sections; missing date shows closest in-era record", async ({ page }, info) => {
  test.skip(info.project.name === "tablet");
  await mkdir(output, { recursive: true });
  await start(page, "chronicle");
  await page.locator('.chronicle-record[href="#/chronicle/battle-jakku"]').click();
  await expect(page.locator(".chronicle-record[aria-current]")).toHaveAttribute("href", "#/chronicle/battle-jakku");
  await go(page, "people");
  await expect(page.locator("html")).toHaveAttribute("data-era", "rebellion");
  await page.screenshot({ path: output + "/" + info.project.name + "-people-from-chronicle.png" });
  const note = page.locator(".date-fallback");
  if (!baseline) {
    await expect(note).toHaveText("Closest record: Luke Skywalker");
    await expect(page.locator(".dossier-heading h2")).toHaveText("Luke Skywalker");
    await expect(page.locator('.dossier-era-list [aria-current="true"]')).toHaveText("Age of Rebellion");
    await note.screenshot({ path: output + "/" + info.project.name + "-fallback-note.png" });
  } else {
    await page.screenshot({ path: output + "/" + info.project.name + "-fallback-note-absent.png" });
  }
  for (const section of ["galaxy", "factions", "worlds", "fleet", "chronicle"]) {
    await go(page, section);
    await expect(page.locator("html")).toHaveAttribute("data-era", "rebellion");
  }
  const restored = await page.locator(".chronicle-record[aria-current]").getAttribute("href");
  if (!baseline) expect(restored).toBe("#/chronicle/battle-jakku");
  await writeFile(output + "/" + info.project.name + "-selection.json", JSON.stringify({
    restored, note: baseline ? "not present in baseline" : "Closest record: Luke Skywalker",
  }, null, 2));
});

// prettier-ignore
test("header axis lock, reduced motion and empty era selection", async ({ page }, info) => {
  test.skip(baseline || info.project.name === "tablet");
  await page.emulateMedia({ reducedMotion: "reduce" });
  await start(page, "chronicle");
  await expect(page.locator(".chronicle-list")).toBeVisible();
  await expect(page.locator(".era-touch-track")).toHaveCount(2);
  const title = (await page.locator(".scene-title").boundingBox())!;
  await touchSwipe(page, title.x + 140, title.y + 20, -12, 65);
  await expect(page.locator("html")).toHaveAttribute("data-era", "rebellion");
  await page.locator(".scene-title").scrollIntoViewIfNeeded();
  const next = (await page.locator(".scene-title").boundingBox())!;
  await touchSwipe(page, next.x + 140, next.y + 20, -65);
  await expect(page.locator("html")).toHaveAttribute("data-era", "new");
  expect(await page.locator(".scene-title").evaluate((node) => node.getAnimations().length)).toBe(0);
  const slider = page.locator("#era");
  await slider.focus();
  await page.keyboard.press("Home");
  await expect(page.locator("html")).toHaveAttribute("data-era", "dawn");
  await expect(page.locator(".chronicle-empty")).toBeVisible();
  await page.keyboard.press("ArrowRight");
  await expect(page.locator("html")).toHaveAttribute("data-era", "old");
  await expect(page.locator(".chronicle-empty")).toBeVisible();
  await page.keyboard.press("ArrowRight");
  await expect(page.locator("html")).toHaveAttribute("data-era", "high");
  await expect(page.locator(".chronicle-record").first()).toBeVisible();
  await page.keyboard.press("End");
  await expect(page.locator("html")).toHaveAttribute("data-era", "order");
  await expect(page.locator(".chronicle-empty")).toBeVisible();
});
