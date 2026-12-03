import { expect, test } from "@playwright/test";
test("navigation, factual records, filters, chronology, fleet and replay", async ({
  page,
}) => {
  const errors: string[] = [],
    external: string[] = [],
    webgl: string[] = [];
  await page.exposeFunction("recordWebGL", (kind: string) => webgl.push(kind));
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (
      this: HTMLCanvasElement,
      kind: string,
      ...args: unknown[]
    ) {
      if (/webgl/i.test(kind))
        void (
          window as unknown as { recordWebGL: (s: string) => Promise<void> }
        ).recordWebGL(kind);
      return Reflect.apply(original, this, [kind, ...args]);
    } as typeof original;
  });
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error" || m.type() === "warning") errors.push(m.text());
  });
  const origin = new URL(process.env.SITE_URL ?? "http://127.0.0.1:4173")
    .origin;
  page.on("request", (req) => {
    const u = new URL(req.url());
    if (u.protocol.startsWith("http") && u.origin !== origin)
      external.push(req.url());
  });
  await page.goto("./");
  await expect(page.locator("#intro-dialog")).toBeVisible();
  await page.locator("#intro-skip").click();
  await expect(page.locator("#intro-dialog")).toBeHidden();
  await expect(page.locator("#main-content")).toBeFocused();
  await expect(page.locator("#universe")).toHaveAttribute(
    "data-rendered",
    "true",
  );
  expect(
    await page
      .locator("#universe")
      .evaluate((el) => Boolean((el as HTMLCanvasElement).getContext("2d"))),
  ).toBe(true);
  await page.getByRole("link", { name: "Enter the galaxy" }).click();
  await expect(page).toHaveURL(/#galaxy$/);
  await expect(page.locator("#galaxy")).toBeFocused();
  await expect(page.locator("#universe")).toHaveAttribute("data-jumps", "1");
  await page.goBack();
  await expect(page).not.toHaveURL(/#galaxy$/);
  await page.locator("[data-map-system=hoth]").click();
  await expect(page.locator("#system-name")).toHaveText("Hoth");
  await page.locator("[data-planet=hoth]").click();
  await expect(page.locator("#planet-name")).toHaveText("Hoth");
  await expect(page.locator("#universe")).toHaveAttribute("data-jumps", "1");
  await page.locator("[data-faction=sith]").click();
  await expect(page.locator("#faction-name")).toHaveText("Sith Order");
  await page.locator("#tab-characters").click();
  await page.locator("[data-filter=jedi]").click();
  await expect(page.locator("[data-character]")).toHaveCount(3);
  await page.locator("[data-filter=all]").click();
  await expect(page.locator("[data-character]")).toHaveCount(12);
  await page.locator("#character-search").fill("Leia Organa");
  await page.locator("[data-character=leia]").click();
  await expect(page.locator("#character-name")).toHaveText("Leia Organa");
  await page.locator("#character-search").fill("zzzz");
  await expect(page.locator("#character-name")).toHaveText("No matches");
  await page.locator("#timeline-next").click();
  await expect(page.locator("#timeline-year")).toHaveText("1980");
  await page.locator("[data-ship=falcon]").click();
  await expect(page.locator("#ship-name")).toHaveText("Millennium Falcon");
  await page.locator("[data-hotspot=drive]").click();
  await expect(page.locator("#ship-annotation")).toContainText("hyperdrive");
  await page.locator("#crawl-replay").click();
  await expect(page.locator("#intro-dialog")).toBeVisible();
  await page.locator("#intro-skip").click();
  expect(
    await page
      .locator("html")
      .evaluate((el) => el.scrollWidth <= el.clientWidth + 1),
  ).toBe(true);
  expect(await page.locator("body").innerText()).not.toMatch(
    /ACCESS TERMINAL|INITIALIZING|TRANSMISSION|FLIGHT PATH|BEACON RECORD|FIG\.|NOT TO SCALE|SIMULATED VIEW|ENERGY TEST|PERSONNEL RECORD|ARCHIVE STATUS|Rendering quality|Galactic Navigator|\b(uncharted|journey|explore|experience|unveil|tapestry)\b/i,
  );
  expect(webgl).toEqual([]);
  expect(external).toEqual([]);
  expect(errors).toEqual([]);
});
test("reduced motion and skip", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("./");
  await expect(page.locator("#intro-dialog")).toHaveClass(/static-intro/);
  await page.locator("#intro-skip").click();
  await page.getByRole("link", { name: "Enter the galaxy" }).click();
  await expect(page).toHaveURL(/#galaxy$/);
  await expect(page.locator("#wipe")).not.toHaveClass(/moving/);
  await page.locator("[data-planet=hoth]").click();
  await expect(page.locator("#planet-name")).toHaveText("Hoth");
  await expect(page.locator("#universe")).not.toHaveAttribute(
    "data-jumps",
    /.+/,
  );
  await page.locator("#crawl-replay").click();
  await expect(page.locator("#intro-dialog")).toBeVisible();
  await page.locator("#intro-skip").click();
});
