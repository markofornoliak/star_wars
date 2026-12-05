import { mkdir, writeFile } from "node:fs/promises";
import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";

const sections = [
  "galaxy",
  "people",
  "factions",
  "worlds",
  "fleet",
  "chronicle",
];
const results = "test-results/cinema-live";
const mast = ".mast";

async function open(page: Page, hash = "#/") {
  await page.goto("./?intro=1" + hash);
  await page.keyboard.press("Escape");
  await expect(page.locator("#opening")).toBeHidden();
  await expect(page.locator("#docket > .era-section")).toHaveCount(6);
}

async function go(page: Page, id: string) {
  await page.locator(mast + ' .sections a[href="#/' + id + '"]').click();
  await expect(page.locator("#" + id)).toHaveAttribute("data-mounted", "true");
  await expect(page.locator("#" + id + "-heading")).toBeInViewport();
  await expect(page.locator(mast + " a[aria-current]")).toHaveAttribute(
    "href",
    "#/" + id,
  );
}

async function at(page: Page, id: string, offset = 0) {
  const delta = await page.locator("#" + id).evaluate((node, plus) => {
    (document.activeElement as HTMLElement)?.blur();
    return node.getBoundingClientRect().top + plus;
  }, offset);
  await page.mouse.move(
    page.viewportSize()!.width - 5,
    page.viewportSize()!.height / 2,
  );
  await page.mouse.wheel(0, delta);
}

test("six ordered landmarks, anchored navigation, scrollspy and mobile mast", async ({
  page,
  viewport,
}, info) => {
  await open(page);
  await expect(page.locator("#docket > section")).toHaveCount(6);
  expect(
    await page
      .locator("#docket > section")
      .evaluateAll((nodes) => nodes.map((node) => node.id)),
  ).toEqual(sections);
  for (const id of sections)
    await expect(page.locator("#" + id)).toHaveAttribute(
      "aria-labelledby",
      id + "-heading",
    );

  const header = page.locator(mast);
  const mobile = viewport!.width <= 768;
  const historyLength = await page.evaluate(() => history.length);
  await go(page, "people");
  await expect(page.locator("#people-heading")).toBeFocused();
  await expect(header).toBeInViewport({ ratio: 0.9 });
  await expect(header).not.toHaveAttribute("data-hidden");
  if (mobile)
    expect((await header.boundingBox())!.height).toBeLessThanOrEqual(125);
  await at(page, "fleet", 45);
  await expect(page.locator(mast + " a[aria-current]")).toHaveAttribute(
    "href",
    "#/fleet",
  );
  await expect(page).toHaveURL(/#\/fleet$/);
  expect(await page.evaluate(() => history.length)).toBe(historyLength);
  await mkdir(results + "/" + info.project.name, { recursive: true });

  if (mobile) {
    await expect(header).toHaveAttribute("data-hidden", "");
    await expect(header).not.toBeInViewport();
    await page.screenshot({
      path: results + "/" + info.project.name + "/mast-hidden.jpg",
    });
    await page.evaluate(() => window.scrollBy(0, -55));
    await expect(header).not.toHaveAttribute("data-hidden");
    await expect(header).toBeInViewport({ ratio: 0.9 });
    await page.screenshot({
      path: results + "/" + info.project.name + "/mast-shown.jpg",
    });
  } else {
    await expect(header).toBeInViewport({ ratio: 0.9 });
  }
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(viewport!.width);
});

test("mobile-era swipe keeps the mast hidden and changing era keeps Fleet anchored", async ({
  page,
  viewport,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await open(page, "#/fleet");
  const fleet = page.locator("#fleet");
  await expect(fleet).toHaveAttribute("data-mounted", "true");
  await expect(page.locator("#fleet-heading")).toBeInViewport();
  await expect(page.locator(".era-touch-track")).toHaveCount(2);
  if (viewport!.width <= 768) {
    await at(page, "fleet", -28);
    await expect(page.locator(mast)).toHaveAttribute("data-hidden", "");
    await expect(page.locator(mast)).not.toBeInViewport();
  }
  const header = page.locator("#fleet .scene-title");
  const box = (await header.boundingBox())!;
  const x = box.x + box.width / 2;
  const y = Math.max(12, box.y + box.height / 2);
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x - 70, y, { steps: 8 });
  await page.mouse.up();
  await expect(page.locator("html")).toHaveAttribute("data-era", "new");
  await expect(fleet).toHaveAttribute("data-era", "new");
  await expect(page.locator("#fleet-heading")).toBeInViewport();
  await expect(page).toHaveURL(/#\/fleet$/);
  if (viewport!.width <= 768)
    await expect(page.locator(mast)).toHaveAttribute("data-hidden", "");
  await page.locator("#era").focus();
  await page.keyboard.press("Home");
  await expect(fleet).toHaveAttribute("data-era", "dawn");
  await expect(
    fleet.getByText("No fleet records for this era"),
  ).toBeInViewport();
  expect(
    await page.evaluate(() => document.documentElement.scrollHeight),
  ).toBeGreaterThan(viewport!.height);
});

test("record deep links, list expansion and full filtering", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await open(page, "#/people/luke");
  const people = page.locator("#people");
  await expect(
    people.getByRole("heading", { name: "Luke Skywalker" }),
  ).toBeInViewport();
  await expect(people.locator(".record-row[aria-current]")).toHaveAttribute(
    "href",
    "#/people/luke",
  );
  await expect(people.locator(".record-row:visible")).toHaveCount(10);
  const toggle = people.getByRole("button", { name: /Show all/ });
  await expect(toggle).toHaveAttribute("aria-controls", "people-records");
  await toggle.click();
  const collapse = people.getByRole("button", { name: "Show fewer" });
  await expect(collapse).toHaveAttribute("aria-expanded", "true");
  expect(await people.locator(".record-row:visible").count()).toBeGreaterThan(
    10,
  );
  await collapse.click();
  await expect(people.locator(".record-row:visible")).toHaveCount(10);
  const input = people.getByRole("searchbox", { name: "Filter People" });
  await input.fill("Rex");
  await expect(
    people.locator('.record-row[href="#/people/rex"]'),
  ).toBeVisible();
  await open(page, "#/people/rex");
  await expect(
    people.getByRole("heading", { name: "Captain Rex", exact: true }),
  ).toBeInViewport();
  await expect(collapse).toHaveAttribute("aria-expanded", "true");
  await expect(people.locator(".record-row[aria-current]")).toHaveAttribute(
    "href",
    "#/people/rex",
  );
  await go(page, "factions");
  await page
    .locator("#factions")
    .getByRole("button", { name: /Show all/ })
    .click();
  await expect(
    page.locator("#factions").getByRole("button", { name: "Show fewer" }),
  ).toHaveAttribute("aria-expanded", "true");
});

test("legacy URLs and Back preserve document history across section visits", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("./?intro=1&visit=previous");
  await page.keyboard.press("Escape");
  await open(page, "#hangar");
  await expect(page.locator("#fleet-heading")).toBeInViewport();
  await go(page, "people");
  await go(page, "galaxy");
  await page.goBack();
  await expect(page).toHaveURL(/visit=previous/);
});

test("Chronicle mobile wrapping and desktop panels remain in their grids", async ({
  page,
  viewport,
}, info) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await open(page, "#/chronicle");
  await page.getByRole("button", { name: "All eras" }).click();
  for (const axis of ["Galactic dates", "Release dates"]) {
    await page.getByRole("button", { name: axis }).click();
    const rows = page.locator(".chronicle-record");
    expect(
      await rows.evaluateAll((items) =>
        items.map((item) => {
          const row = item.getBoundingClientRect();
          return (
            row.height >= 44 &&
            [...item.children].every((child) => {
              const range = document.createRange();
              range.selectNodeContents(child);
              return [...range.getClientRects()].every(
                (part) =>
                  part.left >= row.left - 1 && part.right <= row.right + 1,
              );
            })
          );
        }),
      ),
    ).not.toContain(false);
  }
  if (viewport!.width === 1440) {
    const list = (await page.locator(".chronicle-list").boundingBox())!;
    const dossier = (await page.locator(".chronicle-dossier").boundingBox())!;
    expect(Math.abs(list.y - dossier.y)).toBeLessThanOrEqual(1);
    expect(list.width / dossier.width).toBeLessThan(1.5);
  }
  await page.screenshot({
    path: results + "/" + info.project.name + "/chronicle-layout.jpg",
  });
});

test("all mounted sections update at 4x CPU within the era and long-task budgets", async ({
  page,
}, info) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.addInitScript(() => {
    const perf = { tasks: [] as number[], shifts: [] as number[] };
    Object.assign(window, { sagaPerf: perf });
    new PerformanceObserver((list) =>
      perf.tasks.push(...list.getEntries().map((entry) => entry.duration)),
    ).observe({ type: "longtask" });
    new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) {
        const shift = entry as PerformanceEntry & {
          value: number;
          hadRecentInput: boolean;
        };
        if (!shift.hadRecentInput) perf.shifts.push(shift.value);
      }
    }).observe({ type: "layout-shift" });
  });
  const session = await page.context().newCDPSession(page);
  await session.send("Emulation.setCPUThrottlingRate", { rate: 4 });
  await open(page);
  for (const id of sections) await go(page, id);
  await expect(page.locator("[data-mounted]")).toHaveCount(6);
  await go(page, "fleet");
  await page.evaluate(() => {
    const perf = Reflect.get(window, "sagaPerf");
    perf.tasks.length = 0;
  });
  const timings = [];
  for (let n = 0; n < 12; n++) {
    const next = n % 2 ? "rebellion" : "new";
    const timing = page.evaluate(
      (era) =>
        new Promise<number>((resolve) => {
          const slider = document.querySelector("#era")!;
          slider.addEventListener(
            "input",
            (event) => {
              const started = event.timeStamp;
              const observer = new MutationObserver(() => {
                if (
                  document.querySelectorAll(
                    '.era-section[data-era="' + era + '"]',
                  ).length !== 6
                )
                  return;
                observer.disconnect();
                requestAnimationFrame(() =>
                  resolve(performance.now() - started),
                );
              });
              observer.observe(document.querySelector("#docket")!, {
                attributes: true,
                subtree: true,
                attributeFilter: ["data-era"],
              });
            },
            { once: true, capture: true },
          );
        }),
      next,
    );
    await page.locator("#era").press(n % 2 ? "ArrowLeft" : "ArrowRight");
    timings.push(await timing);
  }
  await expect(page.locator("#fleet-heading")).toBeInViewport();
  const perf = await page.evaluate(
    () =>
      Reflect.get(window, "sagaPerf") as { tasks: number[]; shifts: number[] },
  );
  const p95 = [...timings].sort((a, b) => a - b)[
    Math.ceil(timings.length * 0.95) - 1
  ];
  const cls = perf.shifts.reduce((sum, item) => sum + item, 0);
  const output = results + "/" + info.project.name;
  await mkdir(output, { recursive: true });
  await writeFile(
    output + "/era-performance.json",
    JSON.stringify({ cpuSlowdown: 4, timings, p95, cls, ...perf }, null, 2),
  );
  await page.locator(".wordmark").click();
  await expect.poll(() => page.evaluate(() => scrollY)).toBe(0);
  await page.addStyleTag({
    content: ".era-section > .scene-body {content-visibility: visible;}",
  });
  await page.screenshot({
    path: output + "/rebellion-full-page.jpg",
    fullPage: true,
  });
  expect(p95).toBeLessThanOrEqual(50);
  expect(perf.tasks).toEqual([]);
  expect(cls).toBeLessThanOrEqual(0.05);
});
