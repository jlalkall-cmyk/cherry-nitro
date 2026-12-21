// Draws assets/icon.png from the game itself: node tools/icon.mjs (after a build)
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
const { chromium } = createRequire(process.env.PLAYWRIGHT_FROM || import.meta.url)('playwright');
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), page = await b.newPage({ viewport: { width: 360, height: 360 } });
await page.goto(pathToFileURL('docs/index.html').href); await page.waitForSelector('.logo'); await page.addStyleTag({ content: '#ui{display:none!important}' });
await page.evaluate(() => { const w = window.cherryNitro.world; w.lens.auto = false; w.setCar('car', { car: 'cherry', paint: '#ff2f7e', topper: 'cat', rims: '#ffffff', glow: '#ff2f8e', name: 'CHERRY' }); w.t = 0.45; w.camera.zoom = 1.5; });
await page.waitForTimeout(400); await page.screenshot({ path: 'assets/icon.png', clip: { x: 90, y: 90, width: 180, height: 180 } }); await b.close();
