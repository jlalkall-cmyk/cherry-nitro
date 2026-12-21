// Puts several screenshots side by side: node tools/sheet.js out.png a.png b.png ...
import fs from 'node:fs';
import { PNG } from 'pngjs';
const [out, ...files] = process.argv.slice(2), pics = files.map((f) => PNG.sync.read(fs.readFileSync(f)));
const W = pics.reduce((a, p) => a + p.width + 8, 0), H = Math.max(...pics.map((p) => p.height)), png = new PNG({ width: W, height: H });
let x = 0; for (const p of pics) { PNG.bitblt(p, png, 0, 0, p.width, p.height, x, 0); x += p.width + 8; }
fs.writeFileSync(out, PNG.sync.write(png));
