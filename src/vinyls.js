// Vinyls: one picture per design. The top half wraps the sides (nose on the left), the bottom half lies on the bonnet and roof.
import * as THREE from 'three';

const W = 1024, H = 256;
const heart = (x, px, py, s, a = 0) => { x.save(); x.translate(px, py); x.rotate(a); x.beginPath(); x.moveTo(0, s * 0.9); x.bezierCurveTo(-s * 1.5, -s * 0.1, -s * 0.95, -s * 1.15, 0, -s * 0.45); x.bezierCurveTo(s * 0.95, -s * 1.15, s * 1.5, -s * 0.1, 0, s * 0.9); x.fill(); x.restore(); };
const flower = (x, px, py, s, c, mid) => {
  x.save(); x.translate(px, py);
  for (let i = 0; i < 5; i++) { x.rotate(Math.PI * 0.4); x.fillStyle = c; x.beginPath(); x.moveTo(0, 0); x.bezierCurveTo(-s * 0.75, -s * 0.5, -s * 0.45, -s * 1.15, 0, -s * 0.85); x.bezierCurveTo(s * 0.45, -s * 1.15, s * 0.75, -s * 0.5, 0, 0); x.fill(); }
  x.fillStyle = mid; x.beginPath(); x.arc(0, 0, s * 0.22, 0, 7); x.fill(); x.restore();
};
const butterfly = (x, px, py, s, a, c, edge) => {
  x.save(); x.translate(px, py); x.rotate(a);
  for (const k of [-1, 1]) {
    x.fillStyle = edge; x.beginPath(); x.ellipse(k * s * 0.55, -s * 0.35, s * 0.62, s * 0.42, k * -0.6, 0, 7); x.fill(); x.beginPath(); x.ellipse(k * s * 0.42, s * 0.35, s * 0.42, s * 0.32, k * 0.7, 0, 7); x.fill();
    x.fillStyle = c; x.beginPath(); x.ellipse(k * s * 0.55, -s * 0.35, s * 0.46, s * 0.28, k * -0.6, 0, 7); x.fill(); x.beginPath(); x.ellipse(k * s * 0.42, s * 0.35, s * 0.29, s * 0.2, k * 0.7, 0, 7); x.fill();
  }
  x.fillStyle = edge; x.beginPath(); x.ellipse(0, 0, s * 0.09, s * 0.55, 0, 0, 7); x.fill(); x.restore();
};

const star = (x, px, py, s, a, c) => { x.save(); x.translate(px, py); x.rotate(a); x.fillStyle = c; x.beginPath(); for (let i = 0; i < 10; i++) { const r = i % 2 ? s * 0.45 : s, t = i * Math.PI / 5; x.lineTo(Math.sin(t) * r, -Math.cos(t) * r); } x.fill(); x.restore(); };
const ART = {
  stars(x) { let seed = 9; const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 60; i++) { const u = Math.pow(r(), 0.55); star(x, 40 + u * 960, 16 + r() * 226, 5 + u * 22 * (0.4 + r() * 0.7), r() * 6, ['#ffffff', '#ffe45e', '#8ff0ff'][i % 3]); } },
  cherries(x, side) {
    for (const [px, py, s] of [[930, 120, 30], [800, 70, 22], [780, 190, 25], [640, 120, 22], [510, 190, 18], [490, 70, 16], [370, 130, 14], [260, 80, 11], [240, 185, 11]]) {
      const y = side ? py : 256 - py; x.strokeStyle = '#2f7d4a'; x.lineWidth = s * 0.2; x.lineCap = 'round'; x.beginPath(); x.moveTo(px - s * 0.8, y); x.quadraticCurveTo(px - s * 0.4, y - s, px + s * 0.3, y - s * 1.5); x.lineTo(px + s * 0.9, y + s * 0.2); x.stroke();
      for (const [ox, oy] of [[-0.8, 0.3], [0.9, 0.5]]) { x.fillStyle = '#d4103f'; x.beginPath(); x.arc(px + ox * s, y + oy * s, s * 0.72, 0, 7); x.fill(); x.fillStyle = '#ffd0dc'; x.beginPath(); x.arc(px + ox * s - s * 0.22, y + oy * s - s * 0.24, s * 0.17, 0, 7); x.fill(); }
      x.fillStyle = '#4bc06d'; x.beginPath(); x.ellipse(px + s * 0.85, y - s * 1.45, s * 0.55, s * 0.26, 0.4, 0, 7); x.fill();
    }
  },
  candy(x) { x.save(); x.transform(1, 0, -0.6, 1, 0, 0); for (let i = 0; i < 14; i++) { x.fillStyle = i % 2 ? '#ffffff' : '#ff2f7e'; x.globalAlpha = Math.min(1, 0.1 + i / 8); x.fillRect(260 + i * 68, 0, i % 2 ? 24 : 34, 256); } x.restore(); },
  hearts(x, side) {
    let seed = 5; const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 46; i++) { const u = Math.pow(r(), 0.6), s = 7 + u * 25 * (0.5 + r() * 0.6); x.fillStyle = ['#ffffff', '#ff2f7e', '#ffc2da'][i % 3]; x.globalAlpha = 0.95; heart(x, 60 + u * 930, 30 + r() * 200, side ? s : s * 0.8, side ? (r() - 0.5) * 0.7 : Math.PI / 2 + (r() - 0.5) * 0.6); }
  },
  blossom(x, side) {
    x.strokeStyle = '#3a1238'; x.lineCap = 'round'; x.lineWidth = 9; x.beginPath(); x.moveTo(1010, side ? 210 : 40); x.bezierCurveTo(780, side ? 190 : 60, 640, side ? 90 : 190, 330, side ? 120 : 150); x.stroke();
    x.lineWidth = 5; x.beginPath(); x.moveTo(760, side ? 160 : 105); x.quadraticCurveTo(680, 60, 560, 45); x.moveTo(560, side ? 112 : 170); x.quadraticCurveTo(480, 170, 420, 205); x.stroke();
    for (const [px, py, s] of [[960, 190, 46], [880, 130, 38], [800, 190, 34], [700, 110, 42], [610, 50, 32], [560, 130, 34], [450, 115, 28], [430, 200, 24], [345, 122, 22], [930, 70, 26]]) flower(x, px, side ? py : 256 - py, s, s % 4 ? '#ffd3e4' : '#ffffff', '#ff3f86');
    for (const [px, py] of [[290, 60], [230, 170], [170, 100], [380, 40], [500, 220]]) { x.fillStyle = '#ffd3e4'; x.beginPath(); x.ellipse(px, py, 13, 7, px, 0, 7); x.fill(); }
  },
  flames(x, side) {
    const lick = (col, k) => {
      x.fillStyle = col; x.beginPath(); x.moveTo(0, side ? 40 + k * 14 : 20 + k * 14);
      const tips = side ? [[560, 34], [760, 92], [620, 150], [420, 205]] : [[430, 34], [620, 86], [620, 170], [430, 222]];
      let py = side ? 40 + k * 14 : 20 + k * 14;
      for (const [tx, ty] of tips) { const len = tx - k * 95; x.bezierCurveTo(len * 0.5, py - 12, len * 0.7, ty + 18, len, ty); const back = Math.min(236 - k * 14, ty + 34); x.bezierCurveTo(len * 0.62, ty + 26, len * 0.36, ty + 8, len * 0.3, back); py = back; }
      x.lineTo(0, 236 - k * 14); x.fill();
    };
    lick('#ff2f7e', 0); lick('#ff8a3d', 1); lick('#ffe07a', 2);
  },
  leopard(x) {
    let seed = 11; const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let gx = 0; gx < 19; gx++) for (let gy = 0; gy < 5; gy++) {
      const u = gx / 18; if (r() > 0.25 + u) continue;
      const px = 40 + gx * 53 + (r() - 0.5) * 24, py = 26 + gy * 51 + (r() - 0.5) * 20, s = 11 + u * 11, a = r() * 6;
      x.fillStyle = '#ff7fb2'; x.beginPath(); x.ellipse(px, py, s * 0.8, s * 0.6, a, 0, 7); x.fill();
      x.strokeStyle = '#1f0f2e'; x.lineCap = 'round'; x.lineWidth = s * 0.42; for (const [b, l] of [[0, 1.5], [2.1, 1.3], [4.1, 1.5]]) { x.beginPath(); x.ellipse(px, py, s, s * 0.8, a, b, b + l); x.stroke(); }
    }
  },
  butterfly(x, side) {
    for (const [px, py, s, a] of [[900, 105, 88, 0.35], [690, 165, 58, -0.4], [560, 75, 44, 0.5], [440, 165, 34, -0.2], [330, 90, 25, 0.4], [240, 160, 18, -0.4]]) butterfly(x, px, side ? py : 256 - py, s, side ? a : a + 1.57, ['#8ff0ff', '#ff8fc4', '#d9b3ff'][s % 3], '#20123c');
  },
  swoosh(x, side) {
    const cut = (c, o) => { x.fillStyle = c; x.beginPath(); if (side) { x.moveTo(120 + o * 2, 150 + o * 0.4); x.bezierCurveTo(380, 190 + o, 640, 185 + o, 1024, 40 + o * 1.6); x.lineTo(1024, 92 + o * 1.6); x.bezierCurveTo(700, 220 + o, 420, 214 + o, 120 + o * 2, 150 + o * 0.4); } else x.rect(0, 128 + o * 1.8 - 11, 1024, 22); x.fill(); };
    if (side) { cut('#ffffff', 0); cut('#ff2f7e', 34); cut('#20123c', -34); } else { cut('#ffffff', -14); cut('#ff2f7e', 0); cut('#ffffff', 14); }
  },
};

const cache = {};
export function vinyl(name) {
  if (!ART[name]) return null;
  if (cache[name]) return cache[name];
  const c = document.createElement('canvas'); c.width = W; c.height = H * 2;
  const x = c.getContext('2d');
  for (const side of [true, false]) { x.save(); x.beginPath(); x.rect(0, side ? 0 : H, W, H); x.clip(); x.translate(0, side ? 0 : H); ART[name](x, side); x.restore(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return (cache[name] = t);
}
