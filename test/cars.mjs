// Close-up pictures of every car and look: node test/cars.mjs
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
const { chromium } = createRequire(process.env.PLAYWRIGHT_FROM || import.meta.url)('playwright');
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), page = await b.newPage({ viewport: { width: 640, height: 400 } });
page.on('pageerror', (e) => console.log('ERROR', e));
await page.goto(pathToFileURL('docs/index.html').href); await page.waitForSelector('.logo'); await page.addStyleTag({ content: '#ui{display:none!important}' });
const looks = [['cherry', 'hearts', '#ff5c9d', '', 'lashes', '', 2.6], ['peachy', 'flames', '#17141d', '#f4eef6', 'cat', '', 0.6], ['minty', 'blossom', '#ffffff', '#ff9cc4', 'bow', 'heart', 0.5], ['taro', 'leopard', '#e0a526', '#f4eef6', 'crown', '', 2.4], ['nova', 'butterfly', '#a06bff', '', 'bunny', 'angel', 0.6], ['cherry', 'swoosh', '', '#16121f', 'lashes', '', 0.05]];
for (const [i, [car, vinyl, rims, paint, topper, spoiler, turn]] of looks.entries()) {
  await page.evaluate(({ car, vinyl, rims, paint, topper, spoiler, turn }) => { const w = window.cherryNitro.world; w.lens.auto = false; w.setCar('car', { car, vinyl, rims, paint, topper, spoiler, glow: '#ff2f8e', name: 'CHERRY' }); w.t = (turn - 2.7) / 0.35; w.camera.zoom = 1.5; }, { car, vinyl, rims, paint, topper, spoiler, turn });
  await page.waitForTimeout(500); await page.screenshot({ path: `shots/car-${i}.png` });
}
await b.close();
