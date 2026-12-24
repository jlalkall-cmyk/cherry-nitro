// Big pictures of the parts you build. Grey until the pieces go in.
const c = (x, y, r, f, more = '') => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}" ${more}/>`;
const r = (x, y, w, h, rx, f, more = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${f}" ${more}/>`;
const p = (d, f, more = '') => `<path d="${d}" fill="${f}" ${more}/>`;
const l = (d, s, w) => `<path d="${d}" fill="none" stroke="${s}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const heart = (x, y, s, f) => p(`M${x} ${y + s}C${x - s * 1.7} ${y - s * 0.1} ${x - s} ${y - s * 1.3} ${x} ${y - s * 0.45}C${x + s} ${y - s * 1.3} ${x + s * 1.7} ${y - s * 0.1} ${x} ${y + s}z`, f);
const spin = (n, f) => Array.from({ length: n }, (_, i) => `<g transform="rotate(${i * 360 / n} 54 66)">${f}</g>`).join('');

const ART = {
  turbo: p('M54 22h48a6 6 0 0 1 6 6v22a6 6 0 0 1-6 6H86z', '#c9326a') + r(100, 20, 10, 38, 4, '#ffd45e') + c(54, 66, 44, '#ff5c9d') + c(54, 66, 32, '#7a1250') + spin(8, p('M54 66Q46 48 56 36Q64 50 54 66z', '#ffd9ea')) + c(54, 66, 13, '#ffd45e') + heart(54, 67, 7, '#ff2f7e'),
  springs: [34, 86].map((x) => r(x - 20, 8, 40, 11, 5, '#cfe9ff') + l(`M${x - 13} 26L${x + 13} 36L${x - 13} 47L${x + 13} 58L${x - 13} 69L${x + 13} 80L${x - 13} 90`, '#2fc28c', 10) + r(x - 20, 96, 40, 11, 5, '#cfe9ff')).join('') + p('M40 112a10 10 0 0 1 4-19 16 16 0 0 1 30-3 11 11 0 0 1 8 22z', '#fff'),
  injector: r(44, 6, 32, 20, 6, '#ffd45e') + r(38, 26, 44, 46, 10, '#a868ff') + r(46, 34, 9, 30, 4, '#e3c9ff') + r(48, 72, 24, 22, 4, '#cfc6ee') + p('M52 94h16l-8 20z', '#6ff0ff') + r(82, 38, 26, 14, 5, '#7438c9') + l('M22 90l6 6M98 90l-6 6M20 72h8M100 72h-8', '#ffd45e', 5),
  gears: spin(8, r(47, 18, 14, 96, 4, '#ffb02e')) + c(54, 66, 37, '#ffb02e') + c(54, 66, 18, '#5c2f12') + heart(54, 67, 9, '#ffe3a0') + `<g transform="translate(47 -23) scale(.75)">${spin(8, r(47, 20, 14, 92, 4, '#ff7440'))}${c(54, 66, 35, '#ff7440')}${c(54, 66, 14, '#5c2f12')}</g>`,
  exhaust: ['#ff5c8f', '#ffb02e', '#ffe45e', '#4be39a', '#4aa8ff'].map((k, i) => l(`M10 ${30 + i * 9}H50Q66 ${30 + i * 9} 72 ${46 + i * 6}T104 ${62 + i * 5}`, k, 9)).join('') + `<ellipse cx="106" cy="72" rx="9" ry="21" fill="#e6e0f7"/><ellipse cx="107" cy="72" rx="5" ry="14" fill="#3a2a68"/>` + r(4, 22, 12, 54, 4, '#cfc6ee'),
  brakes: c(60, 60, 48, '#cfc6ee') + c(60, 60, 40, '#e9e4f8') + Array.from({ length: 12 }, (_, i) => c(60 + Math.cos(i * 0.5236) * 32, 60 + Math.sin(i * 0.5236) * 32, 3.6, '#8a7fb5')).join('') + c(60, 60, 20, '#8a7fb5') + c(60, 60, 11, '#ffd45e') + p('M84 14a56 56 0 0 1 27 72l-20-9a34 34 0 0 0-17-43z', '#ff2f7e') + heart(98, 50, 7, '#fff'),
  fuel: r(46, 6, 28, 14, 5, '#ffd45e') + p('M48 20h24v20q24 12 24 38a36 36 0 0 1-72 0q0-26 24-38z', '#bff6ff') + p('M29 66q16-9 31 0t31 0q5 12 0 24a34 34 0 0 1-62 0q-4-12 0-24z', '#ff5cb8') + c(48, 86, 5, '#fff') + c(70, 94, 4, '#fff') + c(66, 78, 3, '#ffd9f0') + p('M60 40l4 9 10 1-7 7 2 10-9-5-9 5 2-10-7-7 10-1z', '#ffe45e'),
  armour: p('M10 52q50-30 100 0v26q-50 22-100 0z', '#6fd6ff') + p('M10 52q50-30 100 0l-14 12q-36-18-72 0z', '#d5f6ff') + p('M10 78l16-14M110 78L94 64', '#fff', 'stroke="#fff" stroke-width="3"') + p('M44 70l8-10h16l8 10-16 20z', '#fff') + l('M44 70h32M52 60l8 30 8-30', '#7cc9ff', 2.5) + c(22, 70, 6, '#ffd45e') + c(98, 70, 6, '#ffd45e'),
};
export const partArt = (id, cls = '') => `<svg class="partart ${cls}" viewBox="0 0 120 120" aria-hidden="true">${ART[id]}</svg>`;
