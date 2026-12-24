// Draws whatever the rules say. Nothing in here changes the outcome of a race.
import * as THREE from 'three';
import { Lens, neonStudio } from './lens.js';
import { buildCar, streetCars } from './car.js';
import { Street } from './street.js';
import { themeFor } from './themes.js';
import { Particles } from './particles.js';
import * as M from './models.js';

const hash = (n) => { const s = Math.sin(n * 127.1 + 3.7) * 43758.5453; return s - Math.floor(s); };
const wrap = (a) => a - Math.PI * 2 * Math.round(a / (Math.PI * 2));
const canvas = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; };

/** Many copies of one shape, refilled every frame with whatever is in view. */
class Pool {
  constructor(scene, geo, mat, max, order = 0) {
    this.mesh = new THREE.InstancedMesh(geo, mat, max); this.mesh.frustumCulled = false; this.mesh.renderOrder = order; this.max = max; this.n = 0;
    scene.add(this.mesh);
  }
  place(matrix, color) { if (this.n >= this.max) return; if (color) this.mesh.setColorAt(this.n, color); this.mesh.setMatrixAt(this.n++, matrix); }
  put(x, y, z, ry = 0, s = 1, sy = s, sz = s, color = null) { const o = Pool.o; o.position.set(x, y, z); o.rotation.set(0, ry, 0); o.scale.set(s, sy, sz); o.updateMatrix(); this.place(o.matrix, color); }
  flush() {
    this.mesh.count = this.n; this.mesh.visible = this.n > 0; this.n = 0;
    this.mesh.instanceMatrix.needsUpdate = true; if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;
  }
}
Pool.o = new THREE.Object3D();
const RED = new THREE.Color('#ff2048');

export class World {
  constructor(el) {
    const r = this.renderer = new THREE.WebGLRenderer({ canvas: el, antialias: true, powerPreference: 'high-performance' });
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(60, 1, 0.3, 700);
    this.scene.environment = neonStudio(r); this.scene.environmentIntensity = 0.9;
    this.lens = new Lens(r, this.scene, this.camera);
    this.hemi = new THREE.HemisphereLight(); this.sun = new THREE.DirectionalLight(); this.sun.position.set(-6, 10, 7);
    this.scene.add(this.hemi, this.sun);
    this.particles = new Particles(this.scene);
    this.t = 0; this.shake = 0; this.pools = {}; this.look = new THREE.Vector3(); this.puff = 0; this.cars = new Map(); this.car = null; this.p = {};
    this.buildPools(); this.buildStage(); this.street = new Street(this.scene, this.pools);
    this.resize(); addEventListener('resize', () => this.resize());
    this.setTheme('show');
  }

  buildPools() {
    const p = (name, geo, mat, max, order) => (this.pools[name] = new Pool(this.scene, geo, mat, max, order));
    const solid = new THREE.MeshLambertMaterial({ vertexColors: true });
    this.seasonal = ['trees', 'tall', 'house-a', 'house-b', 'house-c', 'house-d', 'fountain'];
    const from = { trees: 'grass-trees', tall: 'grass-trees-tall', fountain: 'pavement-fountain' }; this.sources = {};
    for (const n of this.seasonal) { this.sources[n] = from[n] || n.replace('house', 'building-small'); p(n, M.kenney(this.sources[n]), solid, 70); }
    p('palm', M.palmGeo(), solid, 70); for (const n of ['lolly', 'cane', 'mushroom', 'coral', 'castle', 'puff']) p(n, M.PROPS[n](), solid, 60);
    p('flower', M.PROPS.flower(), solid, 150); p('fan', M.PROPS.fan(), solid, 60); p('bulb', M.PROPS.bulb(), new THREE.MeshBasicMaterial({ color: '#fff' }), 130); p('lamp', M.lampGeo(), solid, 30);
    streetCars().forEach((c, i) => p('car' + i, c.geo, c.mat, 8));
    p('coin', M.coinGeo(), new THREE.MeshLambertMaterial({ vertexColors: true, emissive: '#7a4a10', emissiveIntensity: 0.55 }), 60);
    p('can', M.fuelGeo(), solid, 6);
    const windows = canvas(128, 256, (x, w, h) => {
      x.fillStyle = '#4a3a86'; x.fillRect(0, 0, w, h);
      for (let j = 0; j < 16; j++) for (let i = 0; i < 8; i++) { const v = hash(i * 31 + j * 7); x.fillStyle = v < 0.4 ? '#33276a' : ['#ffd98a', '#ff9fd0', '#8fe9ff', '#fff0c4'][Math.floor(v * 40) % 4]; x.fillRect(i * 16 + 3, j * 16 + 4, 10, 9); }
    });
    p('tower', new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), new THREE.MeshBasicMaterial({ map: windows }), 110);
    ['heart', 'BOBA', 'LOVE', 'cat', 'NOODLES'].forEach((s, i) => p('sign' + i, new THREE.PlaneGeometry(4, 2.4), new THREE.MeshBasicMaterial({ map: this.sign(s, i), transparent: true, depthWrite: false, side: THREE.DoubleSide }), 14, 3));
    const arrow = canvas(256, 128, (x) => { x.fillStyle = '#1a0f33'; x.fillRect(0, 0, 256, 128); x.strokeStyle = '#ff4fa3'; x.shadowColor = '#ff2f8e'; x.shadowBlur = 14; x.lineWidth = 20; x.lineJoin = 'miter'; for (const px of [38, 112, 186]) { x.beginPath(); x.moveTo(px, 22); x.lineTo(px + 36, 64); x.lineTo(px, 106); x.stroke(); } });
    p('arrow', new THREE.PlaneGeometry(1.5, 1), new THREE.MeshBasicMaterial({ map: arrow, side: THREE.DoubleSide }), 60);
    const glow = (color, opacity = 1, blending = THREE.AdditiveBlending) => new THREE.MeshBasicMaterial({ map: M.softTexture(), color, opacity, transparent: true, blending, depthWrite: false });
    p('halo', new THREE.PlaneGeometry(1, 1), glow('#ffd9a0', 0.8), 40, 4);
    p('pool', new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), glow('#ffb9d8', 0.32), 40, 2);
    p('brake', new THREE.PlaneGeometry(1, 1), glow('#ff3050', 0.9), 40, 4);
    p('wet', new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), glow('#ffffff', 0.3), 60, 2);
    p('shade', new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), glow('#000000', 0.6, THREE.NormalBlending), 24, 1);
    this.archMat = new THREE.MeshBasicMaterial({ color: '#fff' });
    p('arch', new THREE.TorusGeometry(7, 0.12, 8, 40, Math.PI), this.archMat, 8);
    const check = canvas(256, 64, (x) => { for (let i = 0; i < 16; i++) for (let j = 0; j < 4; j++) { x.fillStyle = (i + j) % 2 ? '#fff6f0' : '#ff2f7e'; x.fillRect(i * 16, j * 16, 16, 16); } });
    const checkMat = new THREE.MeshBasicMaterial({ map: check, side: THREE.DoubleSide });
    p('finish', new THREE.PlaneGeometry(17, 3.4).rotateX(-Math.PI / 2), checkMat, 1); p('banner', new THREE.PlaneGeometry(13, 1.6), checkMat, 1);
  }

  sign(kind, i) {
    return canvas(256, 154, (x, w, h) => {
      const c = ['#ff5c9d', '#6ff0ff', '#ffd45e', '#ff9fe0', '#8dffb8'][i];
      x.fillStyle = 'rgba(24,14,56,.82)'; x.beginPath(); x.roundRect(8, 8, w - 16, h - 16, 26); x.fill();
      x.strokeStyle = c; x.lineWidth = 6; x.shadowColor = c; x.shadowBlur = 16; x.stroke(); x.stroke();
      x.lineWidth = 9; x.lineJoin = x.lineCap = 'round'; x.beginPath();
      if (kind === 'heart') { x.moveTo(128, 122); x.bezierCurveTo(50, 78, 74, 26, 128, 58); x.bezierCurveTo(182, 26, 206, 78, 128, 122); x.stroke(); x.stroke(); }
      else if (kind === 'cat') { x.moveTo(84, 100); x.lineTo(84, 34); x.lineTo(108, 54); x.lineTo(148, 54); x.lineTo(172, 34); x.lineTo(172, 100); x.quadraticCurveTo(128, 138, 84, 100); x.moveTo(110, 82); x.lineTo(110, 86); x.moveTo(146, 82); x.lineTo(146, 86); x.stroke(); x.stroke(); }
      else { x.font = `${kind.length > 5 ? 50 : 72}px "Lilita One", sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#fff'; x.fillText(kind, 128, 80); x.fillText(kind, 128, 80); }
    });
  }

  buildStage() {
    const s = this.stage = new THREE.Group(); this.scene.add(s);
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(3.1, 3.3, 0.3, 64).translate(0, -0.15, 0), new THREE.MeshStandardMaterial({ color: '#33225f', roughness: 0.3, metalness: 0.4 }));
    const ring = new THREE.Mesh(new THREE.TorusGeometry(3.12, 0.05, 10, 90).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ff5c9d' }));
    const halo = new THREE.Mesh(new THREE.PlaneGeometry(13, 13).rotateX(-Math.PI / 2).translate(0, -0.28, 0), new THREE.MeshBasicMaterial({ map: M.softTexture(), color: '#ff4fa3', opacity: 0.35, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
    s.add(disc, ring, halo);
  }

  setTheme(name, rain = false) {
    const T = this.theme = themeFor(name);
    if (this.seasonName !== name) { this.seasonName = name; for (const n of this.seasonal) { const m = this.pools[n].mesh; m.geometry.dispose(); m.geometry = M.reseason(M.kenney(this.sources[n]), T.leaf, T.lawn, T.windows); } this.paintSky(name.startsWith('neon')); }
    this.hemi.color.set(T.hemi[0]); this.hemi.groundColor.set(T.hemi[1]); this.hemi.intensity = T.hemi[2];
    this.sun.color.set(T.sun[0]); this.sun.intensity = T.sun[1]; this.archMat.color.set(T.edge).multiplyScalar(T.neon || 1);
    this.scene.fog = new THREE.Fog(T.sky[2], ...(T.fog || [70, 270]));
    this.particles.setAir(rain ? 'rain' : this.festive ? 'snow' : T.air);
  }

  /** The sky wraps all the way round, so the moon and skyline swing past as you turn. The menu backdrop is a flat picture. */
  paintSky(city) {
    const T = this.theme, flat = !!T.floor, w = flat ? Math.round(1024 * Math.min(1.8, innerWidth / innerHeight)) : 3072, h = flat ? 1024 : 1536, k = flat ? 1 : 0.8, edge = 0.5;
    this.scene.background?.dispose?.();
    const sky = this.scene.background = canvas(w, h, (x) => {
      const top = flat ? 0 : h * 0.2, g = x.createLinearGradient(0, top, 0, h * edge); T.sky.forEach((c, i) => g.addColorStop([0, 0.62, 1][i], c));
      x.fillStyle = g; x.fillRect(0, 0, w, h);
      if (flat) { const f = x.createLinearGradient(0, h * 0.42, 0, h * 0.62); f.addColorStop(0, T.sky[2]); f.addColorStop(1, T.floor); x.fillStyle = f; x.fillRect(0, h * 0.42, w, h); }
      for (let i = 0, n = T.stars * (flat ? 1 : 5); i < n; i++) { x.globalAlpha = 0.3 + hash(i) * 0.7; x.fillStyle = '#fff'; x.beginPath(); x.arc(hash(i + 50.3) * w, flat ? hash(i + 99) * h * 0.3 : h * (0.12 + hash(i + 99) * 0.31), (0.8 + hash(i + 7) * 1.6) * k, 0, 7); x.fill(); }
      x.globalAlpha = 1;
      if (T.aurora) for (let a = 0; a < 3; a++) {
        const y = h * (0.27 + a * 0.05), gr = x.createLinearGradient(0, y - 60, 0, y + 40), wave = (i) => Math.sin(i / 48 * Math.PI * 2 * (3 + a) + a * 2) * 24;
        gr.addColorStop(0, 'transparent'); gr.addColorStop(0.7, ['#6dffc8', '#9d8bff', '#ff9fe0'][a]); gr.addColorStop(1, 'transparent'); x.globalAlpha = 0.32; x.fillStyle = gr; x.beginPath();
        for (let i = 0; i <= 48; i++) x.lineTo(i / 48 * w, y - 55 + wave(i)); for (let i = 48; i >= 0; i--) x.lineTo(i / 48 * w, y + 42 + wave(i)); x.fill(); x.globalAlpha = 1;
      }
      if (T.moon) for (const mx of [w * 0.3]) { const my = h * 0.385, mr = 40 * (T.moonSize || 1), halo = x.createRadialGradient(mx, my, mr, mx, my, mr * 3.2); halo.addColorStop(0, T.moon + '66'); halo.addColorStop(1, T.moon + '00'); x.fillStyle = halo; x.fillRect(mx - mr * 4, my - mr * 4, mr * 8, mr * 8); x.fillStyle = T.moon; x.beginPath(); x.arc(mx, my, mr, 0, 7); x.fill(); if (T.moonSize > 1.5) { x.fillStyle = 'rgba(90,110,170,.2)'; for (const [a, b, r] of [[-0.35, -0.3, 0.24], [0.3, -0.45, 0.13], [0.35, 0.15, 0.27], [-0.2, 0.4, 0.17], [-0.62, 0.15, 0.1], [0.05, -0.05, 0.09]]) { x.beginPath(); x.arc(mx + a * mr, my + b * mr, r * mr, 0, 7); x.fill(); } } }
      // Soft clouds, two rows of hills, then the town.
      if (!flat) {
        for (let i = 0; i < 26; i++) { const cx = hash(i + 700) * w, cy = h * (0.33 + hash(i + 800) * 0.12), cw = 60 + hash(i + 900) * 130; for (let j = 0; j < 7; j++) { const px = cx + (j - 3) * cw * 0.24, r = cw * (0.32 - Math.abs(j - 3) * 0.06), py = cy - r * 0.3 * hash(i * 9 + j); for (const wrapX of [0, w, -w]) { const g2 = x.createRadialGradient(px + wrapX, py, 0, px + wrapX, py, r); g2.addColorStop(0, 'rgba(255,235,248,.2)'); g2.addColorStop(1, 'rgba(255,235,248,0)'); x.fillStyle = g2; x.fillRect(px + wrapX - r, py - r, r * 2, r * 2); } } }
        for (let row = 0; row < 2; row++) { x.fillStyle = T.hill[row]; x.globalAlpha = row ? 0.75 : 0.5; x.beginPath(); x.moveTo(0, h * edge + 4); for (let i = 0; i <= 192; i++) { const a = i / 192 * Math.PI * 2; x.lineTo(i / 192 * w, h * edge - (row ? 26 : 58) - Math.sin(a * (row ? 11 : 7) + row) * (row ? 12 : 22) - Math.sin(a * (row ? 23 : 17)) * 9); } x.lineTo(w, h * edge + 4); x.fill(); }
      }
      x.fillStyle = T.sky[1]; x.globalAlpha = 0.55;
      if (flat || city) for (let i = 0, px = 0; px < w; i++) { const bw = 20 + hash(i + 300) * 36, bh = (18 + hash(i + 400) * (city ? 110 : 42)) * k; x.fillRect(px, h * edge - bh, bw + 1, bh + 6); px += bw; }
      x.globalAlpha = 1;
    });
    if (!flat) { sky.mapping = THREE.EquirectangularReflectionMapping; sky.generateMipmaps = false; sky.minFilter = THREE.LinearFilter; }
  }

  resize() {
    const w = innerWidth, h = innerHeight;
    this.lens.size(); this.camera.aspect = w / h; this.camera.updateProjectionMatrix(); this.tall = h > w;
    this.particles.mat.uniforms.uScale.value = h * this.renderer.getPixelRatio() * 0.9;
    if (this.theme?.floor) this.paintSky();
  }

  drop(car) { this.scene.remove(car); car.traverse((o) => { if (o.isMesh) { if (!o.geometry.userData.shared) o.geometry.dispose(); if (o.material.map?.userData.own) o.material.map.dispose(); o.material.dispose(); } }); }
  setCar(look) { if (this.car) this.drop(this.car); this.car = buildCar(look); this.car.rotation.order = 'YXZ'; this.scene.add(this.car); }
  /** looks: { racer id: look } for everyone but the player. */
  setRacers(looks) {
    for (const c of this.cars.values()) this.drop(c); this.cars.clear();
    for (const [id, look] of Object.entries(looks)) { const c = buildCar(look); c.rotation.order = 'YXZ'; c.userData.beams.visible = false; this.scene.add(c); this.cars.set(id, c); }
  }
  startRace(race) {
    this.setTheme(race.level.theme, race.level.rain); this.street.build(race.track, this.theme, race.level.rain, this.festive); this.street.group.visible = true;
    this.view = race.me.travel; this.camera.fov = 60;
  }

  /** Put a car on the road: turned, leaning into the bend and tilted with the hill. */
  animate(car, dt, c, T) {
    const u = car.userData, ease = Math.min(1, 9 * dt), steer = c.steer ?? c.slip * 1.4;
    const y = T.height(c.x, c.z) + 0.1, fx = -Math.sin(c.yaw), fz = -Math.cos(c.yaw), slope = (T.height(c.x + fx * 2, c.z + fz * 2) - T.height(c.x - fx * 2, c.z - fz * 2)) / 4;
    car.position.set(c.x, y, c.z); car.rotation.y = c.yaw; car.rotation.x = Math.atan(slope);
    for (const w of u.wheels) w.children[0].rotation.x -= c.v * dt / 0.28;
    u.wheels[0].rotation.y = u.wheels[1].rotation.y = -steer * 0.35 + c.slip * 0.7;
    u.shell.rotation.z += (steer * 0.045 + c.slip * 0.06 - u.shell.rotation.z) * ease;
    u.shell.rotation.x += ((c.boost > 0 ? 0.035 : 0) - u.shell.rotation.x) * ease;
    u.shell.position.y = Math.sin(this.t * 17 + c.x) * 0.008 * Math.min(1, c.v / 10);
    for (const f of u.flames) { f.visible = c.boost > 0; f.scale.set(1, 1, 0.8 + Math.random() * 0.7); }
    this.shine(u);
  }
  smoke(u) { return u.smoke === 'rainbow' ? '#' + new THREE.Color().setHSL((this.t * 0.6) % 1, 0.9, 0.72).getHexString() : u.smoke; }
  shine(u) {
    if (u.party) for (const f of u.flames) for (const m of f.children) m.material.color.setHSL((this.t * 1.3) % 1, 1, 0.6).multiplyScalar(2.6);
    if (u.glow && u.rainbow) u.glow.material.color.setHSL((this.t * 0.25) % 1, 1, 0.6);
    if (u.siren && u.glow) u.glow.material.color.set(this.t % 0.36 < 0.18 ? '#ff1f3f' : '#2f6bff');
  }

  drive(race, dt) {
    this.t += dt;
    const P = this.pools, me = race.me, T = race.track, puff = this.particles, p = this.p, cam = this.camera, tall = this.tall;
    this.stage.visible = false;
    // The camera sits behind the way you are travelling, not where the nose points, so drifts show off the side of the car.
    this.view += wrap(me.travel - me.slip * 0.35 - this.view) * Math.min(1, 7 * dt);
    const fx = -Math.sin(this.view), fz = -Math.cos(this.view), rush = me.boost > 0 ? 1 : 0, ground = T.height(me.x, me.z);
    this.street.draw(me.x, me.z, this.view, this.t);
    if (race.gone !== race.others.length) { race.gone = race.others.length; for (const [id, g] of this.cars) if (!race.others.some((c) => c.id === id)) g.visible = false; }

    this.animate(this.car, dt, me, T); this.car.visible = true; this.car.userData.beams.visible = true;
    for (const c of race.others) {
      const g = this.cars.get(c.id), d = Math.hypot(c.x - me.x, c.z - me.z);
      g.visible = d < 230; if (!g.visible) continue;
      this.animate(g, dt, c, T);
      for (const m of g.userData.fine) m.visible = d < 45;
      if (Math.abs(c.drift) > 0.25 && d < 60 && Math.random() < 0.4) puff.emit(c.x + Math.sin(c.yaw) * 1.3, T.height(c.x, c.z) + 0.4, c.z + Math.cos(c.yaw) * 1.3, { color: '#d9b8e8', size: 0.9, spread: 0.7, up: 0.9, life: 0.7, alpha: 0.22 });
    }
    for (const c of race.traffic) {
      if (Math.hypot(c.x - me.x, c.z - me.z) > 230) continue;
      const y = T.height(c.x, c.z) + 0.1; P['car' + c.look].put(c.x, y, c.z, c.yaw); P.shade.put(c.x, y + 0.04, c.z, c.yaw, 2.8, 1, 5);
      for (const s of [-0.55, 0.55]) { T.at(c.s - 1.85, c.off + s, p); P.brake.put(p.x, y + 0.75, p.z, this.view, 0.65); T.at(c.s - 4.2, c.off + s, p); P.wet.put(p.x, y + 0.05, p.z, p.h, 0.8, 1, 6, RED); }
    }
    const L = T.length, here = ((me.s % L) + L) % L, lap = Math.max(0, Math.floor(me.s / L));
    for (const k of race.pickups) {
      let d = k.s - here; if (d < -L / 2) d += L; if (d > L / 2) d -= L;
      if (d < -6 || d > 150 || k.lap >= (d + here >= L ? lap + 1 : lap)) continue;
      T.at(k.s, k.off, p); const y = T.height(p.x, p.z);
      if (k.kind === 'coin') P.coin.put(p.x, y + 0.85, p.z, this.t * 3 + k.s * 0.15);
      else { P.can.put(p.x, y + 0.3 + Math.sin(this.t * 4) * 0.12, p.z, p.h + Math.sin(this.t * 2) * 0.5, 1.15); P.halo.put(p.x, y + 1.1, p.z, this.view, 3.8); }
    }
    for (const q of Object.values(P)) q.flush();

    this.puff += dt;
    const bx = me.x + Math.sin(me.yaw) * 1.4, bz = me.z + Math.cos(me.yaw) * 1.4, side = Math.cos(me.yaw), sidez = -Math.sin(me.yaw);
    if (this.puff > 0.028 && dt > 0) {
      this.puff = 0;
      if (me.drift > 0) for (const s of [-0.7, 0.7]) puff.emit(bx + side * s, ground + 0.45, bz + sidez * s, { color: this.smoke(this.car.userData), size: 1.15, spread: 0.8, up: 1.2, life: 0.8, alpha: 0.24 });
      if (rush) puff.emit(bx, ground + 0.6, bz, { color: Math.random() < 0.5 ? '#8ff0ff' : '#ff9fd6', size: 0.6, kind: 2, spread: 1.6, up: 1.5, life: 0.45 });
    }
    puff.update(dt, this.t, me.x + fx * 14, ground, me.z + fz * 14);

    const fov = (tall ? 66 : 56) + rush * 12 + Math.max(0, me.v - 28) * 0.28; cam.fov += (fov - cam.fov) * Math.min(1, 5 * dt); cam.updateProjectionMatrix();
    this.shake = Math.max(0, this.shake - dt * 1.6);
    const sh = this.shake * this.shake * 0.5, back = tall ? 7.6 : 6.6, up = tall ? 3.5 : 2.8, cx = me.x - fx * back, cz = me.z - fz * back;
    this.lift = (this.lift ?? ground) + (ground - (this.lift ?? ground)) * Math.min(1, 8 * dt);
    cam.position.set(cx + (Math.random() - 0.5) * sh, Math.max(this.lift, T.height(cx, cz)) + up + (Math.random() - 0.5) * sh, cz);
    this.look.set(me.x + fx * 12, T.height(me.x + fx * 12, me.z + fz * 12) * 0.6 + ground * 0.4 + (tall ? 1.1 : 1.2), me.z + fz * 12); cam.up.set(0, 1, 0); cam.lookAt(this.look); cam.rotateZ(-me.steer * 0.022);
    this.lens.draw();
  }

  /** The turntable behind the title and garage. lift and shift (parts of the screen) move the car up and left, clear of the panels. */
  show(dt, lift = 0, shift = 0) {
    this.t += dt; this.street.group.visible = false; this.stage.visible = true; this.lift = undefined;
    for (const p of Object.values(this.pools)) p.flush();
    for (const c of this.cars.values()) c.visible = false;
    const car = this.car, u = car.userData; car.visible = true; car.position.set(0, 0, 0); car.rotation.set(0, 0, 0); u.shell.rotation.set(0, 0, 0); u.beams.visible = false;
    for (const f of u.flames) f.visible = this.demo === 'flame'; if (this.demo === 'smoke' && Math.random() < 0.6) for (const s of [-0.6, 0.6]) this.particles.emit(s, 0.3, 1.5, { color: this.smoke(u), size: 0.7, spread: 0.5, up: 1, life: 1, alpha: 0.4 });
    u.wheels[0].rotation.y = u.wheels[1].rotation.y = 0; this.shine(u);
    this.particles.update(dt, this.t, 0, 0, 0);
    const cam = this.camera, a = this.t * 0.35 + 2.7, d = this.tall ? 11 : 7.6;
    cam.fov = 40; cam.up.set(0, 1, 0); cam.position.set(Math.sin(a) * d, 2.3, Math.cos(a) * d); cam.lookAt(0, 0.55, 0);
    const w = innerWidth, h = innerHeight; cam.setViewOffset(w, h, w * shift, h * lift, w, h);
    this.lens.draw(); cam.clearViewOffset();
  }
}
