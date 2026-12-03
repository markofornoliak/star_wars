import { expect, test } from '@playwright/test';
import { createRequire } from 'node:module';
import type { Page } from '@playwright/test';
const require = createRequire(import.meta.url);
async function contrast(page: Page, selector: string) {
  return page.evaluate(async (scope) => {
    const axe = (window as unknown as { axe: typeof import('axe-core') }).axe;
    const result = await axe.run(scope, { runOnly: { type: 'rule', values: ['color-contrast'] } });
    return result.violations.map((v) => ({ id: v.id, nodes: v.nodes.map((n) => n.target) }));
  }, selector);
}

test('full WebGL: contrast, text geometry and document overflow', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name === 'webgl-disabled');
  test.setTimeout(240_000);
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/');
  const canvas = page.locator('#universe');
  await expect(canvas).toHaveAttribute('data-rendered', 'true', { timeout: 60_000 });
  await expect(page.locator('#starfield-fallback')).toBeHidden();
  expect(await canvas.evaluate((el) => Boolean((el as HTMLCanvasElement).getContext('webgl2')))).toBe(true);
  await page.locator('#jump-start').click();
  await expect(page.locator('#preloader')).toHaveCount(0, { timeout: 15_000 });
  await page.locator('#intro-skip').click();
  await expect(page.locator('#intro-dialog')).toBeHidden();
  await page.evaluate(() => document.fonts.ready.then(() => undefined));
  await page.addScriptTag({ path: require.resolve('axe-core/axe.min.js') });
  const ids = await page.locator('section.scene-section').evaluateAll((els) => els.map((el) => el.id));
  for (const id of ids) {
    await page.locator('#' + id).scrollIntoViewIfNeeded();
    await expect(canvas).toBeVisible();
    expect(await contrast(page, '#' + id), id + ' axe contrast').toEqual([]);
    const findings = await page.locator('#' + id).evaluate((section) => {
      const bad: string[] = [];
      const samples: { text: string; rect: DOMRect; el: Element }[] = [];
      const walker = document.createTreeWalker(section, NodeFilter.SHOW_TEXT);
      const rgba = (s: string) => {
        const a = s.match(/[\d.]+/g)?.map(Number) ?? [];
        return [a[0] ?? 0, a[1] ?? 0, a[2] ?? 0, a[3] ?? 1];
      };
      const lum = (rgb: number[]) => rgb.slice(0,3).map((v) => {const t = v/255; return t <= .04045 ? t/12.92 : ((t+.055)/1.055)**2.4;}).reduce((a,v,i) => a+v*[.2126,.7152,.0722][i],0);
      for (let node = walker.nextNode(); node; node = walker.nextNode()) {
        const el = node.parentElement;
        const text = node.textContent?.trim() ?? '';
        if (!el || !text || el.closest('[aria-hidden="true"],[hidden],.sr-only,dialog:not([open]),script,style,select,option')) continue;
        const style = getComputedStyle(el);
        if (style.display === 'none' || style.visibility !== 'visible') continue;
        const range = document.createRange();
        range.selectNodeContents(node);
        const rects = [...range.getClientRects()].filter((r) => r.width > 1 && r.height > 1);
        if (!rects.length) continue;
        let bg = [255,255,255]; // conservative white WebGL substrate
        const ancestors: Element[] = [];
        for (let p: Element | null = el; p && section.contains(p); p = p.parentElement) ancestors.unshift(p);
        for (const p of ancestors) {
          const [r,g,b,a] = rgba(getComputedStyle(p).backgroundColor);
          bg = [r,g,b].map((v,i) => a*v+(1-a)*bg[i]);
        }
        const fg = rgba(style.color);
        const L1 = lum(fg), L2 = lum(bg);
        const ratio = (Math.max(L1,L2)+.05)/(Math.min(L1,L2)+.05);
        if (fg[3] < 1 || ratio < (el.closest('h1,h2,h3') ? 7 : 4.5)) bad.push('Contrast '+ratio.toFixed(2)+': '+text);
        for (const rect of rects) {
          // Native horizontal archive intentionally has offscreen cards.
          if (!el.closest('.timeline-viewport') && (rect.left < -1 || rect.right > innerWidth+1)) bad.push('Overflow: '+text);
          samples.push({ text, rect, el });
        }
      }
      for (let i=0;i<samples.length;i++) for(let j=i+1;j<samples.length;j++) {
        const a=samples[i], b=samples[j];
        if (a.el === b.el || a.el.contains(b.el) || b.el.contains(a.el)) continue;
        const w=Math.min(a.rect.right,b.rect.right)-Math.max(a.rect.left,b.rect.left);
        const h=Math.min(a.rect.bottom,b.rect.bottom)-Math.max(a.rect.top,b.rect.top);
        if (w>2 && h>3) bad.push('Overlap: '+a.text+' / '+b.text);
      }
      return { bad, width: document.documentElement.clientWidth, scrollWidth: document.documentElement.scrollWidth };
    });
    expect(findings.bad, id).toEqual([]);
    expect(findings.scrollWidth, id + ' document overflow').toBeLessThanOrEqual(findings.width + 1);
  }
  await page.locator('#tab-personnel').click();
  expect(await contrast(page,'#characters')).toEqual([]);
  expect(await contrast(page, '.topbar')).toEqual([]);
});
