import {expect,test} from '@playwright/test';
import {mkdir,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
test('vertical slice: actual WebGL desktop and mobile',async({page},info)=>{
 test.skip(info.project.name==='webgl-disabled');
 test.setTimeout(120000);
 const output=join('docs','screens','redesign','full-04',info.project.name);
 await mkdir(output,{recursive:true});
 const errors:string[]=[];const outside:string[]=[];
 page.on('pageerror',e=>errors.push(e.message));
 page.on('request',req=>{const u=new URL(req.url());if(u.protocol.startsWith('http')&&u.origin!=='http://127.0.0.1:4173')outside.push(u.href);});
 await page.goto('/');
 await page.evaluate(()=>document.fonts.ready.then(()=>undefined));
 const sky=page.locator('#universe');
 await expect(sky).toHaveAttribute('data-rendered','true',{timeout:30000});
 const renderer=await sky.evaluate(el=>{const gl=(el as HTMLCanvasElement).getContext('webgl2');const ext=gl?.getExtension('WEBGL_debug_renderer_info');return gl&&ext?String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)):'';});
 expect(renderer).toMatch(/SwiftShader/i);
 await page.screenshot({path:join(output,'00-entry.png')});
 await page.locator('#jump-start').click();
 await expect(page.locator('#intro-dialog')).toBeVisible();
 for(const [name,ms] of [['01-line',1500],['02-title',3800],['02b-title-away',6600],['03-crawl',15200]] as const){
  await page.locator('#intro-dialog').evaluate((el,time)=>{for(const a of el.getAnimations({subtree:true})){a.pause();a.currentTime=time;}},ms);
  await page.screenshot({path:join(output,name+'.png')});
 }
 await page.locator('#intro-skip').click();
 await expect(page.locator('#intro-dialog')).toBeHidden();
 await page.locator('#hero').evaluate(el=>el.scrollIntoView({block:'start',behavior:'instant'}));
 await page.screenshot({path:join(output,'04-hero.png')});
 await page.locator('#worlds').evaluate(el=>el.scrollIntoView({block:'start',behavior:'instant'}));
 const planet=page.locator('#planet-canvas');
 await expect(planet).toHaveAttribute('data-rendered','true',{timeout:30000});
 expect(await planet.evaluate(el=>Boolean((el as HTMLCanvasElement).getContext('webgl2')))).toBe(true);
 await page.mouse.move(1,1);
 await page.screenshot({path:join(output,'05-worlds.png')});
 await page.locator('.planet-list').scrollIntoViewIfNeeded();
 await page.screenshot({path:join(output,'05b-worlds-selector.png')});
 await page.locator('#planet-info').scrollIntoViewIfNeeded();
 await page.mouse.move(1,1);
 await page.screenshot({path:join(output,'06-worlds-record.png')});
 await page.locator('#worlds').evaluate(el=>el.scrollIntoView({block:'start',behavior:'instant'}));
 await page.locator('[data-planet=hoth]').click();
 await expect(page.locator('html')).toHaveAttribute('data-jump-count','1');
 await expect(page.locator('#orbit-jump')).toHaveAttribute('data-active','true',{timeout:4000});
 await page.screenshot({path:join(output,'07a-worlds-jump.png')});
 await expect(page.locator('#planet-name')).toHaveText('Hoth');
 await planet.scrollIntoViewIfNeeded();
 await page.waitForTimeout(1200);
 await page.mouse.move(1,1);
 await page.screenshot({path:join(output,'07-worlds-hoth.png')});
 for(const id of ['galaxy','factions','archive','hangar']){
  await page.locator('#'+id).evaluate(el=>el.scrollIntoView({block:'start',behavior:'instant'}));
  await page.mouse.move(1,1);await page.screenshot({path:join(output,id+'.png')});
  if(id==='galaxy'){await page.locator('[data-system=tatooine]').click();await page.locator('#galaxy').evaluate(el=>el.scrollIntoView({block:'start',behavior:'instant'}));await page.screenshot({path:join(output,'galaxy-record.png')});await page.locator('#system-list').scrollIntoViewIfNeeded();await page.screenshot({path:join(output,'galaxy-index.png')});}
  if(id==='factions'){await page.locator('.faction-row').scrollIntoViewIfNeeded();await page.screenshot({path:join(output,'factions-index.png')});await page.locator('#tab-personnel').click();await page.locator('#factions').evaluate(el=>el.scrollIntoView({block:'start',behavior:'instant'}));await page.screenshot({path:join(output,'personnel.png')});await page.locator('#character-grid').scrollIntoViewIfNeeded();await page.screenshot({path:join(output,'personnel-records.png')});await page.locator('#character-search').fill('cartographer');await page.locator('.character-card').click();await page.screenshot({path:join(output,'personnel-dialog.png')});await page.locator('.dialog-close').click();}
  if(id==='archive'){await page.locator('#timeline-next').click();await page.waitForTimeout(500);await page.screenshot({path:join(output,'archive-active.png')});}
  if(id==='hangar'){await page.locator('[data-ship=courier]').click();await page.locator('#hangar').evaluate(el=>el.scrollIntoView({block:'start',behavior:'instant'}));await page.screenshot({path:join(output,'fleet-falcon.png')});await page.locator('[data-hotspot=drive]').click();await page.screenshot({path:join(output,'fleet-hotspot.png')});await page.locator('#ship-annotation').scrollIntoViewIfNeeded();await page.screenshot({path:join(output,'fleet-record.png')});await page.locator('#finale').evaluate(el=>el.scrollIntoView({block:'start',behavior:'instant'}));await page.screenshot({path:join(output,'finale.png')});await page.locator('.credits summary').click();await page.locator('.credits').scrollIntoViewIfNeeded();await page.screenshot({path:join(output,'credits.png')});}
 }
 expect(outside).toEqual([]);expect(errors).toEqual([]);
 await writeFile(join(output,'renderer.json'),JSON.stringify({renderer,viewport:page.viewportSize(),revision:process.env.GITHUB_SHA},null,2));
});
