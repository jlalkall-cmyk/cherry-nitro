// Plays the built game in a real browser and saves pictures to shots/. Usage: node test/play.mjs [chromium|webkit]
import fs from 'node:fs';
import { createRequire } from 'node:module';
import '../tools/serve.js';

const require = createRequire(process.env.PLAYWRIGHT_FROM || import.meta.url);
const pw = require('playwright'), engine = process.argv[2] || 'chromium';
fs.mkdirSync('shots', { recursive: true });
const browser = await pw[engine].launch(engine === 'chromium' ? { args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] } : {});
const errors = [], check = (ok, what) => { if (!ok) errors.push('CHECK: ' + what); };
const OLD = { name: 'Cherry', level: 30, stars: Object.fromEntries(Array.from({ length: 30 }, (_, n) => [n, 2 + (n % 2)])), coins: 640, car: 'nova', cars: ['cherry', 'peachy', 'minty', 'taro', 'nova'], pet: 'boba', tyres: 'grip', muted: false, tips: { turn: 1, slide: 1, tow: 1, boost: 1 }, losses: {}, upgrades: { engine: 6, tyres: 5, nitro: 4, gearbox: 3, bumper: 3 }, parts: { turbo: 3, springs: 2, injector: 2, gears: 2 }, style: { paint: '', vinyl: 'hearts', rims: '#ff5c9d', glow: '#ff2f8e', topper: 'cat', spoiler: '' } };
async function open(w, h, save) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: true, isMobile: true, deviceScaleFactor: 1 }), page = await ctx.newPage();
  if (save) await ctx.addInitScript((s) => { if (!localStorage.getItem('cherry-nitro-1')) localStorage.setItem('cherry-nitro-1', s); }, JSON.stringify(save));
  page.on('pageerror', (e) => errors.push(String(e))); page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto(`http://127.0.0.1:${process.env.PORT || 8090}/`); await page.waitForSelector('.logo', { timeout: 60000 }).catch(async (e) => { console.log('stuck page says:', await Promise.race([page.evaluate(() => document.readyState + ' | ' + document.querySelector('#ui')?.innerText + ' | gl ' + !!document.createElement('canvas').getContext('webgl2')), new Promise((r) => setTimeout(() => r('no answer'), 5000))]), errors); throw e; }); await page.evaluate(() => { window.cherryNitro.world.lens.auto = false; });
  return page;
}
const shot = async (page, name) => { await page.waitForTimeout(450); await page.screenshot({ path: `shots/${engine}-${name}.png` }); };
const wide = (page) => page.evaluate(() => [...document.querySelectorAll('#ui *')].filter((e) => { const r = e.getBoundingClientRect(); return r.width && r.right > innerWidth + 2 && !e.closest('.tabs') && !e.closest('svg'); }).slice(0, 3).map((e) => e.className || e.tagName));
async function moment(page, level, seconds, name, extra = '') {
  await page.evaluate((n) => window.cherryNitro.play(n), level); await page.waitForTimeout(150);
  await page.evaluate(({ seconds, extra }) => {
    const c = window.cherryNitro, t = c.trip, r = t.race; t.count = 0;
    for (let i = 0; i < seconds * 60 && !r.done; i++) { if (i % 5 === 0) c.autopilot(r, 0.8); r.step(1 / 60); r.events.length = 0; }
    if (extra === 'corner') for (let i = 0; i < 1500 && !(r.me.drift > 0.5); i++) { if (i % 5 === 0) c.autopilot(r, 1); r.step(1 / 60); r.events.length = 0; }
    c.world.view = r.me.travel; r.step = () => {};
  }, { seconds, extra });
  await page.waitForTimeout(500); await shot(page, name);
  const info = await page.evaluate(() => { const c = window.cherryNitro, i = c.world.renderer.info.render, l = c.world.lens, was = l.level; l.level = 3; l.size(); l.draw(); const out = [i.calls, i.triangles]; l.level = was; l.size(); const t = c.trip; t.dispose(); t.onQuit(); return out; });
  console.log(name, 'calls', info[0], 'triangles', info[1]);
}
/** Drive the rest of the level with the robot, through the real loop and results screen. */
async function finish(page, n, name) {
  await page.evaluate((n) => { const c = window.cherryNitro; c.play(n); const t = c.trip, r = t.race; t.count = 0; for (let i = 0; i < 60 * 250 && !r.done && r.me.s < r.goal - 25; i++) { if (i % 5 === 0) c.autopilot(r, 0.9); r.step(1 / 60); r.events = r.events.filter((e) => e.type === 'out'); } }, n);
  await page.waitForSelector('#ui.result', { timeout: 60000 }); await page.waitForTimeout(1300); await shot(page, name);
}
const S = (page, k) => page.evaluate((k) => JSON.parse(JSON.stringify(window.cherryNitro.save[k])), k);

// An old save, like the one already on a phone.
const p = await open(390, 844, OLD);
await shot(p, '01-title'); await p.click('[data-do=home]'); await shot(p, '02-present');
if (await p.$('[data-do=unwrap]')) { await p.click('[data-do=unwrap]'); await shot(p, '03-unwrapped'); await p.click('.sheet [data-do=home]'); }
await shot(p, '04-news'); check(await p.$('.news'), 'what is new shows once'); await p.click('.news ~ [data-do=closeSheet]');
await p.click('.nav [data-do=home]'); await shot(p, '05-invite'); await p.click('[data-do=cup]'); await shot(p, '06-cup'); check((await S(p, 'level')) === 30, 'level kept');
await p.click('.nav [data-do=home]'); await p.waitForTimeout(100); for (let i = 0; i < 3 && await p.$('.sheet-wrap'); i++) { await p.click('.sheet [data-do=closeSheet]'); await p.click('.nav [data-do=home]'); }
await shot(p, '07-home'); check(!(await wide(p)).length, 'home too wide: ' + await wide(p));
await p.click('[data-do=gift]'); await shot(p, '08-gift'); check((await S(p, 'coins')) >= 700, 'gift paid'); await p.click('.sheet .big');
for (const [id, n] of [['map', '09-map'], ['rivals', '10-rivals'], ['me', '11-me']]) { await p.click(`.nav [data-do=${id}]`); await shot(p, n); const w = await wide(p); check(!w.length, id + ' too wide: ' + w); }
const before = await S(p, 'coins'); await p.click('[data-do=claim]'); check((await S(p, 'coins')) > before, 'sticker pays'); await shot(p, '12-claimed');
await p.evaluate(() => { document.querySelector('#ui').scrollTop = 900; }); await shot(p, '12b-me-more');
await p.evaluate(() => { window.cherryNitro.save.coins = 9000; });
for (const t of ['tune', 'parts', 'gadgets', 'style', 'cars', 'pets']) { await p.evaluate((k) => window.cherryNitro.garage(k), t); await shot(p, '13-' + t); const w = await wide(p); check(!w.length, t + ' too wide: ' + w); }
await p.evaluate(() => window.cherryNitro.garage('gadgets')); await p.click('[data-arg=ribbon]'); await p.click('[data-arg=magnet]'); check((await S(p, 'wearing')).length === 2, 'two gadgets on');
await p.evaluate(() => window.cherryNitro.garage('style')); await p.click('[data-slot=vinyl][data-arg=cherries]'); await shot(p, '14-trying'); await p.click('[data-do=buyLook]'); check((await S(p, 'style')).vinyl === 'cherries', 'look bought');
await p.evaluate(() => window.cherryNitro.garage('parts')); await p.click('[data-do=kit][data-arg=springs]'); await p.waitForSelector('.bench'); await shot(p, '15-build');
const tap = () => p.evaluate(() => { const free = [...document.querySelectorAll('.piece:not(.under):not(.flying)')], tray = [...document.querySelectorAll('.shelf span')].map((s) => s.innerHTML).filter(Boolean), have = (f) => tray.filter((t) => t === f.innerHTML).length, near = (f) => free.filter((q) => q.innerHTML === f.innerHTML).length; free.sort((a, b) => (have(b) * 3 + near(b)) - (have(a) * 3 + near(a)))[0]?.click(); });
for (let i = 0; i < 200 && await p.$('.bench'); i++) { if (await p.$('.bench .sheet')) { await p.click('[data-b=again]'); } if (await p.$('.making.built')) { await p.waitForTimeout(300); continue; } await tap(); await p.waitForTimeout(260); if (i === 14) await shot(p, '16-build-mid'); }
await p.waitForTimeout(1200); await shot(p, '17-built'); check((await S(p, 'parts')).springs === 3, 'part gained a star');
await p.evaluate(() => { window.cherryNitro.home(); window.cherryNitro.prep(30); }); await shot(p, '18-prep');
await finish(p, 30, '19-result'); check((await S(p, 'level')) === 31, 'level went up'); await p.evaluate(() => { document.querySelector('.result .sheet').scrollTop = 900; }); await shot(p, '20-result-more');
await p.evaluate(() => { window.cherryNitro.save.versus.ruby = { w: 7, l: 2, got: 1 }; window.cherryNitro.rivals(); }); await p.click('.slip'); await shot(p, '21-slip'); await p.click('.sheet [data-do=play]'); await p.waitForTimeout(300); await p.evaluate(() => { const t = window.cherryNitro.trip; t.dispose(); t.onQuit(); });
await finish(p, -10, '22-slip-won'); check((await S(p, 'cars')).includes('ruby-own'), 'won the rival car');
await finish(p, -100, '23-cup-race'); check((await S(p, 'cups')).bunny.cash > 100, 'cup money'); await p.click('.result [data-do=cup]'); await shot(p, '24-cup-after');
await finish(p, -1, '25-daily'); await p.evaluate(() => window.cherryNitro.home()); await shot(p, '26-home-later');
await p.evaluate(() => { window.cherryNitro.save.level = 47; });
await moment(p, 0, 1.4, '30-grid'); await moment(p, 24, 9, '31-candy'); await moment(p, 25, 8, '32-drift', 'corner'); await moment(p, 27, 14, '33-knockout'); await moment(p, 31, 9, '34-fairy'); await moment(p, 36, 9, '35-cove'); await moment(p, 45, 12, '36-cloud', 'corner'); await moment(p, 9, 10, '37-neon-rain');
await p.evaluate(() => { window.cherryNitro.world.festive = false; }); await moment(p, 3, 8, '38-no-xmas'); await moment(p, 18, 9, '39-star');

await p.evaluate(() => { window.cherryNitro.save.level = 250; window.cherryNitro.map(); }); await shot(p, '60-map-late');
for (const [n, name] of [[51, '61-moon'], [48, '62-moon-neon'], [97, '63-dawn'], [111, '64-dawn-candy'], [145, '65-bloom'], [168, '66-bloom-b'], [193, '67-dark'], [216, '68-dark-b']]) await moment(p, n, 9, name);
await p.context().close();
// A brand new player: the first race starts, and dragging right steers right.
const q = await open(390, 844); await q.click('[data-do=home]'); await q.waitForTimeout(200);
if (await q.$('[data-do=unwrap]')) { await q.click('[data-do=unwrap]'); await q.click('.sheet [data-do=home]'); }
await shot(q, '40-new-home'); await q.click('.hub [data-do=prep]'); await shot(q, '41-new-prep'); await q.click('[data-do=play]');
await q.evaluate(() => { const l = window.cherryNitro.world.lens; l.level = 3; l.size(); });
await q.waitForFunction(() => window.cherryNitro.trip.race.time > 2, null, { timeout: 90000 }); const a = await q.evaluate(() => window.cherryNitro.trip.race.me.off);
await q.mouse.move(195, 600); await q.mouse.down(); await q.mouse.move(290, 600, { steps: 8 }); await q.waitForTimeout(500); const b = await q.evaluate(() => window.cherryNitro.trip.race.me.off); await q.mouse.up(); check(b > a + 0.4, `steering ${a} to ${b}`);
await q.click('[data-h=pause]'); await q.click('[data-h=quit]'); await q.waitForSelector('#ui.home');

await q.context().close();
const w = await open(844, 390, OLD); await w.evaluate(() => { const s = window.cherryNitro.save; s.news = 2; s.presents.xmas2026 = 1; for (const c of ['bunny', 'tea']) s.cups[c] = { race: 1, cash: 200, tier: 0, up: { engine: 0, tyres: 0, nitro: 0, gearbox: 0 }, stars: [3], won: 0 }; window.cherryNitro.home(); });
await shot(w, '50-wide-home'); await w.evaluate(() => window.cherryNitro.garage('parts')); await shot(w, '51-wide-parts'); await moment(w, 33, 10, '52-wide-race', 'corner'); await w.evaluate(() => window.cherryNitro.play(34)); await shot(w, '53-wide-build');
await browser.close();
console.log(errors.length ? 'ERRORS\n' + [...new Set(errors)].join('\n') : `${engine}: no errors`);
process.exit(errors.length ? 1 : 0);
