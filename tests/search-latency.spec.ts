import { mkdir, writeFile } from "node:fs/promises";
import { expect, test } from "@playwright/test";
import type { Browser, ViewportSize } from "@playwright/test";

const baseline = process.env.SEARCH_BASELINE_URL;

async function coldSearch(
  browser: Browser,
  url: string,
  viewport: ViewportSize,
) {
  const mobile = viewport.width === 390;
  const context = await browser.newContext({
    viewport,
    isMobile: mobile,
    hasTouch: mobile,
  });
  try {
    await context.addInitScript(() => {
      const timing = { start: 0, duration: 0 };
      Object.assign(window, { searchTiming: timing });
      for (const type of ["pointerover", "focusin", "click"]) {
        document.addEventListener(
          type,
          (event) => {
            if (!timing.start && (event.target as Element).id === "search-open")
              timing.start = performance.now();
          },
          { capture: true },
        );
      }
      new MutationObserver(() => {
        if (
          timing.start &&
          !timing.duration &&
          document.querySelector(".search-results a")
        ) {
          requestAnimationFrame(() =>
            requestAnimationFrame(() => {
              timing.duration = performance.now() - timing.start;
            }),
          );
        }
      }).observe(document, { childList: true, subtree: true });
    });
    const page = await context.newPage();
    const session = await context.newCDPSession(page);
    await session.send("Emulation.setCPUThrottlingRate", { rate: 4 });
    await session.send("Network.enable");
    await session.send("Network.setCacheDisabled", { cacheDisabled: true });
    await page.goto(new URL("./?intro=1", url).href);
    await page.keyboard.press("Escape");
    await expect(page.locator("#opening")).toBeHidden();
    const button = page.locator("#search-open");
    if (mobile) await button.tap();
    else await button.click();
    await page.locator("#saga-query").fill("Grogu");
    await expect(page.locator(".search-results a").first()).toContainText(
      "Grogu",
    );
    await page.waitForFunction(
      () => Reflect.get(window, "searchTiming").duration > 0,
    );
    return await page.evaluate<number>(
      () => Reflect.get(window, "searchTiming").duration,
    );
  } finally {
    await context.close();
  }
}

test("cold search renders its first result within 100ms of baseline at 4x CPU", async ({
  browser,
  baseURL,
  viewport,
}, info) => {
  test.skip(
    !baseline,
    "Comparison requires the pinned baseline preview server",
  );
  test.setTimeout(120_000);
  const samples = { baseline: [] as number[], candidate: [] as number[] };
  for (let i = 0; i < 5; i++) {
    for (const key of i % 2
      ? (["candidate", "baseline"] as const)
      : (["baseline", "candidate"] as const)) {
      samples[key].push(
        await coldSearch(
          browser,
          key === "baseline" ? baseline! : baseURL!,
          viewport!,
        ),
      );
    }
  }
  const median = (values: number[]) => [...values].sort((a, b) => a - b)[2];
  const deltaMs = median(samples.candidate) - median(samples.baseline);
  const evidence = {
    baselineCommit: "f6d76e9735659f5c5e2a5cab2cf40886c34e36a1",
    viewport,
    cpuThrottle: 4,
    samples,
    deltaMs,
    limitMs: 100,
  };
  await mkdir("evidence", { recursive: true });
  await writeFile(
    "evidence/search-" + info.project.name + ".json",
    JSON.stringify(evidence, null, 2),
  );
  expect(deltaMs).toBeLessThanOrEqual(100);
});
