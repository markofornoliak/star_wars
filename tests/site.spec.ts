import { expect, test } from '@playwright/test';
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { PNG } from 'pngjs';

const sectionIds = ['hero', 'transmission', 'galaxy', 'worlds', 'factions', 'characters', 'archive', 'hangar', 'finale'];

async function startExperience(page: import('@playwright/test').Page): Promise<void> {
  await page.goto('/');
  await page.locator('#jump-start').click();
  await expect(page.locator('#preloader')).toHaveCount(0, { timeout: 3000 });
}

test('content, navigation controls and section layout', async ({ page }, testInfo) => {
  const consoleDiagnostics: string[] = [];
  const externalRequests: string[] = [];
  const ownOrigin = new URL('http://127.0.0.1:4173').origin;
  page.on('console', (message) => {
    if (message.type() === 'error' || message.type() === 'warning') consoleDiagnostics.push(message.type() + ': ' + message.text());
  });
  page.on('pageerror', (error) => consoleDiagnostics.push('pageerror: ' + error.message));
  page.on('request', (request) => {
    const url = new URL(request.url());
    if (url.protocol.startsWith('http') && url.origin !== ownOrigin) externalRequests.push(url.href);
  });

  await startExperience(page);
  await expect(page.locator('.scene-section')).toHaveCount(9);
  await expect(page.locator('#timeline-track .timeline-card')).toHaveCount(16);
  await expect(page.locator('#character-grid .character-card')).toHaveCount(8);

  await page.locator('[data-system="tatooine"]').click();
  await expect(page.locator('#system-detail')).toContainText(/tatooine/i);
  await page.locator('[data-planet="hoth"]').click();
  await expect(page.locator('#planet-name')).toHaveText('Hoth');

  await page.locator('[data-filter="jedi"]').click();
  await expect(page.locator('#character-grid .character-card')).toHaveCount(2);
  await page.locator('[data-filter="all"]').click();
  await page.locator('#character-search').fill('cartographer');
  await expect(page.locator('#character-grid .character-card')).toHaveCount(1);
  await page.locator('#character-grid .character-card').click();
  await expect(page.locator('#character-dialog')).toBeVisible();
  await page.locator('.dialog-close').click();
  await expect(page.locator('#character-dialog')).not.toBeVisible();

  await page.locator('[data-ship="courier"]').click();
  await expect(page.locator('#ship-name')).toHaveText('MERIDIAN COURIER');
  await page.locator('[data-hotspot="drive"]').click();
  await expect(page.locator('#ship-annotation')).toContainText('ION DRIVE');

  await page.locator('#blade-colour').selectOption('purple');
  await expect(page.locator('html')).toHaveAttribute('data-accent', 'purple');
  await expect(page.locator('#quality-select')).toHaveValue('auto');

  const dimensions = await page.evaluate(() => ({
    width: document.documentElement.clientWidth,
    scrollWidth: document.documentElement.scrollWidth,
  }));
  expect(dimensions.scrollWidth).toBeLessThanOrEqual(dimensions.width + 1);
  expect(externalRequests).toEqual([]);
  expect(consoleDiagnostics, testInfo.project.name + ' browser console').toEqual([]);
});

test('WebGL or lite fallback leaves all page content available', async ({ page }, testInfo) => {
  await page.goto(testInfo.project.name === 'webgl-disabled' ? '/' : '/?lite');
  await expect(page.locator('.scene-section')).toHaveCount(9);
  await expect(page.locator('#starfield-fallback')).toBeVisible();
  await expect(page.locator('#main-content')).toContainText('BEYOND');
});

test('reduced motion selects the static accessible experience', async ({ browser }, testInfo) => {
  const context = await browser.newContext({
    viewport: testInfo.project.name === 'mobile' ? { width: 390, height: 844 } : { width: 1440, height: 900 },
    reducedMotion: 'reduce',
  });
  const page = await context.newPage();
  await page.goto('/');
  await expect(page.locator('#starfield-fallback')).toBeVisible();
  await expect(page.locator('.scene-section')).toHaveCount(9);
  await context.close();
});

test('WebGL canvas renders visible pixel variation', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name === 'webgl-disabled');
  await startExperience(page);
  await page.waitForTimeout(900);
  const output = join('docs', 'screens', 'webgl');
  await mkdir(output, { recursive: true });
  const buffer = await page.locator('#universe').screenshot({ path: join(output, testInfo.project.name + '-canvas.png'), timeout: 45_000 });
  const png = PNG.sync.read(buffer);
  const colours = new Set<string>();
  for (let index = 0; index < png.data.length; index += 16) {
    colours.add(png.data[index] + ',' + png.data[index + 1] + ',' + png.data[index + 2]);
  }
  expect(colours.size).toBeGreaterThan(8);
});

test('capture stable section screenshots for visual review', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name === 'webgl-disabled');
  test.setTimeout(120_000);
  const output = join('docs', 'screens', testInfo.project.name);
  await mkdir(output, { recursive: true });
  // Static fallback keeps screenshot capture deterministic while the separate WebGL test
  // verifies the live shader canvas under Chromium/SwiftShader.
  await page.goto('/?lite');
  await expect(page.locator('#starfield-fallback')).toBeVisible();
  await page.waitForTimeout(80);
  await page.screenshot({ path: join(output, 'preloader.png'), animations: 'disabled', timeout: 45_000 });
  await page.locator('#jump-start').click();
  await expect(page.locator('#preloader')).toHaveCount(0, { timeout: 3000 });
  for (const id of sectionIds) {
    await page.evaluate((sectionId) => {
      document.getElementById(sectionId)?.scrollIntoView({ behavior: 'instant', block: 'start' });
    }, id);
    await page.waitForTimeout(80);
    await page.screenshot({ path: join(output, id + '.png'), animations: 'disabled', timeout: 45_000 });
  }
});
