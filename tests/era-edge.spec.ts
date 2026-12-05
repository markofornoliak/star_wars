import { expect, test } from "@playwright/test";

test("edge touch gestures leave the era alone and interior gestures advance it", async ({
  page,
  browserName,
}) => {
  await page.goto("./?intro=1#/people");
  await page.keyboard.press("Escape");
  await expect(page.locator("#opening")).toBeHidden();
  await expect(page.locator(".era-touch-track")).toHaveCount(2);
  const title = page.locator("#people .scene-title");
  await expect(title).toHaveCSS("touch-action", "pan-y");
  await expect(title).toBeInViewport();
  const box = (await title.boundingBox())!;
  const width = page.viewportSize()!.width;
  const y = box.y + 20;
  const era = page.locator("html");
  if (browserName === "webkit") {
    // Playwright WebKit can tap but has no touch-drag protocol. Exercise the
    // touch edge classifier through DOM events and an interior drag via input.
    for (const x of [19, width - 19]) {
      await title.evaluate(
        (node, coords) => {
          for (const type of ["pointerdown", "pointerup"]) {
            node.dispatchEvent(
              new PointerEvent(type, {
                bubbles: true,
                isPrimary: true,
                pointerId: 7,
                pointerType: "touch",
                clientX: coords.x + (type === "pointerup" ? coords.dx : 0),
              }),
            );
          }
        },
        { x, dx: x < width / 2 ? 65 : -65 },
      );
      await expect(era).toHaveAttribute("data-era", "rebellion");
    }
    await page.mouse.move(width / 2, y);
    await page.mouse.down();
    await page.mouse.move(width / 2 - 65, y, { steps: 8 });
    await page.mouse.up();
  } else {
    const session = await page.context().newCDPSession(page);
    await session.send("Emulation.setTouchEmulationEnabled", { enabled: true });
    try {
      const drag = async (x: number, dx: number) => {
        await session.send("Input.dispatchTouchEvent", {
          type: "touchStart",
          touchPoints: [{ x, y }],
        });
        for (let n = 1; n <= 8; n++)
          await session.send("Input.dispatchTouchEvent", {
            type: "touchMove",
            touchPoints: [{ x: x + (dx * n) / 8, y }],
          });
        await session.send("Input.dispatchTouchEvent", {
          type: "touchEnd",
          touchPoints: [],
        });
      };
      for (const x of [19, width - 19]) {
        await drag(x, x < width / 2 ? 65 : -65);
        await expect(era).toHaveAttribute("data-era", "rebellion");
      }
      await drag(width / 2, -65);
    } finally {
      await session.detach();
    }
  }
  await expect(era).toHaveAttribute("data-era", "new");
});
