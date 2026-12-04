import { expect, test } from "@playwright/test";
import { createRequire } from "node:module";
import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
const require = createRequire(import.meta.url);
test("cinematic frames: contrast, text geometry, screenshots", async ({
  page,
}, info) => {
  test.setTimeout(120000);
  const output = join(
    "test-results",
    process.env.SITE_URL ? "cinema-live" : "cinema-preview",
    info.project.name,
  );
  await mkdir(output, { recursive: true });
  const errors: string[] = [],
    external: string[] = [];
  const origin = new URL(process.env.SITE_URL ?? "http://127.0.0.1:4173")
    .origin;
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error" || m.type() === "warning") errors.push(m.text());
  });
  page.on("request", (req) => {
    const u = new URL(req.url());
    if (u.protocol.startsWith("http") && u.origin !== origin)
      external.push(req.url());
  });
  page.on("requestfailed", (request) =>
    errors.push(request.url() + ": " + request.failure()?.errorText),
  );
  page.on("response", (response) => {
    if (response.status() >= 400)
      errors.push(response.status() + ": " + response.url());
  });
  await page.goto(
    process.env.SITE_URL && process.env.GITHUB_SHA
      ? "./?revision=" + process.env.GITHUB_SHA
      : "./",
  );
  const revision = await page
    .locator('meta[name="site-revision"]')
    .getAttribute("content");
  if (process.env.SITE_URL && process.env.GITHUB_SHA)
    expect(revision).toBe(process.env.GITHUB_SHA);
  await page.evaluate(() => document.fonts.ready.then(() => undefined));
  await expect(page.locator("#intro-dialog")).toBeVisible();
  for (const [name, time] of [
    ["intro-line", 1500],
    ["intro-crawl", 17000],
    ["intro-crawl-late", 22000],
  ] as const) {
    await page.locator("#intro-dialog").evaluate((el, ms) => {
      for (const a of el.getAnimations({ subtree: true })) {
        a.pause();
        a.currentTime = ms;
      }
    }, time);
    await page.screenshot({ path: join(output, name + ".jpg"), quality: 94 });
  }
  await page.locator("#intro-skip").click();
  await page.addScriptTag({ path: require.resolve("axe-core/axe.min.js") });
  await expect(page.locator("#universe")).toHaveAttribute(
    "data-rendered",
    "true",
  );
  const skyContrast = await page.locator("#universe").evaluate((element) => {
    const canvas = element as HTMLCanvasElement;
    const rgba = canvas
      .getContext("2d")!
      .getImageData(0, 0, canvas.width, canvas.height).data;
    const brightest = [0, 0, 0];
    for (let pixel = 0; pixel < rgba.length; pixel += 4) {
      for (let channel = 0; channel < 3; channel += 1) {
        brightest[channel] = Math.max(
          brightest[channel],
          rgba[pixel + channel],
        );
      }
    }

    // The grain layer can add at most 9 levels per channel.
    const background = brightest.map((channel) => Math.min(255, channel + 9));
    const text = getComputedStyle(document.body)
      .color.match(/[\d.]+/g)!
      .map(Number);
    const luminance = (channels: number[]) =>
      channels.slice(0, 3).reduce((total, channel, index) => {
        const srgb = channel / 255;
        const linear =
          srgb <= 0.04045 ? srgb / 12.92 : ((srgb + 0.055) / 1.055) ** 2.4;
        return total + linear * [0.2126, 0.7152, 0.0722][index];
      }, 0);
    return (luminance(text) + 0.05) / (luminance(background) + 0.05);
  });
  expect(skyContrast).toBeGreaterThanOrEqual(7);
  const ids = [
    "hero",
    "galaxy",
    "worlds",
    "factions",
    "characters",
    "archive",
    "hangar",
    "finale",
  ];
  const findings: Record<string, string[]> = {};
  for (const id of ids) {
    if (id === "characters") await page.locator("#tab-characters").click();
    const section = page.locator("#" + id);
    await page
      .locator(id === "characters" ? "#factions" : "#" + id)
      .evaluate((el) =>
        el.scrollIntoView({ block: "start", behavior: "instant" }),
      );
    await page.mouse.move(1, 1);
    const filenames: Record<string, string> = {
      archive: "timeline",
      hangar: "fleet",
    };
    await page.screenshot({
      path: join(output, (filenames[id] ?? id) + ".jpg"),
      quality: 94,
    });
    const result = await section.evaluate((el) => {
      const errors: string[] = [];
      const samples: { el: Element; rect: DOMRect; text: string }[] = [];
      const rgb = (s: string) => s.match(/[\d.]+/g)?.map(Number) ?? [];
      const lum = (a: number[]) =>
        a
          .slice(0, 3)
          .map((v) => {
            const x = v / 255;
            return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4;
          })
          .reduce((a, v, i) => a + v * [0.2126, 0.7152, 0.0722][i], 0);
      const headerBottom = document
        .querySelector(".topbar")!
        .getBoundingClientRect().bottom;
      const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
      for (let n = walker.nextNode(); n; n = walker.nextNode()) {
        const p = n.parentElement,
          t = n.textContent?.trim();
        if (
          !p ||
          !t ||
          p.closest(
            "[hidden],[aria-hidden=true],.sr-only,option,details:not([open]) > :not(summary)",
          )
        )
          continue;
        const style = getComputedStyle(p);
        if (style.visibility !== "visible" || style.display === "none")
          continue;
        const range = document.createRange();
        range.selectNodeContents(n);
        const rects = [...range.getClientRects()].filter(
          (r) => r.width > 1 && r.height > 1,
        );
        if (!rects.length) continue;
        const bg = [16, 16, 16];
        const fg = rgb(style.color);
        const l1 = lum(fg),
          l2 = lum(bg);
        const ratio = (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
        if (!p.closest("button:disabled") && ratio < 7)
          errors.push("Contrast " + ratio.toFixed(2) + ": " + t);
        for (const rect of rects) {
          if (rect.left < -1 || rect.right > innerWidth + 1)
            errors.push("Overflow: " + t);
          if (
            rect.top < headerBottom - 2 ||
            (el.id !== "worlds" && rect.bottom > innerHeight + 2) ||
            (el.id === "worlds" &&
              rect.bottom > el.getBoundingClientRect().bottom + 2)
          )
            errors.push("Outside the frame: " + t);
          samples.push({ el: p, rect, text: t });
        }
      }
      for (let i = 0; i < samples.length; i++)
        for (let j = i + 1; j < samples.length; j++) {
          const a = samples[i],
            b = samples[j];
          if (a.el === b.el || a.el.contains(b.el) || b.el.contains(a.el))
            continue;
          const w =
              Math.min(a.rect.right, b.rect.right) -
              Math.max(a.rect.left, b.rect.left),
            h =
              Math.min(a.rect.bottom, b.rect.bottom) -
              Math.max(a.rect.top, b.rect.top);
          if (w > 2 && h > 3)
            errors.push("Overlap: " + a.text + " / " + b.text);
        }
      if (
        document.documentElement.scrollWidth >
        document.documentElement.clientWidth + 1
      )
        errors.push("Document overflow");
      return errors;
    });
    const axe = await page.evaluate(async (scope) => {
      const a = (window as unknown as { axe: typeof import("axe-core") }).axe;
      const r = await a.run(scope, {
        runOnly: { type: "rule", values: ["color-contrast"] },
      });
      return r.violations.map((v) => v.nodes.map((n) => n.target).join(","));
    }, "#" + id);
    findings[id] = [...result, ...axe];
  }
  await writeFile(
    join(output, "findings.json"),
    JSON.stringify(
      {
        revision,
        skyContrast,
        viewport: page.viewportSize(),
        url: page.url(),
        findings,
        errors,
        external,
      },
      null,
      2,
    ),
  );
  expect(findings).toEqual(Object.fromEntries(ids.map((id) => [id, []])));
  expect(errors).toEqual([]);
  expect(external).toEqual([]);
});
