import { expect, test } from "@playwright/test";
import { chooseIntro, intros } from "../src/archive/intros";

test("opening selection is fair and keeps the last two out", () => {
  expect(chooseIntro([], null)).toBe(0);
  expect(chooseIntro([1, 0], "11")).toBe(10);
  let seed = 552;
  const random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  const counts = Array<number>(intros.length).fill(0);
  let history: number[] = [];
  for (let visit = 0; visit < 500; visit++) {
    const next = chooseIntro(history, null, random);
    expect(history).not.toContain(next);
    counts[next]++;
    history = [next, ...history].slice(0, 2);
  }
  expect(counts.every((count) => count > 28 && count < 65)).toBe(true);
  for (const intro of intros) {
    expect(intro.duration).toBeLessThan(20001);
    expect(intro.text.split(/\s+/).length).toBeGreaterThanOrEqual(70);
  }
});

test("first visit, keyboard skip, forced visit and routes", async ({
  page,
}) => {
  await page.goto("./");
  await expect(page.locator("#opening")).toHaveAttribute("data-intro", "1");
  await expect(
    page.getByRole("link", { name: "Fleet", exact: true }),
  ).toBeEnabled();
  await page.keyboard.press("Escape");
  await expect(page.locator("#opening")).toBeHidden({ timeout: 100 });
  await page.getByRole("link", { name: "People", exact: true }).first().click();
  await expect(page).toHaveURL(/#\/people$/);
  await page.getByRole("link", { name: "Luke Skywalker" }).click();
  await expect(page).toHaveURL(/#\/people\/luke$/);
  await expect(
    page.getByRole("heading", { name: "Luke Skywalker" }),
  ).toBeVisible();
  await page.reload();
  await expect(page.locator("#opening")).not.toHaveAttribute("data-intro", "1");
  await page.goto("./?intro=10#/people/luke");
  await expect(page.locator("#opening")).toHaveAttribute("data-intro", "10");
  await page.getByRole("button", { name: "Skip opening" }).click();
  await expect(page.locator("#opening")).toBeHidden();
  await expect(
    page.getByRole("heading", { name: "Luke Skywalker" }),
  ).toBeVisible();
});

test("local resources, reduced motion and responsive width", async ({
  page,
  baseURL,
}) => {
  const errors: string[] = [];
  const external: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (item) => {
    if (item.type() === "error") errors.push(item.text());
  });
  page.on("request", (item) => {
    if (!item.url().startsWith(new URL(baseURL!).origin))
      external.push(item.url());
  });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("./?intro=9");
  await expect(page.locator("#opening")).toHaveAttribute("data-mode", "still");
  await page.keyboard.press("Space");
  await expect(page.locator("#opening")).toBeHidden();
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(page.viewportSize()!.width);
  expect(external).toEqual([]);
  expect(errors).toEqual([]);
});

test("the era rail changes the star chart and keeps a deep link", async ({
  page,
}) => {
  await page.goto("./#/galaxy/yavin");
  await page.keyboard.press("Escape");
  await expect(page.getByRole("heading", { name: "Yavin 4" })).toBeVisible();
  await expect(page.locator(".chart-point[aria-current]")).toHaveAttribute(
    "aria-label",
    "Yavin 4",
  );
  await page.locator("#era").focus();
  await page.keyboard.press("ArrowRight");
  await expect(page.locator("html")).toHaveAttribute("data-era", "new");
  await expect(page.locator('.chart-point[aria-label="Yavin 4"]')).toHaveCount(
    0,
  );
  await expect(page.locator('.chart-point[aria-label="At Attin"]')).toHaveCount(
    1,
  );
  await page.locator("#map-system").selectOption("mandalore");
  await expect(page).toHaveURL(/#\/galaxy\/mandalore$/);
  await expect(page.getByRole("heading", { name: "Mandalore" })).toBeVisible();
});

test("dossier links and global search navigate between collections", async ({
  page,
}) => {
  await page.goto("./#/people/luke");
  await page.keyboard.press("Escape");
  const input = page.getByRole("searchbox", { name: "Filter People" });
  await expect(input).toBeVisible();
  const original = await page
    .getByRole("link", { name: "Luke Skywalker", exact: true })
    .elementHandle();
  await input.fill("Luke");
  await expect(
    page.getByRole("link", { name: "Leia Organa", exact: true }),
  ).toBeHidden();
  await input.fill("");
  expect(await original!.evaluate((node) => node.isConnected)).toBe(true);
  await page.getByRole("button", { name: "Search", exact: true }).click();
  await page.locator("#saga-query").fill("Grogu");
  await page
    .locator(".search-results a")
    .filter({ hasText: "Grogu" })
    .first()
    .click();
  await expect(
    page.getByRole("heading", { name: "Grogu", exact: true }),
  ).toBeVisible();
  await expect(
    page
      .locator("#people .dossier-links")
      .getByRole("link", { name: /Din Djarin/ }),
  ).toBeVisible();
});

test("opening dismisses within a single response budget on keyboard and click", async ({
  page,
}) => {
  await page.addInitScript(() => {
    const testWindow = window as typeof window & { skipLatency?: number };
    let start = 0;
    for (const type of ["click", "keydown"]) {
      document.addEventListener(
        type,
        (event) => {
          if (
            type === "click" &&
            !(event.target as Element).closest("#intro-skip")
          )
            return;
          if (
            type === "keydown" &&
            !["Escape", "Enter", " "].includes((event as KeyboardEvent).key)
          )
            return;
          start = event.timeStamp;
        },
        true,
      );
    }
    const observer = new MutationObserver(() => {
      const opening = document.querySelector<HTMLElement>("#opening");
      if (start && opening?.hidden)
        testWindow.skipLatency = performance.now() - start;
    });
    observer.observe(document, {
      subtree: true,
      attributes: true,
      attributeFilter: ["hidden"],
    });
  });
  for (const [index, key] of ["Escape", " ", "Enter", "click"].entries()) {
    await page.goto("./?intro=" + (index + 2));
    await expect(page.locator("#opening")).toBeVisible();
    if (key === "click")
      await page.getByRole("button", { name: "Skip opening" }).click();
    else await page.keyboard.press(key);
    await expect(page.locator("#opening")).toBeHidden();
    const ms = await page.evaluate(
      () => (window as typeof window & { skipLatency: number }).skipLatency,
    );
    expect(ms).toBeLessThan(100);
  }
});
