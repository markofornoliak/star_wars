import { mkdir, writeFile } from "node:fs/promises";
import { expect, test } from "@playwright/test";

test.use({
  launchOptions: {
    args: [
      "--enable-webgl",
      "--use-gl=angle",
      "--use-angle=swiftshader",
      "--enable-unsafe-swiftshader",
    ],
  },
});

test("in-view WebGL scales and pauses, releases resources away from Worlds and survives lost context", async ({
  page,
}, info) => {
  await page.addInitScript(() => {
    const contexts = new Set<WebGLRenderingContext>();
    Object.assign(window, { globeContexts: contexts, maxGlobeContexts: 0 });
    const create = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (
      this: HTMLCanvasElement,
      ...args: Parameters<typeof create>
    ) {
      const context = Reflect.apply(create, this, args);
      if (
        context instanceof WebGLRenderingContext ||
        context instanceof WebGL2RenderingContext
      ) {
        contexts.add(context);
        const live = [...contexts].filter((gl) => !gl.isContextLost()).length;
        Reflect.set(
          window,
          "maxGlobeContexts",
          Math.max(Reflect.get(window, "maxGlobeContexts"), live),
        );
      }
      return context;
    } as typeof create;
  });
  const session = await page.context().newCDPSession(page);
  await session.send("Emulation.setCPUThrottlingRate", { rate: 4 });
  await page.goto("./?intro=1#/worlds/tatooine");
  await page.keyboard.press("Escape");
  const stage = page.locator(".planet-stage");
  await expect(stage).toBeInViewport();
  await expect(stage).toHaveAttribute("data-renderer", "webgl", {
    timeout: 15000,
  });
  const rasterWidth = () =>
    stage
      .locator("canvas")
      .evaluate((canvas: HTMLCanvasElement) => canvas.width);
  const initialWidth = await rasterWidth();
  await expect(stage).toHaveAttribute("data-fps", /\d+\.\d+/, {
    timeout: 20000,
  });
  const firstFrame = Number(await stage.getAttribute("data-frame-count"));
  const initialScale = await stage.getAttribute("data-render-scale");
  await expect
    .poll(async () => Number(await stage.getAttribute("data-frame-count")))
    .toBeGreaterThan(firstFrame + 36);
  const measuredFps = Number(await stage.getAttribute("data-fps"));
  const widthRatio = await stage
    .locator("canvas")
    .evaluate((canvas: HTMLCanvasElement) => canvas.width / canvas.clientWidth);
  expect(widthRatio).toBeLessThanOrEqual(2);
  if (measuredFps < 50)
    await expect.poll(rasterWidth).toBeLessThan(initialWidth);

  await stage.evaluate((node) => {
    window.scrollTo({
      top: node.getBoundingClientRect().bottom + scrollY + 36,
      behavior: "instant",
    });
  });
  await expect(stage).not.toBeInViewport();
  await page.waitForTimeout(120);
  const paused = await stage.getAttribute("data-frame-count");
  await page.waitForTimeout(150);
  await expect(stage).toHaveAttribute("data-frame-count", paused!);

  await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
  await expect(stage).toHaveAttribute("data-renderer", "idle");
  await stage.scrollIntoViewIfNeeded();
  await expect(stage).toHaveAttribute("data-renderer", "webgl", {
    timeout: 15000,
  });
  expect(
    await page.evaluate(() => Reflect.get(window, "maxGlobeContexts")),
  ).toBe(1);
  await page.evaluate(() => {
    const contexts = Reflect.get(
      window,
      "globeContexts",
    ) as Set<WebGLRenderingContext>;
    [...contexts]
      .find((gl) => !gl.isContextLost())
      ?.getExtension("WEBGL_lose_context")
      ?.loseContext();
  });
  await expect(stage).toHaveAttribute("data-fallback", "context-lost");
  await expect(
    page.locator("#worlds").getByRole("heading", { name: "Tatooine" }),
  ).toBeVisible();

  const folder = "test-results/cinema-live/" + info.project.name;
  await mkdir(folder, { recursive: true });
  await writeFile(
    folder + "/globe-performance.json",
    JSON.stringify(
      {
        cpuSlowdown: 4,
        averageFrameTimeMs: 1000 / measuredFps,
        firstScale: initialScale,
        initialWidth,
        widthRatio,
        paused,
        peakContexts: 1,
      },
      null,
      2,
    ),
  );
});

test("reduced motion presents a stable frame without smooth scrolling or mast animation", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.addInitScript(() => {
    const scroll = window.scrollTo;
    window.scrollTo = function (...args: unknown[]) {
      const options = args[0] as ScrollToOptions | number | undefined;
      if (options && typeof options === "object")
        Reflect.set(window, "galaxyScrollBehavior", options.behavior);
      Reflect.apply(scroll, window, args);
    };
  });
  await page.goto("./?intro=1#/worlds/tatooine");
  await page.keyboard.press("Escape");
  const stage = page.locator(".planet-stage");
  await expect(stage).toBeInViewport();
  await expect(stage).toHaveAttribute("data-rendered-world", "tatooine");
  await expect(stage).toHaveAttribute("data-fallback", "reduced-motion");
  await page.waitForTimeout(150);
  const count = await stage.getAttribute("data-frame-count");
  await page.waitForTimeout(180);
  await expect(stage).toHaveAttribute("data-frame-count", count!);
  await expect(page.locator(".mast")).toHaveCSS("transition-duration", "0s");
  await page
    .getByRole("navigation", { name: "Main navigation" })
    .getByRole("link", { name: "Galaxy" })
    .click();
  await expect(page.locator("#galaxy-heading")).toBeInViewport();
  expect(
    await page.evaluate(() => Reflect.get(window, "galaxyScrollBehavior")),
  ).toBe("instant");
});
