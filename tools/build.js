// Packs the whole game into one file: docs/index.html.
import fs from 'node:fs';
import { build } from 'esbuild';

const b64 = (f) => fs.readFileSync(f).toString('base64');
const js = (await build({ entryPoints: ['src/main.js'], bundle: true, minify: true, format: 'iife', target: 'safari16', write: false, legalComments: 'none' })).outputFiles[0].text;
const css = (await build({ entryPoints: ['src/style.css'], minify: true, target: 'safari16', write: false })).outputFiles[0].text;
const font = `@font-face{font-family:"Lilita One";font-display:swap;src:url(data:font/ttf;base64,${b64('assets/lilita_one.ttf')})}`;
const icon = '<link rel="apple-touch-icon" href="icon.png"><link rel="icon" href="icon.png"><link rel="manifest" href="manifest.webmanifest">';
const html = fs.readFileSync('src/index.html', 'utf8')
  .replace('<!--ICON-->', () => icon)
  .replace('/*CSS*/', () => font + css)
  .replace('/*JS*/', () => js.replace(/<\/script/gi, '<\\/script'));
fs.mkdirSync('docs', { recursive: true });
fs.writeFileSync('docs/index.html', html);
fs.copyFileSync('assets/icon.png', 'docs/icon.png');
fs.writeFileSync('docs/manifest.webmanifest', JSON.stringify({ name: 'Cherry Nitro', short_name: 'Cherry Nitro', start_url: './', display: 'standalone', background_color: '#1b1140', theme_color: '#1b1140', icons: [{ src: 'icon.png', sizes: '180x180', type: 'image/png' }] }));
fs.writeFileSync('docs/.nojekyll', '');
console.log('docs/index.html', Math.round(html.length / 1024), 'KB');
