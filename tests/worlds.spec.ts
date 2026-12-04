import { expect, test } from "@playwright/test";
import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { PLANETS } from "../src/data/planets";
import { PROFILES } from "../src/worlds/scene";

test("Worlds fallback renders six distinct, readable orbital portraits", async ({
  page,
}, info) => {
  test.setTimeout(80000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  const sceneRequests: string[] = [];
  page.on("request", (request) => {
    if (/\/(?:view-|webgl-|texture\.worker-)/.test(request.url()))
      sceneRequests.push(request.url());
  });
  await page.goto("./");
  await page.getByRole("button", { name: "Skip intro" }).click();
  expect(sceneRequests).toEqual([]);

  const section = page.locator("#worlds");
  const stage = section.locator(".world-visual");
  await section.evaluate((node) =>
    node.scrollIntoView({ block: "start", behavior: "instant" }),
  );
  const output = join(
    "test-results",
    process.env.SITE_URL ? "cinema-live" : "cinema-preview",
    info.project.name,
    "worlds-2d",
  );
  await mkdir(output, { recursive: true });
  const samples = [];
  for (const world of PLANETS) {
    await section.getByRole("tab", { name: world.name, exact: true }).click();
    await expect(section.getByRole("tabpanel")).toHaveAccessibleName(
      world.name,
    );
    await expect(section.locator("#planet-name")).toHaveText(world.name);
    await expect(section.locator("#world-film")).toHaveText(world.film);
    for (const text of [
      world.region,
      world.system,
      world.landscape,
      world.inhabitants,
      world.places,
    ]) {
      await expect(
        section.locator(".world-facts").getByText(text, { exact: true }),
      ).toBeVisible();
    }
    await expect(stage).toHaveAttribute("data-rendered-world", world.id, {
      timeout: 12000,
    });
    const data = await stage.locator("canvas").evaluate((element, center) => {
      const canvas = element as HTMLCanvasElement;
      const { width, height } = canvas;
      const [cx, cy, r0] = center;
      const radius = r0 * Math.min(width, height);
      const rgba = canvas
        .getContext("2d")!
        .getImageData(0, 0, width, height).data;
      const bins = {
        ochre: 0,
        ice: 0,
        forest: 0,
        ocean: 0,
        gold: 0,
        lava: 0,
        dark: 0,
      };
      let total = 0,
        saturated = 0,
        hueX = 0,
        hueY = 0,
        saturation = 0;
      for (let y = 0; y < height; y += 2) {
        for (let x = 0; x < width; x += 2) {
          if (Math.hypot(x - cx * width, y - cy * height) > radius * 0.935)
            continue;
          ++total;
          const i = (y * width + x) * 4;
          const [red, green, blue] = [rgba[i], rgba[i + 1], rgba[i + 2]];
          const max = Math.max(red, green, blue);
          const min = Math.min(red, green, blue);
          const value = max / 255;
          const sat = max ? (max - min) / max : 0;
          let hue =
            max === min
              ? 0
              : max === red
                ? (green - blue) / (max - min)
                : max === green
                  ? 2 + (blue - red) / (max - min)
                  : 4 + (red - green) / (max - min);
          hue = (hue * 60 + 360) % 360;
          saturation += sat;
          if (value > 0.135 && sat > 0.18) {
            ++saturated;
            hueX += Math.cos((hue * Math.PI) / 180) * sat;
            hueY += Math.sin((hue * Math.PI) / 180) * sat;
          }
          if (value > 0.25 && sat > 0.29 && hue > 19 && hue < 57) bins.ochre++;
          if (value > 0.32 && hue > 180 && hue < 266) bins.ice++;
          if (value > 0.14 && sat > 0.25 && hue > 57 && hue < 158)
            bins.forest++;
          if (value > 0.13 && sat > 0.31 && hue > 168 && hue < 254)
            bins.ocean++;
          if (value > 0.21 && hue > 17 && hue < 59 && sat > 0.31) bins.gold++;
          if (value > 0.31 && sat > 0.59 && (hue < 37 || hue > 345))
            bins.lava++;
          if (value < 0.31) bins.dark++;
        }
      }
      return {
        saturation: saturation / total,
        hue: ((Math.atan2(hueY, hueX) * 180) / Math.PI + 360) % 360,
        saturated: saturated / total,
        bins: Object.fromEntries(
          Object.entries(bins).map(([key, value]) => [key, value / total]),
        ),
      };
    }, PROFILES[world.id].center);
    samples.push({ world: world.id, ...data });
    const boxes = await section.evaluate((node) => {
      const names = [
        ".world-visual",
        ".world-choices",
        ".world-story",
        "#worlds-title",
      ];
      const boxes = names.map((selector) =>
        node.querySelector(selector)!.getBoundingClientRect(),
      );
      const colliding = boxes.some((a, i) =>
        boxes
          .slice(i + 1)
          .some(
            (b) =>
              Math.min(a.right, b.right) - Math.max(a.left, b.left) > 2 &&
              Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 2,
          ),
      );
      return {
        colliding,
        overflow: document.documentElement.scrollWidth > innerWidth,
        height: boxes[0].height,
      };
    });
    expect(boxes.colliding).toBe(false);
    expect(boxes.overflow).toBe(false);
    if (info.project.name === "mobile")
      expect(boxes.height).toBeCloseTo(844 * 0.45, 0);
    await section.screenshot({
      path: join(output, world.id + ".png"),
      timeout: 12000,
    });
  }
  await writeFile(
    join(output, "colors.json"),
    JSON.stringify(samples, null, 2),
  );
  for (const { world, saturation, hue, bins } of samples) {
    const limits = {
      tatooine: [20, 54, 0.31, bins.ochre, 0.36],
      hoth: [180, 274, 0.13, bins.ice, 0.33],
      endor: [60, 155, 0.25, bins.forest, 0.32],
      naboo: [55, 247, 0.23, Math.min(bins.ocean, bins.forest), 0.07],
      coruscant: [20, 65, 0.21, bins.gold, 0.16],
      mustafar: [8, 39, 0.44, Math.min(bins.lava, bins.dark), 0.075],
    } as const;
    const [low, high, minSaturation, feature, minimum] = limits[world];
    expect(saturation, world + " saturation").toBeGreaterThan(minSaturation);
    expect(hue, world + " hue").toBeGreaterThan(low);
    expect(hue, world + " hue").toBeLessThan(high);
    expect(feature, world + " identifying colors").toBeGreaterThan(minimum);
  }
  expect(errors).toEqual([]);
  await section.getByRole("tab", { name: "Mustafar" }).focus();
  await page.keyboard.press("ArrowRight");
  await expect(section.getByRole("tab", { name: "Tatooine" })).toBeFocused();
  await page.keyboard.press("End");
  await expect(section.getByRole("tab", { name: "Mustafar" })).toBeFocused();
});
