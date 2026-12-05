import { writeFile } from "node:fs/promises";
import type { Browser } from "@playwright/test";

interface InteractionSample {
  name: string;
  latency: number;
}

interface MeasuredWindow extends Window {
  samples: InteractionSample[];
  timing: PerformanceEntry[];
  arm: (name: string, type: string, target: string, field: string) => void;
}

// prettier-ignore
export async function collectLiveTiming(browser: Browser, baseURL: string, output: string) {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  try {
    await context.addInitScript(() => {
      const current = window as unknown as MeasuredWindow;
      current.samples = [];
      current.timing = [];
      const observer = new PerformanceObserver((list) => current.timing.push(...list.getEntries()));
      const eventOptions = { type: "event", durationThreshold: 16 };
      observer.observe(eventOptions);
      observer.observe({ type: "longtask" });
      current.arm = (name, type, target, field) => {
        const read = () => field === ".record-list" ?
          document.querySelectorAll("#people .directory .record-list a:not([hidden])").length :
          field === ".scene-body h2" ?
            document.querySelector(document.querySelector(".sections a[aria-current]")?.getAttribute("href")?.replace("#/", "#") + " .scene-body h2")?.textContent :
            document.querySelector(field)?.textContent;
        const listener = (event: Event) => {
          if (!(event.target as Element).closest(target)) return;
          document.removeEventListener(type, listener, true);
          const started = event.timeStamp;
          const previous = read();
          const probe = () => {
            const elapsed = performance.now() - started;
            if (read() === previous && elapsed < 1000) requestAnimationFrame(probe);
            else current.samples.push({ name, latency: Math.round(elapsed) });
          };
          requestAnimationFrame(probe);
        };
        document.addEventListener(type, listener, true);
      };
    });
    const page = await context.newPage();
    const cdp = await context.newCDPSession(page);
    await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
    await page.goto(baseURL + "?intro=1&frame=performance#/");
    await page.keyboard.press("Escape");
    const nav = page.getByRole("navigation", { name: "Main navigation" });
    const visit = async (label: string) => {
      await nav.getByRole("link", { name: label, exact: true }).click();
      await page.locator("#" + label.toLowerCase() + " .scene-body h2").first().waitFor();
    };
    for (const section of ["Galaxy", "People", "Factions", "People"]) await visit(section);
    await context.tracing.start({ screenshots: false, snapshots: false });
    await page.evaluate(() => {
      const w = window as unknown as MeasuredWindow;
      w.samples.length = 0;
      w.timing.length = 0;
    });
    const arm = (name: string, type: string, target: string, field: string) =>
      page.evaluate(([n, t, s, f]) => (window as unknown as MeasuredWindow).arm(n, t, s, f), [name, type, target, field]);
    let count = 0;
    const sampled = () =>
      page.waitForFunction((n) => (window as unknown as MeasuredWindow).samples.length >= n, ++count);
    for (let cycle = 0; cycle < 12; cycle++) {
      for (const [section, name] of [
        ["Galaxy", "Navigation"], ["People", "Navigation"],
        ["Factions", "People and Factions"], ["People", "People and Factions"],
      ]) {
        await arm(name, "click", ".sections a", ".scene-body h2");
        await visit(section);
        await sampled();
      }
      for (const person of ["Leia Organa", "Luke Skywalker"]) {
        await arm("Entity select", "click", "#people .directory a", "#people .dossier-heading h2");
        await page.locator("#people .directory").getByRole("link", { name: person, exact: true }).click();
        await sampled();
      }
      for (const query of ["Luke", ""]) {
        await arm("Search", "input", "#record-filter-people", ".record-list");
        await page.locator("#record-filter-people").fill(query);
        await sampled();
      }
      await visit("Galaxy");
      const box = (await page.locator("#era").boundingBox())!;
      const middle = box.y + box.height / 2;
      await page.mouse.move(box.x + box.width * .625, middle);
      await page.mouse.down();
      for (const position of [.75, .625]) {
        await arm("Era drag", "input", "#era", "#era-name");
        await page.mouse.move(box.x + box.width * position, middle);
        await sampled();
      }
      await page.mouse.up();
      await visit("People");
    }
    const result = await page.evaluate(() => {
      const { samples, timing } = window as unknown as MeasuredWindow;
      const interaction = new Map<number, number>();
      for (const item of timing) {
        const entry = item as PerformanceEventTiming & { interactionId?: number };
        if (!entry.interactionId) continue;
        interaction.set(entry.interactionId, Math.max(entry.duration, interaction.get(entry.interactionId) ?? 0));
      }
      const summarize = (values: number[]) => {
        values.sort((a, b) => a - b);
        return {
          count: values.length,
          medianMs: values[Math.ceil(values.length / 2) - 1] ?? null,
          p95Ms: values[Math.ceil(values.length * .95) - 1] ?? null,
          maxMs: values.at(-1) ?? null,
        };
      };
      return {
        revision: document.querySelector('meta[name="site-revision"]')?.getAttribute("content"),
        browser: navigator.userAgent,
        cpuSlowdown: 4,
        destinations: Object.fromEntries([...new Set(samples.map((sample) => sample.name))].map((name) =>
          [name, summarize(samples.filter((sample) => sample.name === name).map((sample) => sample.latency))])),
        eventTiming: summarize([...interaction.values()]),
        longTasks: summarize(timing.filter((item) => item.entryType === "longtask").map((item) => item.duration)),
        samples,
        timing: timing.map((item) => item.toJSON()),
      };
    });
    const { samples, timing, ...summary } = result;
    console.log("PUBLIC_TIMING " + JSON.stringify(summary));
    await writeFile(output + "/public-timing.json", JSON.stringify({ ...summary, samples, timing }, null, 2));
    await context.tracing.stop({ path: output + "/public-timing-trace.zip" });
  } finally {
    await context.close();
  }
}
