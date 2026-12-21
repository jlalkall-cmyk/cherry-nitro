// Plays the built game in a real browser and saves pictures to shots/. Usage: node test/play.mjs [chromium|webkit]
import fs from 'node:fs';
import { createRequire } from 'node:module';
import '../tools/serve.js';
import { autopilot } from '../src/sim.js';
import { ROAD } from '../src/data.js';

const require = createRequire(process.env.PLAYWRIGHT_FROM || import.meta.url);
const pw = require('playwright'), engine = process.argv[2] || 'chromium';
fs.mkdirSync('shots', { recursive: true });
const browser = await pw[engine].launch(engine === 'chromium' ? { args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] } : {});
const errors = [];
async function open(w, h) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: true, isMobile: engine !== 'firefox', deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => errors.push(String(e))); page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto(`http://127.0.0.1:${process.env.PORT || 8090}/`);
  await page.waitForSelector('.logo'); await page.evaluate(() => { window.cherryNitro.world.lens.auto = false; });
  return page;
}
const shot = (page, name) => page.screenshot({ path: `shots/${engine}-${name}.png` });
const put = (page, s) => page.evaluate((v) => { Object.assign(window.cherryNitro.save, v); }, s);

/** Jump to a moment of a level by stepping the real rules with the robot driver, then draw it. */
async function moment(page, level, seconds, name, extra = '') {
  await page.evaluate(({ level }) => { window.cherryNitro.play(level); }, { level });
  await page.waitForTimeout(150);
  await page.evaluate(({ src, seconds, extra, lanes }) => {
    const ROAD = { lanes }, autopilot = new Function('ROAD', `return ${src}`)(ROAD); // same robot as the tests
    const t = window.cherryNitro.trip; t.count = 0;
    for (let i = 0; i < seconds * 60 && !t.run.done; i++) { if (i % 6 === 0) autopilot(t.run, 0.7); t.run.step(1 / 60); t.run.events.length = 0; }
    if (extra === 'nitro') { t.run.nitro = 100; t.run.boost = 0; t.run.fireNitro(); }
    if (extra === 'near') t.run.gap = 7;
    if (extra === 'rival') t.run.rival.z = t.run.z + 11;
  }, { src: autopilot.toString(), seconds, extra, lanes: ROAD.lanes });
  await page.waitForTimeout(700);
  await shot(page, name);
  await page.evaluate(() => { const t = window.cherryNitro.trip; if (t) { t.dispose(); t.onQuit(); } });
}

const page = await open(390, 844);
await page.waitForTimeout(500); await shot(page, '01-title');
await page.fill('#name', 'Cherry'); await page.click('[data-do=map]'); await page.waitForTimeout(200); await shot(page, '02-map');
await page.click('.dock [data-do=prep]'); await page.waitForTimeout(400); await shot(page, '03-prep');
await page.click('[data-do=route][data-arg=shortcut]'); await page.click('[data-do=play]');
await page.evaluate(() => { const l = window.cherryNitro.world.lens; l.level = 3; l.size(); }); // plain drawing, so the test computer keeps up
await page.waitForFunction(() => window.cherryNitro.trip.run.time > 1.5, null, { timeout: 60000 });
const before = await page.evaluate(() => window.cherryNitro.trip.run.x);
await page.mouse.move(195, 600); await page.mouse.down(); await page.mouse.move(290, 600, { steps: 8 }); await page.mouse.up(); await page.waitForTimeout(1500);
const after = await page.evaluate(() => window.cherryNitro.trip.run.x);
if (!(after > before + 0.8)) errors.push(`dragging right did not steer right: ${before} to ${after}`);
await shot(page, '04-first-drive');
await page.click('[data-h=pause]'); await page.waitForTimeout(300); await shot(page, '05-pause'); await page.click('[data-h=quit]');
console.log('one frame', JSON.stringify(await page.evaluate(async () => { window.cherryNitro.play(6); await new Promise((r) => setTimeout(r, 1500)); const c = window.cherryNitro, r = c.world.renderer.info.render, out = { calls: r.calls, triangles: r.triangles }; c.trip.dispose(); c.trip.onQuit(); c.world.lens.level = 0; c.world.lens.size(); return out; })));

await put(page, { level: 23, coins: 900, tips: { steer: 1, fuel: 1, near: 1, nitro: 1 }, upgrades: { engine: 5, tyres: 4, nitro: 4, tank: 4, bumper: 4 } });
await page.evaluate(() => { const s = window.cherryNitro.save; for (let i = 0; i < 23; i++) s.stars[i] = 3; s.cars = ['cherry', 'peachy', 'minty', 'taro']; Object.assign(s.style, { topper: 'cat', vinyl: 'hearts', rims: '#ff5c9d' }); });
await moment(page, 1, 9, '06-blossom'); await moment(page, 7, 16, '07-neon-rain'); await moment(page, 6, 12, '08-neon-nitro', 'nitro');
await moment(page, 13, 14, '09-bay'); await moment(page, 21, 14, '10-star'); await moment(page, 2, 10, '11-chase', 'near'); await moment(page, 11, 8, '12-race', 'rival');
for (const t of ['tune', 'style', 'cars']) { await page.evaluate((k) => window.cherryNitro.garage(k), t); await page.waitForTimeout(300); await shot(page, '13-garage-' + t); }

// Solve one garage puzzle by tapping, the way a finger would.
await page.evaluate(() => window.cherryNitro.play(10)); await page.waitForTimeout(300); await shot(page, '14-puzzle');
for (let i = 0; i < 90 && await page.$('.bench') && !(await page.$('.bench .sheet')); i++) {
  await page.evaluate(() => {
    const want = [...document.querySelectorAll('.toolbox:not(.empty)')].map((b) => getComputedStyle(b).getPropertyValue('--c').trim());
    const free = [...document.querySelectorAll('.piece:not(.under):not(.flying)')];
    (free.find((f) => want.some((c) => f.innerHTML.includes(`fill="${c}"`))) || free[0])?.click();
  });
  await page.waitForTimeout(330);
  if (i === 8) await shot(page, '15-puzzle-mid');
}
await page.waitForTimeout(1600); await shot(page, '16-puzzle-end');

// A whole level, start to finish, through the real loop and results screen.
await page.evaluate(() => window.cherryNitro.play(0)); await page.waitForTimeout(200);
await page.evaluate(() => { const t = window.cherryNitro.trip; t.count = 0; t.run.z = t.run.length - 60; t.run.traffic = []; t.run.fuel = 30; });
await page.waitForSelector('#ui.result', { timeout: 30000 }); await page.waitForTimeout(1500); await shot(page, '17-result');

const wide = await open(844, 390);
await wide.waitForTimeout(400); await shot(wide, '20-wide-title');
await put(wide, { level: 12, tips: { steer: 1, fuel: 1, near: 1, nitro: 1 } });
await moment(wide, 7, 12, '21-wide-drive');
await wide.evaluate(() => window.cherryNitro.garage('tune')); await wide.waitForTimeout(300); await shot(wide, '22-wide-garage');
await wide.evaluate(() => window.cherryNitro.play(4)); await wide.waitForTimeout(300); await shot(wide, '23-wide-puzzle');
await browser.close();
console.log(errors.length ? 'ERRORS\n' + [...new Set(errors)].join('\n') : `${engine}: no errors`);
process.exit(errors.length ? 1 : 0);
