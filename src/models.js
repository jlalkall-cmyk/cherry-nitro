// Shapes: the Kenney scenery and the props built from simple pieces. Cars live in car.js.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import KENNEY from './kenney.json';

export const bytes = (b64) => Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
export function kenney(name) {
  const m = KENNEY[name], g = new THREE.BufferGeometry();
  const p = new Int16Array(bytes(m.p).buffer), n = new Int8Array(bytes(m.n).buffer), c = bytes(m.c);
  const col = new Float32Array(c.length), t = new THREE.Color();
  for (let i = 0; i < c.length; i += 3) t.setRGB(c[i] / 255, c[i + 1] / 255, c[i + 2] / 255, THREE.SRGBColorSpace).toArray(col, i);
  g.setAttribute('position', new THREE.BufferAttribute(Float32Array.from(p, (v) => v * m.s), 3));
  g.setAttribute('normal', new THREE.BufferAttribute(Float32Array.from(n, (v) => v / 127), 3));
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.setIndex(new THREE.BufferAttribute(new Uint16Array(bytes(m.i).buffer), 1));
  return g;
}

/** Swap the greens in a Kenney model for a theme's leaves and lawn. */
export function reseason(geo, leaf, lawn, windows = null) {
  const c = geo.attributes.color, p = geo.attributes.position, t = new THREE.Color(), hsl = {};
  const L = new THREE.Color(leaf), G = new THREE.Color(lawn), W = windows && new THREE.Color(windows).multiplyScalar(4.5);
  for (let i = 0; i < c.count; i++) {
    t.fromBufferAttribute(c, i).getHSL(hsl);
    if (W && hsl.l < 0.12 && hsl.s < 0.3 && p.getY(i) > 0.08) { c.setXYZ(i, W.r, W.g, W.b); continue; } // the dark glass, lit from inside
    if (hsl.h < 0.2 || hsl.h > 0.52 || hsl.s < 0.15) continue;
    if (p.getY(i) < 0.045) t.copy(G); else t.copy(L).multiplyScalar(0.65 + hsl.l * 1.3);
    c.setXYZ(i, t.r, t.g, t.b);
  }
  return geo;
}

function painted(geo, color, x = 0, y = 0, z = 0) {
  const g = geo.index ? geo.toNonIndexed() : geo, c = new THREE.Color(color), n = g.attributes.position.count;
  const a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) c.toArray(a, i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(a, 3));
  g.deleteAttribute('uv');
  return g.translate(x, y, z);
}
const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);

export function heartShape(s = 1) {
  const h = new THREE.Shape();
  h.moveTo(0, -0.9 * s);
  h.bezierCurveTo(-1.5 * s, 0.1 * s, -0.95 * s, 1.15 * s, 0, 0.45 * s);
  h.bezierCurveTo(0.95 * s, 1.15 * s, 1.5 * s, 0.1 * s, 0, -0.9 * s);
  return h;
}
const heart = (s, depth) => new THREE.ExtrudeGeometry(heartShape(s), { depth, bevelEnabled: true, bevelSize: 0.12 * s, bevelThickness: 0.12 * s, bevelSegments: 2, curveSegments: 8 });

export function coinGeo() {
  return mergeGeometries([
    painted(new THREE.CylinderGeometry(0.48, 0.48, 0.12, 18).rotateX(Math.PI / 2), '#ffc53d'),
    painted(heart(0.24, 0.12), '#fff0b8', 0, 0, -0.06),
  ]);
}
export function fuelGeo() {
  return mergeGeometries([
    painted(box(0.95, 1.1, 0.5), '#ff4f86', 0, 0.75, 0), painted(box(0.5, 0.14, 0.2), '#fff4ee', 0, 1.5, 0),
    painted(box(0.12, 0.2, 0.2), '#fff4ee', -0.2, 1.38, 0), painted(box(0.12, 0.2, 0.2), '#fff4ee', 0.2, 1.38, 0),
    painted(heart(0.27, 0.05), '#fff4ee', 0, 0.75, 0.25),
  ]);
}
export function palmGeo() {
  const bits = [];
  for (let i = 0; i < 5; i++) bits.push(painted(new THREE.CylinderGeometry(0.17 - i * 0.015, 0.21 - i * 0.015, 1.15, 7), i % 2 ? '#a86f55' : '#8f5a48', i * i * 0.045, 0.55 + i * 1.08, 0));
  for (let i = 0; i < 7; i++) {
    const leaf = new THREE.ConeGeometry(0.42, 2.7, 4).scale(1, 1, 0.22).translate(0, 1.3, 0).rotateZ(-1.85).rotateY(i / 7 * Math.PI * 2);
    bits.push(painted(leaf, i % 2 ? '#2fae8c' : '#249079', 0.75, 5.5, 0));
  }
  return mergeGeometries(bits.map((b) => { b.computeVertexNormals(); return b; }));
}
export function lampGeo() {
  return mergeGeometries([painted(new THREE.CylinderGeometry(0.07, 0.1, 5, 6), '#4a3f7a', 0, 2.5, 0), painted(box(1.5, 0.1, 0.1), '#4a3f7a', -0.7, 5, 0), painted(box(0.7, 0.12, 0.3), '#fff3c4', -1.3, 4.92, 0)]);
}

const swirl = (r, d, a, b) => { const bits = []; for (let i = 0; i < 8; i++) bits.push(painted(new THREE.CylinderGeometry(r, r, d, 5, 1, false, i * Math.PI / 4, Math.PI / 4 + 0.01).rotateX(Math.PI / 2), i % 2 ? a : b)); return bits; };
const merged = (bits) => mergeGeometries(bits.map((g) => (g.index ? g.toNonIndexed() : g)));
/** Little things that make each place its own. */
export const PROPS = {
  lolly: () => merged([painted(new THREE.CylinderGeometry(0.11, 0.11, 3.4, 8), '#fff6fa', 0, 1.7, 0), ...swirl(1.25, 0.42, '#ff5ca8', '#fff0f7').map((g) => g.translate(0, 4.3, 0)), painted(new THREE.TorusGeometry(1.25, 0.16, 8, 28), '#7ff5dc', 0, 4.3, 0)]),
  cane: () => { const bits = [], stripe = (i) => (i % 2 ? '#ff2f5e' : '#fff6fa'); for (let i = 0; i < 7; i++) bits.push(painted(new THREE.CylinderGeometry(0.24, 0.24, 0.5, 10), stripe(i), 0, 0.25 + i * 0.5, 0)); for (let i = 0; i < 6; i++) bits.push(painted(new THREE.TorusGeometry(0.75, 0.24, 8, 4, Math.PI / 6 + 0.02).rotateZ(i * Math.PI / 6), stripe(i + 1), -0.75, 3.5, 0)); return merged(bits); },
  mushroom: () => merged([painted(new THREE.CylinderGeometry(0.34, 0.5, 1.7, 12), '#fff0dc', 0, 0.85, 0), painted(new THREE.SphereGeometry(1.35, 20, 10, 0, 7, 0, Math.PI / 2).scale(1, 0.85, 1), '#ff4f9a', 0, 1.5, 0), painted(new THREE.CylinderGeometry(1.33, 0.7, 0.2, 20), '#ffc4e0', 0, 1.45, 0), ...[[0, 0.1], [0.75, 0.6], [2.1, 0.7], [3.4, 0.6], [4.8, 0.7]].map(([a, t]) => painted(new THREE.SphereGeometry(0.22, 10, 8), '#fff6fa', Math.sin(a) * Math.sin(t) * 1.32, 1.5 + Math.cos(t) * 1.12, Math.cos(a) * Math.sin(t) * 1.32))]),
  coral: () => merged([[0, 0, 0, 1.9, '#ff6f8f'], [0.35, 0.4, 0.55, 1.3, '#ff8fa8'], [-0.4, 0.3, -0.6, 1.4, '#ff5c80'], [0.1, 0.9, 0.9, 0.8, '#ffb0a0'], [-0.2, 0.9, -1, 0.8, '#ffa0b4']].map(([x, y, a, h, c]) => painted(new THREE.CapsuleGeometry(0.2, h, 5, 9).translate(0, h / 2, 0).rotateZ(-a), c, x, y, 0)).concat([painted(new THREE.SphereGeometry(0.5, 14, 8, 0, 7, 0, Math.PI / 2), '#ffe6c8', 1.1, 0, 0.3), painted(new THREE.SphereGeometry(0.16, 10, 8), '#ffffff', 1.1, 0.55, 0.3)])),
  castle: () => { const bits = []; for (const [x, z, h, r] of [[0, 0, 7.5, 1.25], [-1.9, 0.5, 5, 0.85], [1.9, 0.4, 5.6, 0.85]]) bits.push(painted(new THREE.CylinderGeometry(r, r * 1.08, h, 14), '#f6ecff', x, h / 2, z), painted(new THREE.ConeGeometry(r * 1.4, r * 2.3, 14), '#ff8fc4', x, h + r * 1.15, z), painted(new THREE.SphereGeometry(0.17, 8, 6), '#ffd45e', x, h + r * 2.4, z), painted(box(0.45, 0.8, 0.1), '#ffe08a', x, h * 0.72, z + r), painted(box(0.45, 0.8, 0.1), '#ffe08a', x, h * 0.72, z - r)); return merged(bits); },
  puff: () => merged([[0, 0.9, 0, 1.3], [1.3, 0.6, 0.2, 0.9], [-1.3, 0.65, 0.1, 1], [0.6, 1.4, -0.1, 0.8]].map(([x, y, z, r]) => painted(new THREE.SphereGeometry(r, 12, 9), '#fffafd', x, y, z))),
  flower: () => merged([painted(new THREE.CylinderGeometry(0.025, 0.03, 0.42, 5), '#4fae7a', 0, 0.21, 0), ...[0, 1, 2, 3, 4].map((i) => painted(new THREE.SphereGeometry(0.1, 6, 5).scale(1, 0.45, 1), '#ffffff', Math.sin(i * 1.257) * 0.12, 0.44, Math.cos(i * 1.257) * 0.12)), painted(new THREE.SphereGeometry(0.075, 6, 5), '#ffe08a', 0, 0.48, 0)]),
  fan: () => merged([painted(new THREE.CapsuleGeometry(0.34, 0.45, 5, 12), '#ffffff', 0, 0.56, 0), painted(new THREE.SphereGeometry(0.4, 14, 10), '#ffffff', 0, 1.3, 0), ...[-1, 1].flatMap((s) => [painted(new THREE.ConeGeometry(0.14, 0.32, 8), '#ffffff', s * 0.24, 1.7, 0), painted(new THREE.SphereGeometry(0.055, 8, 6), '#2a1846', s * 0.15, 1.35, 0.37), painted(new THREE.CapsuleGeometry(0.08, 0.36, 4, 8).rotateZ(-s * 0.7), '#ffffff', s * 0.45, 1.02, 0)])]),
  bulb: () => new THREE.SphereGeometry(0.13, 8, 6),
};

let glowTex;
export function softTexture() {
  if (glowTex) return glowTex;
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  for (let i = 0; i <= 10; i++) g.addColorStop(i / 10, `rgba(255,255,255,${Math.pow(Math.cos(i / 10 * Math.PI / 2), 2.6).toFixed(3)})`);
  x.fillStyle = g; x.fillRect(0, 0, 64, 64);
  return (glowTex = new THREE.CanvasTexture(c));
}
