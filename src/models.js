// Shapes: the Kenney scenery and the props built from simple pieces. Cars live in car.js.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import KENNEY from './kenney.json';

/** The road "bends" by moving far-away points in the shader, so the rules stay on a straight line. */
export const bend = { value: new THREE.Vector2(0, 0) };
export function bendy(mat) {
  mat.onBeforeCompile = (s) => {
    s.uniforms.uBend = bend;
    s.vertexShader = 'uniform vec2 uBend;\n' + s.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
      { float far = max(0.0, -mvPosition.z - 6.0); mvPosition.xy += uBend * far * far; gl_Position = projectionMatrix * mvPosition; }`);
  };
  mat.customProgramCacheKey = () => 'bendy';
  return mat;
}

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
export function reseason(geo, leaf, lawn) {
  const c = geo.attributes.color, p = geo.attributes.position, t = new THREE.Color(), hsl = {};
  const L = new THREE.Color(leaf), G = new THREE.Color(lawn);
  for (let i = 0; i < c.count; i++) {
    t.fromBufferAttribute(c, i).getHSL(hsl);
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

export function rampTruck() {
  const wedge = new THREE.Shape([[1.7, 0.12], [-1.5, 1.25], [-1.5, 1.05], [1.5, 0.05]].map((p) => new THREE.Vector2(...p)));
  const slab = () => new THREE.ExtrudeGeometry(wedge, { depth: 0.7, bevelEnabled: false }).rotateY(-Math.PI / 2);
  const bits = [painted(slab(), '#ffd45e', 1, 0, 0), painted(slab(), '#ffd45e', -0.3, 0, 0), painted(slab().scale(0.8, 0.9, 0.98), '#ff5c8f', 0.28, 0, 0)];
  for (const z of [-1.1, 0.4]) for (const x of [-0.8, 0.8]) bits.push(painted(new THREE.CylinderGeometry(0.3, 0.3, 0.25, 12).rotateZ(Math.PI / 2), '#2b2350', x, 0.3, z));
  bits.push(painted(box(1.6, 1.1, 0.9), '#6fe0bd', 0, 0.95, -2), painted(box(1.4, 0.45, 0.95), '#2b2350', 0, 1.2, -2.02));
  return mergeGeometries(bits);
}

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

let glowTex;
export function softTexture() {
  if (glowTex) return glowTex;
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  for (let i = 0; i <= 10; i++) g.addColorStop(i / 10, `rgba(255,255,255,${Math.pow(Math.cos(i / 10 * Math.PI / 2), 2.6).toFixed(3)})`);
  x.fillStyle = g; x.fillRect(0, 0, 64, 64);
  return (glowTex = new THREE.CanvasTexture(c));
}
