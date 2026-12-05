import { mkdir, writeFile } from "node:fs/promises";
import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";

const baseline = process.env.ERA_BASELINE === "1";
const output = "evidence/" + (baseline ? "before" : "after");

async function touchSwipe(
  page: Page,
  x: number,
  y: number,
  dx: number,
  dy = 0,
) {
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
  const root = page.locator("#" + section);
  const scope = (await root.count()) ? root : page.locator("#docket");
  await expect(scope.locator(".scene-body h2").first()).toBeVisible();
}

// prettier-ignore
test("mobile rail swipe changes era; desktop header swipe and native range work", async ({ page }, info) => {
  await mkdir(output, { recursive: true });
  if (!baseline) await page.addInitScript(() => {
    const w = window as unknown as Window & { eraDurations: number[] };
    w.eraDurations = [];
    const animate = Element.prototype.animate;
    Element.prototype.animate = function (keyframes, options) {
      if (this.matches(".scene-title, .shot-copy"))
        w.eraDurations.push(typeof options === "number" ? options : Number(options?.duration));
      return animate.call(this, keyframes, options);
    };
  });
  await start(page, "people");
  await expect(page.locator(".scene-body h2").first()).toBeVisible();
  const era = page.locator("html");
  const rail = page.locator(".transport-rail");
  if (!baseline) await expect(page.locator(".era-touch-track")).toHaveCount(2);
  if (info.project.name !== "desktop") {
    const box = (await rail.boundingBox())!;
    await touchSwipe(page, box.x + box.width * .42, box.y + 12, -55);
  } else {
    const box = (await page.locator(".era-stops").boundingBox())!;
    await touchSwipe(page, box.x + box.width * .55, box.y + box.height / 2, -60);
  }
  if (!baseline) await expect(era).toHaveAttribute("data-era", "new");
  await page.screenshot({ path: output + "/" + info.project.name + "-rail-swipe.png" });
  const afterSwipe = await era.getAttribute("data-era");
  if (!baseline) {
    const durations = await page.evaluate(() => (window as unknown as Window & { eraDurations: number[] }).eraDurations);
    expect(durations).toContain(180);
    expect(durations.every((duration) => duration <= 250)).toBe(true);
  }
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
  if (info.project.name === "mobile" && !baseline) {
    const box = (await page.locator("#era").boundingBox())!;
    const position = (progress: number) => box.x + 5.5 + (box.width - 11) * progress;
    const y = box.y + box.height / 2;
    await touchSwipe(page, position(.25), y, 0);
    await expect(era).toHaveAttribute("data-era", "high");
    await touchSwipe(page, position(.25), y, (box.width - 11) * .25);
    await expect(era).toHaveAttribute("data-era", "empire");
  }
  await writeFile(output + "/" + info.project.name + "-rail.json", JSON.stringify({
    afterSwipe, afterArrow, afterDrag: await era.getAttribute("data-era"),
  }, null, 2));
});

// prettier-ignore
test("era and date persist across sections; missing date shows closest in-era record", async ({ page }, info) => {
  await mkdir(output, { recursive: true });
  await start(page, "chronicle");
  await page.locator('.chronicle-record[href="#/chronicle/battle-jakku"]').click();
  await expect(page.locator(".chronicle-record[aria-current]")).toHaveAttribute("href", "#/chronicle/battle-jakku");
  if (!baseline) await page.evaluate(() => {
    const w = window as unknown as Window & { eraLongTasks: number[] };
    w.eraLongTasks = [];
    const observer = new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) w.eraLongTasks.push(entry.duration);
    });
    observer.observe({ type: "longtask" });
  });
  await go(page, "people");
  await expect(page.locator("html")).toHaveAttribute("data-era", "rebellion");
  await page.screenshot({ path: output + "/" + info.project.name + "-people-from-chronicle.png" });
  const note = page.locator("#people .date-fallback, #docket > .scene-title .date-fallback");
  if (!baseline) {
    await expect(note).toHaveText("Closest record: Luke Skywalker");
    await expect(page.locator("#people .dossier-heading h2")).toHaveText("Luke Skywalker");
    await expect(page.locator('#people .dossier-era-list [aria-current="true"]')).toHaveText("Age of Rebellion");
    await note.screenshot({ path: output + "/" + info.project.name + "-fallback-note.png" });
  } else {
    await page.screenshot({ path: output + "/" + info.project.name + "-fallback-note-absent.png" });
  }
  for (const section of ["galaxy", "factions", "worlds", "fleet", "chronicle"]) {
    await go(page, section);
    await expect(page.locator("html")).toHaveAttribute("data-era", "rebellion");
  }
  const restored = await page.locator(".chronicle-record[aria-current]").getAttribute("href");
  if (!baseline) {
    expect(restored).toBe("#/chronicle/battle-jakku");
    const tasks = await page.evaluate(() => (window as unknown as Window & { eraLongTasks: number[] }).eraLongTasks);
    await writeFile(output + "/" + info.project.name + "-date-navigation-longtasks.json", JSON.stringify(tasks));
    expect(tasks).toEqual([]);
  }
  await writeFile(output + "/" + info.project.name + "-selection.json", JSON.stringify({
    restored, note: baseline ? "not present in baseline" : "Closest record: Luke Skywalker",
  }, null, 2));
});

// prettier-ignore
test("header axis lock, reduced motion and empty era selection", async ({ page }) => {
  test.skip(baseline);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await start(page, "chronicle");
  await expect(page.locator(".chronicle-list")).toBeVisible();
  await expect(page.locator(".era-touch-track")).toHaveCount(2);
  const title = (await page.locator("#chronicle .scene-title").boundingBox())!;
  await touchSwipe(page, title.x + 140, title.y + 20, -12, 65);
  await expect(page.locator("html")).toHaveAttribute("data-era", "rebellion");
  await page.locator("#chronicle .scene-title").scrollIntoViewIfNeeded();
  const next = (await page.locator("#chronicle .scene-title").boundingBox())!;
  await touchSwipe(page, next.x + 140, next.y + 20, -65);
  await expect(page.locator("html")).toHaveAttribute("data-era", "new");
  expect(await page.locator("#chronicle .scene-title").evaluate((node) => node.getAnimations().length)).toBe(0);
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
