// The street racers: detailed bodies (CC0, see CREDITS.md) dressed with paint, vinyls, rims, glow and extras.
import * as THREE from 'three';
import RACERS from './cars.json';
import STREET from './traffic.json';
import { CARS } from './data.js';
import { bytes, softTexture, heartShape } from './models.js';
import { vinyl } from './vinyls.js';

const SCALE = 0.8;
/** Keep highlights bright but not blinding once the glow is added. */
const CALM = ['#include <opaque_fragment>', '#include <opaque_fragment>\n gl_FragColor.rgb = min(gl_FragColor.rgb, vec3(1.25));'];
function calm(mat) { const before = mat.onBeforeCompile; mat.onBeforeCompile = (s, r) => { before(s, r); s.fragmentShader = s.fragmentShader.replace(...CALM); }; mat.customProgramCacheKey = () => 'calm'; return mat; }
const shapes = new Map();
function shape(m) {
  if (shapes.has(m)) return shapes.get(m);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(Float32Array.from(new Int16Array(bytes(m.p).buffer), (v) => v * m.s), 3));
  g.setAttribute('normal', new THREE.BufferAttribute(Float32Array.from(new Int8Array(bytes(m.n).buffer), (v) => v / 127), 3));
  if (m.u) g.setAttribute('uv', new THREE.BufferAttribute(new Uint16Array(bytes(m.u).buffer), 2, true));
  g.setIndex(new THREE.BufferAttribute(m.wide ? new Uint32Array(bytes(m.i).buffer) : new Uint16Array(bytes(m.i).buffer), 1));
  g.userData.shared = true; shapes.set(m, g);
  return g;
}

const reshaped = new Map();
function stretched(m, [x, y, z]) {
  if (x === 1 && y === 1 && z === 1) return shape(m);
  const key = [x, y, z].join(); if (!reshaped.has(m)) reshaped.set(m, new Map());
  const had = reshaped.get(m); if (!had.has(key)) { const g = shape(m).clone().scale(x, y, z); g.userData.shared = true; had.set(key, g); }
  return had.get(key);
}

/** Ordinary cars for the traffic: one shape and one small picture each. */
export function streetCars() {
  return STREET.map((m) => {
    const map = new THREE.Texture(), img = new Image();
    img.onload = () => { map.needsUpdate = true; }; img.src = 'data:image/png;base64,' + m.img;
    map.image = img; map.flipY = false; map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4;
    return { geo: shape(m).clone().scale(0.98, 0.98, 0.98), mat: new THREE.MeshLambertMaterial({ map }) };
  });
}

function paintwork(color, art) {
  const m = new THREE.MeshPhysicalMaterial({ color, metalness: 0.45, roughness: 0.34, clearcoat: 1, clearcoatRoughness: 0.12 });
  m.onBeforeCompile = (s) => {
    s.uniforms.uArt = { value: art };
    s.vertexShader = 'varying vec3 vSpot; varying vec3 vFace;\n' + s.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
      vSpot = position; vFace = normal;`);
    s.fragmentShader = s.fragmentShader.replace(...CALM);
    if (art) s.fragmentShader = 'uniform sampler2D uArt; varying vec3 vSpot; varying vec3 vFace;\n' + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      { float along = clamp((vSpot.z + 2.5) / 5.0, 0.01, 0.99);
        vec4 onSide = texture2D(uArt, vec2(along, 0.51 + 0.48 * clamp((vSpot.y - 0.16) / 0.82, 0.0, 1.0)));
        vec4 onTop = texture2D(uArt, vec2(along, 0.01 + 0.48 * clamp((vSpot.x + 1.0) / 2.0, 0.0, 1.0)));
        vec4 art = mix(onSide, onTop, smoothstep(0.55, 0.75, abs(vFace.y)));
        diffuseColor.rgb = mix(diffuseColor.rgb, art.rgb, art.a * (1.0 - smoothstep(0.8, 0.95, abs(vFace.z)))); }`);
  };
  m.customProgramCacheKey = () => (art ? 'paint-art' : 'paint');
  return m;
}

function plate(text) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 80;
  const x = c.getContext('2d');
  x.fillStyle = '#fff8f2'; x.beginPath(); x.roundRect(2, 2, 252, 76, 14); x.fill(); x.strokeStyle = '#ff2f7e'; x.lineWidth = 7; x.stroke();
  x.fillStyle = '#2a1846'; x.textAlign = 'center'; x.textBaseline = 'middle';
  let size = 54;
  do x.font = `${size--}px "Lilita One", sans-serif`; while (x.measureText(text).width > 218);
  x.fillText(text, 128, 43);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.userData.own = true; // cleared with its car
  return t;
}

let beamTex;
function beamTexture() {
  if (beamTex) return beamTex;
  const c = document.createElement('canvas'); c.width = 128; c.height = 256;
  const x = c.getContext('2d'), im = x.createImageData(128, 256);
  for (let j = 0; j < 256; j++) for (let i = 0; i < 128; i++) {
    const far = 1 - j / 255, half = 0.1 + far * 0.38, off = Math.abs(i / 127 - 0.5) / half;
    im.data.set([255, 255, 255, 255 * Math.max(0, 1 - off * off) * Math.pow(1 - far, 1.3) * Math.min(1, far * 14)], (j * 128 + i) * 4);
  }
  x.putImageData(im, 0, 0);
  return (beamTex = new THREE.CanvasTexture(c));
}
const heart = (s, depth) => new THREE.ExtrudeGeometry(heartShape(s), { depth, bevelEnabled: true, bevelSize: 0.12 * s, bevelThickness: 0.12 * s, bevelSegments: 3, curveSegments: 12 });
const glowPlane = (w, l, map, color, opacity) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, l, 1, 6).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map, color, opacity, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); m.renderOrder = 2; return m; };

/** look: { car, paint, vinyl, rims, glow, topper, spoiler, name }. The nose points down -z. */
export function buildCar(look) {
  const spec = CARS[look.car], stretch = spec.stretch || [1, 1, 1], body = RACERS[look.body || spec.body], car = new THREE.Group(), shell = new THREE.Group();
  const std = (color, o) => (o?.emissive ? (m) => m : calm)(new THREE.MeshStandardMaterial({ color, roughness: 0.3, metalness: 0.2, ...o }));
  const lit = (r, g, b) => { const m = new THREE.MeshBasicMaterial(); m.color.setRGB(r, g, b); return m; };
  const paint = paintwork(look.paint || spec.paint, vinyl(look.vinyl)), trim = std('#17131f', { roughness: 0.55 }), chrome = std('#dcd9ea', { metalness: 1, roughness: 0.16 });
  const mats = {
    paint, trim, chrome, 'wing-paint': paint, 'wing-trim': trim, interior: std('#2a1d38', { roughness: 0.9 }), signal: lit(1.2, 0.5, 0.1),
    glass: std('#120d22', { roughness: 0.04, metalness: 0.3, transparent: true, opacity: 0.8 }), headlight: lit(2.6, 2.7, 3), taillight: lit(5, 0.25, 0.8),
    tyre: std('#120f18', { roughness: 0.85, metalness: 0 }), rim: std(look.rims || '#c9c6d8', { metalness: 0.95, roughness: 0.2 }),
  };
  const add = (geo, mat, x = 0, y = 0, z = 0, to = shell) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); to.add(m); return m; };
  const pair = (geo, mat, x, y, z) => { add(geo, mat, x, y, z); return add(geo, mat, -x, y, z); };
  const fine = []; // hidden on cars far away
  for (const [k, m] of Object.entries(body.groups)) if (!(look.spoiler && k.startsWith('wing-'))) { const part = add(stretched(m, stretch), mats[k]); if (['interior', 'chrome', 'signal'].includes(k)) fine.push(part); }

  const wheels = [];
  for (const [k, s] of [['fl', -1], ['fl', 1], ['rl', -1], ['rl', 1]]) {
    const w = body.wheels[k], steer = new THREE.Group(), spin = new THREE.Group(), turn = new THREE.Group();
    steer.position.set(s * w.at[0] * stretch[0], w.at[1], -w.at[2] * stretch[2]); turn.rotation.y = s < 0 ? 0 : Math.PI;
    for (const [mk, m] of Object.entries(w.groups)) add(shape(m), mats[mk], 0, 0, 0, turn);
    spin.add(turn); steer.add(spin); car.add(steer); wheels.push(steer);
  }

  const back = body.tail * stretch[2], hue = look.flame && look.flame !== 'rainbow' ? new THREE.Color(look.flame) : null, roof = { roof: body.roof * stretch[1], lamp: body.lamp.map((v, i) => v * stretch[i]) };
  if (look.name) add(new THREE.PlaneGeometry(0.62, 0.19), new THREE.MeshBasicMaterial({ map: plate(look.name), transparent: true }), 0, 0.375, back + 0.035);
  for (const s of [-0.62, 0.62]) add(new THREE.PlaneGeometry(1.15, 0.62), new THREE.MeshBasicMaterial({ map: softTexture(), color: '#ff1846', opacity: 0.85, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }), s, 0.56, back + 0.06).renderOrder = 4;
  const flames = [];
  for (const x of [-0.52, 0.52]) {
    const f = new THREE.Group(); f.position.set(x, 0.23, back); shell.add(f); f.visible = false; flames.push(f);
    for (const [r, l, c, o] of [[0.15, 1.7, [0.5, 0.5, 2.6], 0.75], [0.08, 1.05, [2.6, 1.2, 2.4], 1]]) {
      const m = new THREE.MeshBasicMaterial({ transparent: true, opacity: o, blending: THREE.AdditiveBlending, depthWrite: false }); if (hue) m.color.copy(hue).multiplyScalar(r > 0.1 ? 2.2 : 3.4); else m.color.setRGB(...c);
      add(new THREE.ConeGeometry(r, l, 12).rotateX(Math.PI / 2).translate(0, 0, l / 2), m, 0, 0, 0, f);
    }
  }

  const m = { cream: std('#fff4ee'), pink: std('#ff6fa6'), hot: std('#ff2f7e', { roughness: 0.15 }), dark: std('#171020'), gold: std('#ffc53d', { metalness: 0.9, roughness: 0.2 }), std };
  addTopper(look.topper, add, pair, roof, m); if (look.siren && look.topper !== 'siren') addTopper('siren', add, pair, roof, m);
  if (look.spoiler === 'heart') { pair(new THREE.BoxGeometry(0.06, 0.34, 0.12), chrome, 0.55, 1.03, back - 0.4); add(new THREE.BoxGeometry(1.75, 0.06, 0.36), paint, 0, 1.2, back - 0.36).rotation.x = -0.1; pair(heart(0.27, 0.05), m.hot, 0.93, 1.23, back - 0.4); }
  if (look.spoiler === 'angel') for (const s of [-1, 1]) for (let i = 0; i < 5; i++) { const f = add(new THREE.SphereGeometry(0.24, 14, 10).scale(2 - i * 0.24, 0.5, 0.24), m.cream, s * (0.85 + i * 0.03), 1.42 - i * 0.13, back - 0.55 + i * 0.03); f.rotation.z = s * (0.75 - i * 0.17); }

  let glow = null;
  if (look.glow) { glow = glowPlane(5.6, 7.4, softTexture(), look.glow === 'rainbow' ? '#fff' : look.glow, 1); glow.position.y = 0.05; car.add(glow); }
  const beams = glowPlane(9, 17, beamTexture(), '#dfe9ff', 0.34); beams.position.set(0, 0.07, body.nose - 8.3); car.add(beams);
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(3, 6).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: softTexture(), color: '#000', transparent: true, opacity: 0.8, depthWrite: false }));
  shadow.position.y = 0.03; shadow.renderOrder = 1; car.add(shadow, shell); car.scale.setScalar(SCALE);
  car.userData = { shell, wheels, flames, glow, shadow, beams, fine, rainbow: look.glow === 'rainbow', siren: look.topper === 'siren' || look.siren, smoke: look.smoke || '#ff9fd0', party: look.flame === 'rainbow' };
  return car;
}

function addTopper(kind, add, pair, { roof, lamp }, m) {
  const y = roof, z = 0.15;
  if (kind === 'cat') for (const s of [-1, 1]) {
    add(new THREE.ConeGeometry(0.2, 0.36, 24).scale(1, 1, 0.45), m.dark, s * 0.42, y + 0.14, z).rotation.z = -s * 0.2;
    add(new THREE.ConeGeometry(0.12, 0.23, 24).scale(1, 1, 0.45), m.hot, s * 0.42, y + 0.11, z + 0.055).rotation.z = -s * 0.2;
  }
  if (kind === 'bunny') for (const s of [-1, 1]) {
    add(new THREE.CapsuleGeometry(0.12, 0.5, 6, 14).scale(1, 1, 0.55), m.cream, s * 0.27, y + 0.32, z).rotation.z = -s * 0.2;
    add(new THREE.CapsuleGeometry(0.06, 0.38, 6, 12).scale(1, 1, 0.55), m.pink, s * 0.275, y + 0.32, z + 0.045).rotation.z = -s * 0.2;
  }
  if (kind === 'bow') {
    for (const s of [-1, 1]) add(new THREE.ConeGeometry(0.27, 0.55, 20).scale(1, 1, 0.5), m.hot, s * 0.29, y + 0.18, z).rotation.z = s * Math.PI / 2;
    add(new THREE.SphereGeometry(0.13, 16, 12), m.pink, 0, y + 0.18, z);
  }
  if (kind === 'lashes') for (const s of [-1, 1]) for (let i = 0; i < 6; i++) {
    const lash = add(new THREE.ConeGeometry(0.018, 0.27 - Math.abs(i - 3.4) * 0.02, 6).translate(0, 0.12, 0), m.dark, s * (lamp[0] + (i - 2.5) * 0.085), lamp[1] + 0.03, lamp[2] + 0.12 + i * 0.012);
    lash.rotation.set(-0.75, 0, -s * (i - 1.8) * 0.17);
  }
  if (kind === 'crown') {
    add(new THREE.CylinderGeometry(0.32, 0.28, 0.18, 24), m.gold, 0, y + 0.07, z);
    for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2 + 0.3, px = Math.sin(a) * 0.28, pz = z + Math.cos(a) * 0.28; add(new THREE.ConeGeometry(0.09, 0.24, 8), m.gold, px, y + 0.26, pz); add(new THREE.SphereGeometry(0.045, 10, 8), m.hot, px, y + 0.4, pz); }
  }
  if (kind === 'unicorn') { add(new THREE.ConeGeometry(0.11, 0.72, 20), m.gold, 0, y + 0.34, z).rotation.x = -0.35; for (const s of [-1, 1]) add(new THREE.ConeGeometry(0.1, 0.24, 16).scale(1, 1, 0.5), m.cream, s * 0.33, y + 0.1, z).rotation.z = -s * 0.25; }
  if (kind === 'santa') {
    const red = m.std('#e0143c', { roughness: 0.7 }), hat = add(new THREE.ConeGeometry(0.36, 0.7, 24), red, 0, y + 0.38, z); hat.rotation.z = -0.35;
    add(new THREE.TorusGeometry(0.34, 0.1, 12, 28).rotateX(Math.PI / 2), m.cream, 0, y + 0.07, z); add(new THREE.SphereGeometry(0.13, 16, 12), m.cream, 0.13, y + 0.74, z);
  }
  if (kind === 'antlers') {
    const wood = m.std('#8a5a3a', { roughness: 0.8 });
    for (const s of [-1, 1]) for (const [px, py, len, a] of [[0.34, 0.25, 0.5, 0.35], [0.5, 0.38, 0.28, 1.1], [0.42, 0.5, 0.26, -0.3]]) add(new THREE.CapsuleGeometry(0.04, len, 4, 10), wood, s * px, y + py, z).rotation.z = -s * a;
    add(new THREE.SphereGeometry(0.1, 16, 12), m.hot, 0, lamp[1] + 0.02, lamp[2] - 0.02);
  }
  if (kind === 'siren') {
    add(new THREE.BoxGeometry(1.1, 0.07, 0.3), m.dark, 0, y + 0.03, z);
    for (const [s, c] of [[-1, '#ff1f3f'], [1, '#2f6bff']]) add(new THREE.BoxGeometry(0.48, 0.15, 0.26), m.std(c, { emissive: c, emissiveIntensity: 2.2 }), s * 0.28, y + 0.13, z);
  }
}
