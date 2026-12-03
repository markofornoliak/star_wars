import { expect, test } from '@playwright/test';
import { cp, mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

const sectionIds = ['hero','galaxy','worlds','factions','archive','hangar'];

async function startExperience(page: import('@playwright/test').Page, path = '/'): Promise<void> {
  await page.goto(path);
  await expect(page.locator('#jump-start')).toBeEnabled({ timeout: 15000 });
  await page.locator('#jump-start').click();
  await expect(page.locator('#preloader')).toHaveCount(0, { timeout: 15000 });
  await page.locator('#intro-skip').click();
  await expect(page.locator('#intro-dialog')).toBeHidden();
}

test('content, navigation controls and section layout', async ({ page }, testInfo) => {
  test.setTimeout(60_000);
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
  await expect(page.locator('.scene-section')).toHaveCount(6);
  await expect(page.locator('#timeline-track .timeline-card')).toHaveCount(16);
  await expect(page.locator('#character-grid .character-card')).toHaveCount(8);

  await page.locator('[data-system="tatooine"]').click();
  await expect(page.locator('#system-detail')).toContainText(/tatooine/i);
  await page.locator('[data-planet="hoth"]').click();
  await expect(page.locator('#planet-name')).toHaveText('Hoth');

  await page.locator('.blade-left').click();
  await expect(page.locator('.blade-left')).toHaveAttribute('aria-pressed','false');
  await page.locator('.blade-left').click();
  await expect(page.locator('.blade-left')).toHaveAttribute('aria-pressed','true');
  await page.locator('#tab-personnel').click();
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
  await expect(page.locator('#ship-name')).toHaveText('MILLENNIUM FALCON');
  await page.locator('[data-hotspot="drive"]').click();
  await expect(page.locator('#ship-annotation')).toContainText('DRIVE /');

  await page.locator('.settings summary').click();
  await page.locator('#quality-select').selectOption('low');
  await expect(page.locator('html')).toHaveAttribute('data-quality', 'low');
  await page.locator('#quality-select').selectOption('auto');
  await expect(page.locator('#quality-select')).toHaveValue('auto');
  await page.locator('.settings summary').click();

  const dimensions = await page.evaluate(() => ({
    width: document.documentElement.clientWidth,
    scrollWidth: document.documentElement.scrollWidth,
  }));
  expect(dimensions.scrollWidth).toBeLessThanOrEqual(dimensions.width + 1);
  expect(externalRequests).toEqual([]);
  expect(consoleDiagnostics, testInfo.project.name + ' browser console').toEqual([]);
});

test('WebGL-disabled fallback leaves all page content available', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'webgl-disabled');
  await page.goto('/');
  await expect(page.locator('.scene-section')).toHaveCount(6);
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
  await expect(page.locator('.scene-section')).toHaveCount(6);
  await context.close();
});

test('WebGL2 starfield renders visible pixels', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'desktop');
  test.setTimeout(60_000);
  const diagnostics: string[] = [];
  page.on('console', (message) => {
    if (message.type() === 'error' || message.type() === 'warning') diagnostics.push(message.type() + ': ' + message.text());
  });
  page.on('pageerror', (error) => diagnostics.push(error.message));
  await page.goto('/', { waitUntil: 'domcontentloaded' });
  const canvas = page.locator('#universe');
  await expect(canvas).toHaveAttribute('data-rendered', 'true', { timeout: 20_000 });
  const result = await canvas.evaluate((element) => {
    const target = element as HTMLCanvasElement;
    const gl = target.getContext('webgl2');
    if (!gl) return { context: false, colours: 0, width: target.width, height: target.height };
    // Sample the whole frame; a deliberately dark vignette can be monochrome in a corner.
    const width = target.width;
    const height = target.height;
    const pixels = new Uint8Array(width * height * 4);
    gl.readPixels(0, 0, width, height, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
    const unique = new Set<string>();
    for (let index = 0; index < pixels.length; index += 4) {
      unique.add(pixels[index] + ',' + pixels[index + 1] + ',' + pixels[index + 2]);
    }
    return { context: true, colours: unique.size, width: target.width, height: target.height };
  });
  expect(result.context).toBe(true);
  expect(result.width).toBeGreaterThan(0);
  expect(result.height).toBeGreaterThan(0);
  expect(result.colours).toBeGreaterThan(8);
  // Chromium emits a known driver performance diagnostic for this test's deliberate synchronous readPixels call.
  expect(diagnostics.filter(message=>!message.includes('GPU stall due to ReadPixels'))).toEqual([]);
});

test('capture full WebGL baseline for visual review', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name === 'webgl-disabled');
  test.setTimeout(300_000);
  const output = join('docs', 'audit', testInfo.project.name);
  const artifact = join('docs', 'screens', 'audit', testInfo.project.name);
  await mkdir(output, { recursive: true });
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  try {
    // No ?lite or ?test: both bypass part or all of the real experience.
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.goto('/', { waitUntil: 'domcontentloaded' });
    await page.evaluate(() => document.fonts.ready.then(() => undefined));
    const canvas = page.locator('#universe');
    await expect(canvas).toHaveAttribute('data-rendered', 'true', { timeout: 60_000 });
    await expect(canvas).toBeVisible();
    await expect(page.locator('#starfield-fallback')).toBeHidden();
    const renderer = await canvas.evaluate((el) => {
      const target = el as HTMLCanvasElement;
      const gl = target.getContext('webgl2');
      const info = gl?.getExtension('WEBGL_debug_renderer_info');
      return { webgl2: Boolean(gl), lost: gl?.isContextLost(), renderer: gl && info ? String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL)) : null, width: target.width, height: target.height };
    });
    expect(renderer.webgl2).toBe(true);
    expect(renderer.lost).toBe(false);
    expect(renderer.renderer ?? '').toMatch(/SwiftShader/i);
    await writeFile(join(output, 'renderer.json'), JSON.stringify({ renderer, viewport: page.viewportSize(), url: page.url(), revision: process.env.GITHUB_SHA ?? null }, null, 2));
    await page.screenshot({ path: join(output, 'preloader.png'), animations: 'allow', timeout: 45_000 });
    await page.locator('#jump-start').click();
    await expect(page.locator('#preloader')).toHaveCount(0, { timeout: 15_000 });
    await page.locator('#intro-skip').click();
    const samples: unknown[] = [];
    for (const id of sectionIds) {
      const range = await page.evaluate((sectionId) => {
        const section = document.getElementById(sectionId);
        if (!section) throw new Error('Missing section ' + sectionId);
        const holder = section.parentElement?.classList.contains('pin-spacer') ? section.parentElement : section;
        const rect = holder.getBoundingClientRect();
        const top = rect.top + window.scrollY;
        const max = document.documentElement.scrollHeight - window.innerHeight;
        const last = Math.min(max, Math.max(top, top + rect.height - window.innerHeight));
        const first = Math.min(max, Math.max(0, top));
        const offsets = [first];
        const stride = window.innerHeight * 0.75;
        for (let y = first + stride; y < last - 1; y += stride) offsets.push(y);
        if (last > first + 1) offsets.push(last);
        return offsets;
      }, id);
      for (const [index, y] of range.entries()) {
        await page.evaluate((top) => window.scrollTo({ top, behavior: 'instant' }), y);
        await page.waitForTimeout(900);
        await expect(canvas).toBeVisible();
        await expect(page.locator('#starfield-fallback')).toBeHidden();
        const snapshot = await page.evaluate(() => {
          const elements = [...document.querySelectorAll<HTMLElement>('h1,h2,h3,p,button,a,label,small,.eyebrow,.data-caption,.timeline-year,.timeline-category,.ship-axis,.hero-coordinates span')];
          const texts = elements.flatMap((el) => {
            if (!el.textContent?.trim() || el.closest('[aria-hidden="true"]')) return [];
            const style = getComputedStyle(el);
            const rect = el.getBoundingClientRect();
            if (style.visibility !== 'visible' || style.display === 'none' || rect.width === 0 || rect.height === 0 || rect.bottom <= 0 || rect.top >= innerHeight || rect.right <= 0 || rect.left >= innerWidth) return [];
            return [{ text: el.textContent.trim().slice(0, 180), tag: el.tagName, className: el.className, section: el.closest('section')?.id ?? null, color: style.color, background: style.backgroundColor, fontSize: style.fontSize, rect: { x: rect.x, y: rect.y, width: rect.width, height: rect.height } }];
          });
          return { scrollY, width: document.documentElement.clientWidth, scrollWidth: document.documentElement.scrollWidth, texts };
        });
        const filename = id + (index === 0 ? '' : '-' + String(index + 1).padStart(2, '0')) + '.png';
        await page.screenshot({ path: join(output, filename), animations: 'allow', timeout: 45_000 });
        samples.push({ file: filename, section: id, requestedScrollY: y, ...snapshot });
        await writeFile(join(output, 'geometry.json'), JSON.stringify(samples, null, 2));
      }
    }
    await page.locator('#tab-personnel').click();
    await page.locator('#characters').scrollIntoViewIfNeeded();
    await page.screenshot({path:join(output,'personnel.png')});
    await page.locator('#finale').scrollIntoViewIfNeeded();
    await page.screenshot({path:join(output,'finale.png')});
    expect(errors).toEqual([]);
  } finally {
    await writeFile(join(output, 'page-errors.json'), JSON.stringify(errors, null, 2));
    // The existing Pages workflow uploads docs/screens; preserve the canonical audit path too.
    await mkdir(artifact, { recursive: true });
    await cp(output, artifact, { recursive: true });
  }
});
