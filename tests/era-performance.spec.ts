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

// DOM snapshots and screen captures add work to the browser being measured.
test.use({ trace: "off" });

test("all mounted sections update at 4x CPU within the era and long-task budgets", async ({
  page,
}, info) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.addInitScript(() => {
    const perf = {
      tasks: [] as number[],
      taskOffsets: [] as number[],
      shifts: [] as number[],
    };
    Object.assign(window, { sagaPerf: perf });
    new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) {
        perf.tasks.push(entry.duration);
        perf.taskOffsets.push(entry.startTime);
      }
    }).observe({ type: "longtask" });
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
  await page.context().tracing.start({ screenshots: false, snapshots: false });
  await page.evaluate(() => {
    const perf = Reflect.get(window, "sagaPerf");
    perf.tasks.length = 0;
    perf.taskOffsets.length = 0;
  });
  const timings = [];
  const stages = [];
  await page.locator("#era").focus();
  for (let n = 0; n < 12; n++) {
    const next = n % 2 ? "rebellion" : "new";
    await page.evaluate((era) => {
      const reading = new Promise<{
        latency: number;
        dispatch: number;
        commit: number;
      }>((resolve) => {
        document.querySelector("#era")!.addEventListener(
          "input",
          (event) => {
            const started = event.timeStamp;
            const entered = performance.now();
            const selector = '.era-section[data-era="' + era + '"]';
            const observer = new MutationObserver(() => {
              if (document.querySelectorAll(selector).length !== 6) return;
              observer.disconnect();
              const committed = performance.now();
              requestAnimationFrame(() =>
                resolve({
                  latency: performance.now() - started,
                  dispatch: entered - started,
                  commit: committed - entered,
                }),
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
      });
      Reflect.set(window, "sagaEraTiming", reading);
    }, next);
    await page.keyboard.press(n % 2 ? "ArrowLeft" : "ArrowRight");
    const measured = await page.evaluate(
      () =>
        Reflect.get(window, "sagaEraTiming") as Promise<{
          latency: number;
          dispatch: number;
          commit: number;
        }>,
    );
    stages.push(measured);
    timings.push(measured.latency);
  }
  const perf = await page.evaluate(async () => {
    await new Promise<void>((ready) =>
      requestAnimationFrame(() => setTimeout(ready, 0)),
    );
    return Reflect.get(window, "sagaPerf") as {
      tasks: number[];
      shifts: number[];
      taskOffsets: number[];
    };
  });
  await page.context().tracing.stop({
    path: results + "/" + info.project.name + "/era-interaction-trace.zip",
  });
  await expect(page.locator("#fleet-heading")).toBeInViewport();
  const p95 = [...timings].sort((a, b) => a - b)[
    Math.ceil(timings.length * 0.95) - 1
  ];
  const cls = perf.shifts.reduce((sum, item) => sum + item, 0);
  const output = results + "/" + info.project.name;
  await mkdir(output, { recursive: true });
  await writeFile(
    output + "/era-performance.json",
    JSON.stringify(
      { cpuSlowdown: 4, timings, stages, p95, cls, ...perf },
      null,
      2,
    ),
  );
  await page.locator(".wordmark").click();
  await expect.poll(() => page.evaluate(() => scrollY)).toBe(0);
  await page.addStyleTag({
    content:
      ".era-section[data-far] > .scene-body, .era-section > .scene-body {content-visibility: visible;}",
  });
  await page.screenshot({
    path: output + "/rebellion-full-page.jpg",
    fullPage: true,
  });
  expect(p95).toBeLessThanOrEqual(50);
  expect(perf.tasks).toEqual([]);
  expect(cls).toBeLessThanOrEqual(0.05);
});
