// Builds one circuit: road, kerbs, barriers, ground and everything beside it.
import * as THREE from 'three';

const SIZE = { lolly: [1.5, 1], cane: [1.2, 1], mushroom: [1.6, 1], coral: [1.5, 1], castle: [3.4, 1.15], puff: [2.4, 1.2] };
const COATS = ['#ff9cc4', '#ffd45e', '#9fe8ff', '#c79bff', '#ffffff', '#8df0c0', '#ffb08a'].map((c) => new THREE.Color(c)), LIGHTS = ['#ff3b5c', '#ffd23f', '#3dff9a', '#38c8ff', '#ff5cd0'].map((c) => new THREE.Color(c).multiplyScalar(2.2));

const hash = (n) => { const s = Math.sin(n * 127.1 + 3.7) * 43758.5453; return s - Math.floor(s); };
const canvas = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; };

/** A strip that follows the track between two offsets. where can switch parts of it off. */
function ribbon(T, a, b, ya, yb, vScale = 1, where = null) {
  const n = T.n, pos = new Float32Array((n + 1) * 6), uv = new Float32Array((n + 1) * 4), idx = [], p = {};
  for (let i = 0; i <= n; i++) {
    const s = i * T.step;
    for (const [k, off, y] of [[0, a, ya], [1, b, yb]]) {
      T.at(s, typeof off === 'function' ? off(i % n) : off, p);
      pos.set([p.x, T.height(p.x, p.z) + y, p.z], (i * 2 + k) * 3); uv.set([k, s * vScale], (i * 2 + k) * 2);
    }
    if (i < n && (!where || where(i))) { const q = i * 2; idx.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(idx);
  return g;
}

function roadPicture(T, rain) {
  const t = canvas(512, 512, (x) => {
    x.fillStyle = T.road; x.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 1500; i++) { x.fillStyle = Math.random() < 0.5 ? 'rgba(255,255,255,.028)' : 'rgba(0,0,0,.07)'; x.fillRect(Math.random() * 512, Math.random() * 512, 3 + Math.random() * 4, 4 + Math.random() * 16); }
    for (const [c, w] of [[130, 60], [255, 50], [380, 60]]) { const g = x.createLinearGradient(c - w, 0, c + w, 0); g.addColorStop(0, 'transparent'); g.addColorStop(0.5, 'rgba(0,0,0,.3)'); g.addColorStop(1, 'transparent'); x.fillStyle = g; x.fillRect(c - w, 0, w * 2, 512); }
    if (rain) for (const [c, col] of [[70, T.edge], [256, '#ff8fcf'], [440, T.edge]]) { const g = x.createLinearGradient(c - 70, 0, c + 70, 0); g.addColorStop(0, 'transparent'); g.addColorStop(0.5, col); g.addColorStop(1, 'transparent'); x.globalAlpha = 0.24; x.fillStyle = g; x.fillRect(c - 70, 0, 140, 512); x.globalAlpha = 1; }
    x.fillStyle = T.line; x.globalAlpha = 0.85; for (const c of [172, 340]) x.fillRect(c - 3, 130, 6, 230); for (const c of [14, 498]) x.fillRect(c - 4, 0, 8, 512); x.globalAlpha = 1;
  });
  t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t;
}

export class Street {
  constructor(scene, pools) { this.scene = scene; this.pools = pools; this.group = new THREE.Group(); scene.add(this.group); this.spots = []; }

  clear() { for (const m of this.group.children) { m.geometry.dispose(); m.material.map?.dispose(); m.material.dispose(); } this.group.clear(); this.spots = []; }

  build(T, theme, rain, festive = false) {
    this.clear(); this.track = T;
    const H = T.half, add = (geo, o, order = 0) => { const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, ...o })); m.renderOrder = order; m.frustumCulled = false; this.group.add(m); return m; };
    const mix = (a, b, t) => new THREE.Color(a).lerp(new THREE.Color(b), t);
    const rail = new THREE.Color(theme.edge).multiplyScalar(theme.neon || 1);
    this.ground(T, theme);
    add(ribbon(T, -H - 5, H + 5, 0.05, 0.05), { color: mix(theme.road, '#ffffff', 0.2) });
    this.shiny(add(ribbon(T, -H, H, 0.1, 0.1, 1 / 14), { map: roadPicture(theme, rain) }).material, theme, rain);
    // Painted kerbs on the inside of each bend.
    const kerb = canvas(32, 64, (x) => { x.fillStyle = '#fff1f6'; x.fillRect(0, 0, 32, 32); x.fillStyle = '#ff2f7e'; x.fillRect(0, 32, 32, 32); }); kerb.wrapT = THREE.RepeatWrapping;
    for (const side of [-1, 1]) {
      add(ribbon(T, side * (H - 1.1), side * H, 0.13, 0.16, 1 / 3.2, (i) => T.bend[i] * side > 0.009), { map: side > 0 ? kerb.clone() : kerb });
      add(ribbon(T, side * (H + 0.35), side * (H + 0.35), 0.05, 0.95), { color: mix(theme.road, '#8a78c8', 0.28) });
      add(ribbon(T, side * (H + 0.3), side * (H + 0.75), 1, 1), { color: rail });
      add(ribbon(T, side * (H + 0.34), side * (H + 0.34), 0.5, 0.62), { color: rail });
      add(ribbon(T, side * (H - 2.2), side * (H + 0.3), 0.17, 0.17), { map: this.fade ||= canvas(64, 4, (x) => { const g = x.createLinearGradient(0, 0, 64, 0); g.addColorStop(0, '#000'); g.addColorStop(1, '#777'); x.fillStyle = g; x.fillRect(0, 0, 64, 4); }), color: theme.edge, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false }, 2);
    }
    this.furnish(T, theme);
    this.trim(T, theme, festive);
  }

  /** The road picks up the colour of the sky at a low angle, broken up like damp tarmac. */
  shiny(mat, theme, rain) {
    mat.onBeforeCompile = (s) => {
      s.uniforms.uSheen = { value: new THREE.Color(theme.sky[2]).lerp(new THREE.Color(theme.edge), 0.25) }; s.uniforms.uWet = { value: rain ? 0.85 : 0.42 };
      s.vertexShader = 'varying vec3 vAt;\n' + s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n vAt = (modelMatrix * vec4(position, 1.0)).xyz;');
      s.fragmentShader = `varying vec3 vAt; uniform vec3 uSheen; uniform float uWet;
        float speck(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5); }
        float blot(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(speck(i), speck(i + vec2(1, 0)), f.x), mix(speck(i + vec2(0, 1)), speck(i + 1.0), f.x), f.y); }
        ` + s.fragmentShader.replace('#include <opaque_fragment>', `{ vec3 to = normalize(cameraPosition - vAt); float low = pow(1.0 - clamp(to.y, 0.0, 1.0), 4.0);
          float damp = 0.78 + 0.22 * smoothstep(0.25, 0.75, blot(vAt.xz * 0.16)); outgoingLight += uSheen * low * damp * uWet; }
          #include <opaque_fragment>`);
    };
    mat.customProgramCacheKey = () => 'shiny';
  }

  /** Flowers on the verge, fans at the corners and the line, and fairy lights in winter. */
  trim(T, theme, festive) {
    const p = {}, o = new THREE.Object3D(), H = T.half, blooms = theme.bloom.map((c) => new THREE.Color(c));
    const put = (kind, s, off, y, ry, size, color, near) => { T.at(s, off, p); o.position.set(p.x, T.height(p.x, p.z) + y, p.z); o.rotation.set(0, p.h + ry, 0); o.scale.setScalar(size); o.updateMatrix(); this.spots.push({ kind, x: p.x, z: p.z, m: o.matrix.clone(), color, near, hop: kind === 'fan' ? hash(s * 3.3 + off) * 6 : 0 }); };
    for (let s = 0, k = 9001; s < T.length; s += 2.6 / (theme.petals || 1), k++) { const side = hash(k) < 0.5 ? -1 : 1; put('flower', s, side * (H + 1.5 + hash(k + 40) * 3), -0.05, hash(k) * 6, 1 + hash(k + 7) * 0.8, blooms[k % 3], 80); }
    const crowd = (s, side, n) => { for (let i = 0; i < n; i++) put('fan', s + (i - n / 2) * 1.15, side * (H + 1.7 + (i % 2) * 1), 0, -side * Math.PI / 2, 0.9 + hash(s + i) * 0.35, COATS[Math.floor(hash(s * 1.7 + i) * 7)], 130); };
    for (const side of [-1, 1]) crowd(10, side, 11);
    let bend = 0; for (let i = 0; i < T.n; i++) if (Math.abs(T.bend[i]) > 1 / 60 && i - bend > 34) { bend = i; crowd(i * T.step + 8, -Math.sign(T.bend[i]), 7); }
    if (festive) for (const side of [-1, 1]) for (let s = 0, k = 0; s < T.length; s += 2.2, k++) put('bulb', s, side * (H + 0.5), 1.35 + Math.abs(Math.sin(k * 0.52)) * 0.5, 0, 1, LIGHTS[k % 5], 120);
  }

  ground(T, theme) {
    const xs = T.line.map((p) => p[0]), zs = T.line.map((p) => p[1]), pad = 280, x0 = Math.min(...xs) - pad, z0 = Math.min(...zs) - pad, w = Math.max(...xs) + pad - x0, d = Math.max(...zs) + pad - z0, nx = Math.round(w / 13), nz = Math.round(d / 13);
    const tint = new THREE.Color(theme.ground), shade = new THREE.Color(theme.hill[1]), col = new THREE.Color(), cols = [];
    const g = new THREE.PlaneGeometry(w, d, nx, nz).rotateX(-Math.PI / 2).translate(x0 + w / 2, 0, z0 + d / 2), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { p.setY(i, T.height(p.getX(i), p.getZ(i)) - 0.16); col.copy(tint).lerp(shade, hash(Math.floor(p.getX(i) / 13) * 3.1 + Math.floor(p.getZ(i) / 13) * 7.7) * 0.34); cols.push(col.r, col.g, col.b); }
    g.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
    const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true })); m.frustumCulled = false; this.group.add(m);
  }

  /** Decide once where every house, tree, lamp and sign goes; each frame only draws the ones in view. */
  furnish(T, theme) {
    const p = {}, o = new THREE.Object3D(), H = T.half, taken = [];
    const put = (kind, x, z, ry, s, sy = s, y = 0, color = null) => { o.position.set(x, T.height(x, z) + y, z); o.rotation.set(0, ry, 0); o.scale.set(s, sy, Math.abs(s)); o.updateMatrix(); this.spots.push({ kind, x, z, m: o.matrix.clone(), color }); };
    const clear = (x, z, r) => { for (let i = 0; i < T.n; i += 2) if ((T.line[i][0] - x) ** 2 + (T.line[i][1] - z) ** 2 < (H + r) ** 2) return false; return !taken.some((q) => (q[0] - x) ** 2 + (q[1] - z) ** 2 < (r + q[2]) ** 2 * 0.72); };
    const choose = (list, r) => { let sum = 0; for (const a of list) sum += a[1]; r *= sum; for (const a of list) if ((r -= a[1]) < 0) return a[0]; return list[0][0]; };
    const thing = (kind, s, side, out, k) => {
      const h = hash(k + 777), r = { tower: 4.4 + h * 2, palm: 1.5, sign: 1.8 }[kind] || SIZE[kind]?.[0] || 4.3;
      T.at(s, side * (H + out + r), p); if (!clear(p.x, p.z, r + (kind === 'sign' || kind === 'palm' || SIZE[kind] ? 0.6 : 2))) return;
      taken.push([p.x, p.z, r]);
      const face = p.h - side * Math.PI / 2;
      if (kind === 'tower') put('tower', p.x, p.z, p.h, r * 2, 14 + hash(k + 5) * 34, -1, new THREE.Color().setHSL(0.72 + hash(k + 9) * 0.25, 0.45, 0.72));
      else if (kind === 'sign') put('sign' + Math.floor(h * 5), p.x, p.z, p.h, 1.15, 1.15, 4);
      else if (kind === 'palm') put('palm', p.x, p.z, h * 6, 0.95 + h * 0.45);
      else if (SIZE[kind]) put(kind, p.x, p.z, kind === 'lolly' || kind === 'castle' ? p.h : h * 6, SIZE[kind][1] * (0.8 + h * 0.5));
      else if (kind === 'fountain') put('fountain', p.x, p.z, 0, 7.5, 7.5, -0.05);
      else if (kind === 'trees' || kind === 'tall') put(kind, p.x, p.z, Math.floor(h * 4) * Math.PI / 2, 8, 8 * (0.9 + h * 0.6), -0.2);
      else put(kind, p.x, p.z, face, 8.4, 8 + h, -0.1);
    };
    for (let s = 0, k = 1; s < T.length; s += 9.2, k += 2) for (const side of [-1, 1]) thing(choose(theme.near, hash(k + side)), s, side, 2.6, k + side * 0.5);
    for (let s = 4, k = 5001; s < T.length; s += 13, k += 2) for (const side of [-1, 1]) if (hash(k + side + 0.3) < 0.75) thing(choose(theme.far, hash(k + side)), s, side, 14 + hash(k) * 12, k + side * 0.5);
    for (let s = 12, i = 0; s < T.length; s += 27, i++) { const side = i % 2 ? 1 : -1; T.at(s, side * (H + 1.4), p); put('lamp', p.x, p.z, p.h + (side > 0 ? 0 : Math.PI), 1.15); T.at(s, side * (H - 0.1), p); put('halo', p.x, p.z, p.h, 3, 3, 5.65); T.at(s, side * (H - 2.5), p); put('pool', p.x, p.z, p.h, 11, 1, 0.2); }
    // Arrows on the outside of bends, pointing the way round.
    for (let i = 0; i < T.n; i += 4) { const b = T.bend[i]; if (Math.abs(b) < 1 / 85) continue; const turn = Math.sign(b); T.at(i * T.step, -turn * (H + 0.9), p); put('arrow', p.x, p.z, p.h, 2.3 * turn, 1.5, 2); }
    T.at(0, 0, p); put('finish', p.x, p.z, p.h, 1, 1, 0.14); put('banner', p.x, p.z, p.h, 1, 1, 7.4); put('arch', p.x, p.z, p.h, 1.36, 1.1);
    for (const f of [0.3, 0.55, 0.78]) { const s = T.length * f; if (Math.abs(T.curve(s)) < 0.006) { T.at(s, 0, p); put('arch', p.x, p.z, p.h, 1.36, 1.1); } }
  }

  draw(x, z, yaw, t = 0) {
    const fx = -Math.sin(yaw), fz = -Math.cos(yaw);
    for (const s of this.spots) {
      const dx = s.x - x, dz = s.z - z, ahead = dx * fx + dz * fz;
      if (ahead < -14 || ahead > (s.near || 255) || Math.abs(dx * fz - dz * fx) > 26 + ahead * 1.15) continue;
      if (s.hop) { this.hopper ||= new THREE.Matrix4(); this.hopper.copy(s.m).elements[13] += Math.abs(Math.sin(t * 5.5 + s.hop)) * 0.45; this.pools.fan.place(this.hopper, s.color); } else this.pools[s.kind].place(s.m, s.color);
    }
  }
}
