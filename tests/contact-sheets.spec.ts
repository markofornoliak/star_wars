import { mkdir, writeFile } from "node:fs/promises";
import { expect, test } from "@playwright/test";
import { collectLiveTiming } from "./live-timing";

test.use({ trace: "off" });

const sizes = [
  { width: 1440, height: 900, columns: 4, thumbnail: 440 },
  { width: 768, height: 1024, columns: 4, thumbnail: 360 },
  { width: 390, height: 844, columns: 5, thumbnail: 275 },
] as const;

const routes = [
  "",
  "galaxy/yavin",
  "people/luke",
  "factions/rebel",
  "worlds/tatooine",
  "fleet/x-wing",
  "chronicle/battle-yavin",
  "chronicle/battle-yavin",
  "fleet/falcon",
  "people/luke",
  "worlds/bespin",
  "worlds/crait",
  "fleet/y-wing",
];

const output = "test-results/cinema-live";

// prettier-ignore
test("assemble unlabelled contact sheets from the public revision", async ({
  browser,
}, info) => {
  const baseURL = process.env.SITE_URL ?? "";
  test.skip(!baseURL || info.project.name !== "desktop");
  test.setTimeout(360_000);
  await mkdir(output, { recursive: true });

  for (const { width, height, columns, thumbnail } of sizes) {
    const context = await browser.newContext({
      viewport: { width, height },
      reducedMotion: "reduce",
      isMobile: width === 390,
      hasTouch: width < 1000,
    });
    try {
      const page = await context.newPage();
      const buffers: Buffer[] = [];
      const save = async () => {
        await page.evaluate(() => document.fonts.ready);
        buffers.push(await page.screenshot({ type: "jpeg", quality: 90 }));
      };
      for (const [index, route] of routes.entries()) {
        await page.goto(baseURL + "?intro=1&frame=" + index + "#/" + route);
        await page.keyboard.press("Escape");
        await expect(page.locator("#opening")).toBeHidden();
        await expect(page.locator(route ? "#" + route.split("/")[0] + "-heading" : "#main-title")).toBeVisible();
        if (route)
          await expect(page.locator("#" + route.split("/")[0] + " .scene-body h2").first()).toBeVisible();
        if (route.startsWith("worlds/"))
          await expect(page.locator(".planet-stage")).toHaveAttribute(
            "data-rendered-world",
            route.split("/")[1],
            { timeout: 15000 },
          );
        if (index === 7)
          await page.getByRole("button", { name: "Release dates" }).click();
        if (index === 8)
          await page.getByRole("button", { name: "Compare lengths" }).click();
        if (index === 9) {
          await page.getByRole("button", { name: "Search", exact: true }).click();
          await page.locator("#saga-query").fill("Ahsoka");
          await expect(page.locator(".search-results a").first()).toBeVisible();
        }
        await save();
      }

      await page.goto(baseURL + "?intro=1&frame=eras#/");
      await page.keyboard.press("Escape");
      for (let era = 0; era < 9; era++) {
        const range = page.locator("#era");
        await range.focus();
        await page.keyboard.press("Home");
        for (let step = 0; step < era; step++)
          await page.keyboard.press("ArrowRight");
        await range.blur();
        await page.locator(".frame-image").last().evaluate(async (frame) => {
          const url = getComputedStyle(frame).backgroundImage.match(
            /url\("(.*)"\)/,
          )?.[1];
          if (!url) return;
          const image = new Image();
          image.src = url;
          await image.decode();
        });
        await save();
      }

      for (let intro = 1; intro <= 11; intro++) {
        await page.goto(baseURL + "?intro=" + intro + "&frame=openings#/");
        await expect(page.locator("#opening")).toBeVisible();
        await expect(page.locator("#opening")).toHaveAttribute(
          "data-intro",
          String(intro),
        );
        await save();
      }

      expect(buffers).toHaveLength(33);
      const encoded = await page.evaluate(
        async ({ images, columns, width, height, thumbnail }) => {
          const tileHeight = Math.round((thumbnail * height) / width);
          const gap = 7;
          const canvas = document.createElement("canvas");
          canvas.width = columns * (thumbnail + gap) + gap;
          canvas.height =
            Math.ceil(images.length / columns) * (tileHeight + gap) + gap;
          const ctx = canvas.getContext("2d")!;
          ctx.fillStyle = "#05070c";
          ctx.fillRect(0, 0, canvas.width, canvas.height);
          for (const [i, bytes] of images.entries()) {
            const image = new Image();
            image.src = "data:image/jpeg;base64," + bytes;
            await image.decode();
            ctx.drawImage(
              image,
              gap + (i % columns) * (thumbnail + gap),
              gap + Math.floor(i / columns) * (tileHeight + gap),
              thumbnail,
              tileHeight,
            );
          }
          return canvas.toDataURL("image/jpeg", 0.91).split(",")[1];
        },
        {
          images: buffers.map((buffer) => buffer.toString("base64")),
          columns,
          width,
          height,
          thumbnail,
        },
      );
      await writeFile(
        output + "/Saga_in_Order_" + width + "x" + height + ".jpg",
        Buffer.from(encoded, "base64"),
      );
    } finally {
      await context.close();
    }
  }
  await collectLiveTiming(browser, baseURL, output);
});
