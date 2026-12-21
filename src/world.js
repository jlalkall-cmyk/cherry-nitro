// Draws whatever the rules say. Nothing in here changes the outcome of a level.
import * as THREE from 'three';
import { Lens, neonStudio } from './lens.js';
import { buildCar, streetCars } from './car.js';
import { THEMES } from './themes.js';
import { Particles } from './particles.js';
import * as M from './models.js';

const VIEW = 225, STEP = 9;
const hash = (n) => { const s = Math.sin(n * 127.1 + 3.7) * 43758.5453; return s - Math.floor(s); };

/** Many copies of one shape, refilled every frame with whatever is in view. */
class Pool {
  constructor(scene, geo, mat, max, order = 0) {
    this.mesh = new THREE.InstancedMesh(geo, mat, max); this.mesh.frustumCulled = false; this.mesh.renderOrder = order; this.max = max; this.n = 0;
    scene.add(this.mesh);
  }
  put(x, y, z, ry = 0, s = 1, sy = s, rx = 0, color = null, sz = s) {
    if (this.n >= this.max) return;
    const o = Pool.o; o.position.set(x, y, z); o.rotation.set(rx, ry, 0); o.scale.set(s, sy, sz); o.updateMatrix();
    if (color) this.mesh.setColorAt(this.n, color);
    this.mesh.setMatrixAt(this.n++, o.matrix);
  }
  flush() {
    this.mesh.count = this.n; this.mesh.visible = this.n > 0; this.n = 0;
    this.mesh.instanceMatrix.needsUpdate = true; if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;
  }
}
Pool.o = new THREE.Object3D();

const canvas = (w, h, draw) => {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
};

export class World {
  constructor(el) {
    const r = this.renderer = new THREE.WebGLRenderer({ canvas: el, antialias: true, powerPreference: 'high-performance' });
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(60, 1, 0.3, 420);
    this.scene.environment = neonStudio(r); this.scene.environmentIntensity = 0.9;
    this.lens = new Lens(r, this.scene, this.camera);
    this.hemi = new THREE.HemisphereLight(); this.sun = new THREE.DirectionalLight(); this.sun.position.set(-6, 10, 7);
    this.scene.add(this.hemi, this.sun);
    this.particles = new Particles(this.scene);
    this.t = 0; this.shake = 0; this.pools = {}; this.look = new THREE.Vector3(); this.bendX = 0; this.puff = 0;
    this.buildGround(); this.buildPools(); this.buildStage();
    this.setTheme('neon');
    this.resize(); addEventListener('resize', () => this.resize());
  }

  buildGround() {
    const flat = (w, x, y, mat) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, 260, 1, 90).rotateX(-Math.PI / 2).translate(x, y, -115), mat); m.frustumCulled = false; this.road.add(m); return m; };
    const basic = (o) => M.bendy(new THREE.MeshBasicMaterial(o));
    this.road = new THREE.Group(); this.scene.add(this.road);
    this.groundMat = basic({}); flat(420, 0, -0.06, this.groundMat);
    this.seaMat = basic({}); this.sea = flat(200, 118, -0.03, this.seaMat);
    this.walkMat = basic({}); flat(15, 0, -0.01, this.walkMat);
    this.roadMat = basic({}); flat(11.4, 0, 0.0, this.roadMat);
    this.edgeMat = basic({}); flat(0.16, -5.6, 0.02, this.edgeMat); flat(0.16, 5.6, 0.02, this.edgeMat);
    this.edgeGlow = basic({ transparent: true, opacity: 0.22, blending: THREE.AdditiveBlending, depthWrite: false }); flat(1.3, -5.6, 0.03, this.edgeGlow); flat(1.3, 5.6, 0.03, this.edgeGlow);
  }

  buildPools() {
    const p = (name, geo, mat, max, order) => (this.pools[name] = new Pool(this.scene, geo, mat, max, order));
    const solid = this.solid = M.bendy(new THREE.MeshLambertMaterial({ vertexColors: true }));
    this.seasonal = ['trees', 'tall', 'house-a', 'house-b', 'house-c', 'house-d', 'fountain'];
    const from = { trees: 'grass-trees', tall: 'grass-trees-tall', fountain: 'pavement-fountain' };
    this.sources = {};
    for (const n of this.seasonal) { this.sources[n] = from[n] || n.replace('house', 'building-small'); p(n, M.kenney(this.sources[n]), solid, 60); }
    p('palm', M.palmGeo(), solid, 60); p('lamp', M.lampGeo(), solid, 30);
    streetCars().forEach((c, i) => p('car' + i, c.geo, c.mat, 24));
    p('ramp', M.rampTruck(), solid, 8);
    const shiny = M.bendy(new THREE.MeshLambertMaterial({ vertexColors: true, emissive: '#7a4a10', emissiveIntensity: 0.55 }));
    p('coin', M.coinGeo(), shiny, 90); p('fuel', M.fuelGeo(), solid, 6);

    const windows = canvas(128, 256, (x, w, h) => {
      x.fillStyle = '#fff'; x.fillStyle = '#4a3a86'; x.fillRect(0, 0, w, h);
      for (let j = 0; j < 16; j++) for (let i = 0; i < 8; i++) {
        const v = hash(i * 31 + j * 7);
        x.fillStyle = v < 0.4 ? '#33276a' : ['#ffd98a', '#ff9fd0', '#8fe9ff', '#fff0c4'][Math.floor(v * 40) % 4]; x.fillRect(i * 16 + 3, j * 16 + 4, 10, 9);
      }
    });
    p('tower', new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), M.bendy(new THREE.MeshBasicMaterial({ map: windows })), 90);
    ['heart', 'BOBA', 'LOVE', 'cat', 'NOODLES'].forEach((s, i) => p('sign' + i, new THREE.PlaneGeometry(4, 2.4), M.bendy(new THREE.MeshBasicMaterial({ map: this.sign(s, i), transparent: true, depthWrite: false })), 14, 3));

    const glow = (color, opacity = 1, blending = THREE.AdditiveBlending) => M.bendy(new THREE.MeshBasicMaterial({ map: M.softTexture(), color, opacity, transparent: true, blending, depthWrite: false }));
    p('halo', new THREE.PlaneGeometry(1, 1), glow('#ffd9a0', 0.8), 40, 4);
    p('pool', new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), glow('#ffb9d8', 0.35), 40, 2);
    p('brake', new THREE.PlaneGeometry(1, 1), glow('#ff3050', 0.9), 120, 4);
    p('wet', new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), glow('#ffffff', 0.3), 150, 2);
    p('blink', new THREE.PlaneGeometry(1, 1), glow('#ffb000', 1), 30, 4);
    p('shade', new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), glow('#000000', 0.5, THREE.NormalBlending), 60, 1);
    this.archMat = M.bendy(new THREE.MeshBasicMaterial({ color: '#fff' }));
    p('arch', new THREE.TorusGeometry(7, 0.13, 8, 40, Math.PI), this.archMat, 4);
    const check = canvas(256, 64, (x) => { for (let i = 0; i < 16; i++) for (let j = 0; j < 4; j++) { x.fillStyle = (i + j) % 2 ? '#fff6f0' : '#ff5c8f'; x.fillRect(i * 16, j * 16, 16, 16); } });
    const checkMat = M.bendy(new THREE.MeshBasicMaterial({ map: check, side: THREE.DoubleSide }));
    p('finish', new THREE.PlaneGeometry(11.2, 2.8).rotateX(-Math.PI / 2), checkMat, 1); p('banner', new THREE.PlaneGeometry(11.4, 1.5, 8, 1), checkMat, 1);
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
    this.ring = new THREE.Mesh(new THREE.TorusGeometry(3.12, 0.05, 10, 90).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ff5c9d' }));
    const halo = new THREE.Mesh(new THREE.PlaneGeometry(13, 13).rotateX(-Math.PI / 2).translate(0, -0.28, 0), new THREE.MeshBasicMaterial({ map: M.softTexture(), color: '#ff4fa3', opacity: 0.35, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
    s.add(disc, this.ring, halo);
  }

  setTheme(name, rain = false) {
    const T = this.theme = THEMES[name]; this.themeName = name;
    if (this.seasonName !== name) {
      this.seasonName = name;
      for (const n of this.seasonal) { const m = this.pools[n].mesh; m.geometry.dispose(); m.geometry = M.reseason(M.kenney(this.sources[n]), T.leaf, T.lawn); }
    }
    this.hemi.color.set(T.hemi[0]); this.hemi.groundColor.set(T.hemi[1]); this.hemi.intensity = T.hemi[2];
    this.sun.color.set(T.sun[0]); this.sun.intensity = T.sun[1];
    this.groundMat.color.set(T.ground); this.edgeMat.color.set(T.edge); this.edgeGlow.color.set(T.edge); this.archMat.color.set(T.edge);
    this.walkMat.color.set(T.road).lerp(new THREE.Color('#ffffff'), 0.22);
    this.sea.visible = !!T.sea; if (T.sea) this.seaMat.color.set(T.sea);
    this.roadMat.map?.dispose();
    this.roadMat.map = canvas(256, 256, (x) => {
      x.fillStyle = T.road; x.fillRect(0, 0, 256, 256);
      for (let i = 0; i < 260; i++) { x.fillStyle = `rgba(255,255,255,${0.03 * Math.random()})`; x.fillRect(Math.random() * 256, Math.random() * 256, 3, 6); }
      if (rain) for (const [px, c] of [[40, T.edge], [128, '#ff8fcf'], [210, T.edge]]) {
        const g = x.createLinearGradient(px - 40, 0, px + 40, 0); g.addColorStop(0, 'transparent'); g.addColorStop(0.5, c); g.addColorStop(1, 'transparent');
        x.globalAlpha = 0.22; x.fillStyle = g; x.fillRect(px - 40, 0, 80, 256); x.globalAlpha = 1;
      }
      x.fillStyle = T.line; x.globalAlpha = 0.8; for (const l of [-2.7, 0, 2.7]) x.fillRect(128 + l / 11.4 * 256 - 2, 60, 4, 110); x.globalAlpha = 1;
    });
    const map = this.roadMat.map; map.wrapT = THREE.RepeatWrapping; map.repeat.set(1, 260 / 11); map.anisotropy = 8; this.roadMat.needsUpdate = true;
    this.scene.fog = new THREE.Fog(T.sky[2], 60, 215);
    this.particles.setAir(rain ? 'rain' : T.air);
    this.paintSky();
  }

  paintSky() {
    const T = this.theme, a = innerWidth / innerHeight;
    this.scene.background?.dispose?.();
    const horizon = 0.5;
    this.scene.background = canvas(Math.round(1024 * Math.min(1.8, a)), 1024, (x, w, h) => {
      const g = x.createLinearGradient(0, 0, 0, h * horizon); T.sky.forEach((c, i) => g.addColorStop([0, 0.62, 1][i], c));
      x.fillStyle = g; x.fillRect(0, 0, w, h);
      if (T.floor) { const f = x.createLinearGradient(0, h * 0.42, 0, h * 0.62); f.addColorStop(0, T.sky[2]); f.addColorStop(1, T.floor); x.fillStyle = f; x.fillRect(0, h * 0.42, w, h); }
      for (let i = 0; i < T.stars; i++) { x.globalAlpha = 0.3 + hash(i) * 0.7; x.fillStyle = '#fff'; x.beginPath(); x.arc(hash(i + 50) * w, hash(i + 99) * h * 0.3, 0.8 + hash(i + 7) * 1.8, 0, 7); x.fill(); }
      x.globalAlpha = 1;
      if (T.aurora) for (let k = 0; k < 3; k++) {
        const y = h * (0.13 + k * 0.07), gr = x.createLinearGradient(0, y - 70, 0, y + 50);
        gr.addColorStop(0, 'transparent'); gr.addColorStop(0.7, ['#6dffc8', '#9d8bff', '#ff9fe0'][k]); gr.addColorStop(1, 'transparent');
        x.globalAlpha = 0.3; x.fillStyle = gr; x.beginPath(); x.moveTo(0, y - 60);
        for (let i = 0; i <= 20; i++) x.lineTo(i / 20 * w, y - 60 + Math.sin(i * 0.6 + k * 2) * 26);
        for (let i = 20; i >= 0; i--) x.lineTo(i / 20 * w, y + 50 + Math.sin(i * 0.6 + k * 2) * 26);
        x.fill(); x.globalAlpha = 1;
      }
      if (!T.moon) return;
      const mx = w * 0.74, my = h * 0.22, mr = 46, halo = x.createRadialGradient(mx, my, mr, mx, my, mr * 3);
      halo.addColorStop(0, T.moon + '66'); halo.addColorStop(1, T.moon + '00'); x.fillStyle = halo; x.fillRect(0, 0, w, h * 0.5);
      x.fillStyle = T.moon; x.beginPath(); x.arc(mx, my, mr, 0, 7); x.fill();
      x.fillStyle = T.sky[1]; x.globalAlpha = 0.55; // skyline
      for (let i = 0, px = 0; px < w; i++) { const bw = 22 + hash(i + 300) * 40, bh = 20 + hash(i + 400) * (this.themeName === 'neon' ? 120 : 46); x.fillRect(px, h * horizon - bh, bw + 1, bh + 4); px += bw; }
      x.globalAlpha = 1;
    });
  }

  resize() {
    const w = innerWidth, h = innerHeight;
    this.lens.size(); this.camera.aspect = w / h; this.tall = h > w;
    this.particles.mat.uniforms.uScale.value = h * this.renderer.getPixelRatio() * 0.9;
    this.paintSky();
  }

  setCar(slot, look) {
    if (this[slot]) { this.scene.remove(this[slot]); this[slot].traverse((o) => { if (o.isMesh) { if (!o.geometry.userData.shared) o.geometry.dispose(); o.material.dispose(); } }); }
    this[slot] = look ? buildCar(look) : null;
    if (look) this.scene.add(this[slot]);
  }

  animateCar(car, dt, { speed, steer = 0, drift = 0, boost = 0, y = 0 }) {
    const u = car.userData;
    for (const w of u.wheels) w.children[0].rotation.x -= speed * dt / 0.28;
    u.wheels[0].rotation.y = u.wheels[1].rotation.y = -steer * 0.05 + drift * 0.4;
    const ease = Math.min(1, 9 * dt);
    car.rotation.y += (-steer * 0.032 - drift * 0.36 - car.rotation.y) * ease;
    u.shell.rotation.z += (steer * 0.012 + drift * 0.05 - u.shell.rotation.z) * ease;
    u.shell.rotation.x += ((boost ? 0.05 : 0) + (y > 0 ? 0.1 : 0) - u.shell.rotation.x) * ease;
    u.shell.position.y = Math.sin(this.t * 17) * 0.008 * Math.min(1, speed / 10);
    u.shadow.position.y = 0.03 - y; u.shadow.scale.setScalar(1 / (1 + y * 0.3)); u.beams.visible = y < 0.3 && speed > 0.5;
    if (u.siren && u.glow) u.glow.material.color.set(this.t % 0.36 < 0.18 ? '#ff1f3f' : '#2f6bff');
    if (u.glow) { u.glow.position.y = 0.05 - y; if (u.rainbow) u.glow.material.color.setHSL((this.t * 0.25) % 1, 1, 0.6); }
    for (const f of u.flames) { f.visible = boost > 0; f.scale.set(1, 1, 0.8 + Math.random() * 0.7); }
  }

  scenery(z) {
    const P = this.pools, T = this.theme;
    const choose = (list, r) => { let sum = 0; for (const a of list) sum += a[1]; r *= sum; for (const a of list) if ((r -= a[1]) < 0) return a[0]; return list[0][0]; };
    const put = (kind, out, d, side, h, i) => {
      const x = out * side;
      const face = side > 0 ? -Math.PI / 2 : Math.PI / 2;
      if (kind === 'tower') { const w = 6 + h * 4; P.tower.put(x + side * (w / 2 - 2), 0, d, 0, w, 12 + hash(i + 5) * 26, 0, World.tint.setHSL(0.72 + hash(i + 9) * 0.25, 0.45, 0.72)); }
      else if (kind === 'sign') { P['sign' + Math.floor(h * 5)].put(x - side * 1.6, 3.6, d, 0, 1.05); }
      else if (kind === 'palm') P.palm.put(x - side * 1.4, 0, d, h * 6, 0.9 + h * 0.4);
      else if (kind === 'fountain') P.fountain.put(x, 0, d, 0, 7);
      else if (kind === 'trees' || kind === 'tall') P[kind].put(x, -0.02, d, Math.floor(h * 4) * Math.PI / 2, 7.5, 7.5 * (0.9 + h * 0.5));
      else P[kind].put(x, 0, d, face, 8, 7.4);
    };
    for (let i = Math.floor((z - 14) / STEP); i < (z + VIEW) / STEP; i++) {
      const d = z - i * STEP;
      for (const side of [-1, 1]) {
        const k = i * 2 + (side > 0 ? 1 : 0), a = hash(k), b = hash(k + 777);
        if (T.sea && side > 0) { if (i % 2) put('palm', 11, d, side, b, k); continue; }
        put(choose(T.near, a), 12.2, d, side, b, k);
        if (hash(k + 31) < 0.6) put(choose(T.far, b), 21 + a * 4, d - 3, side, a, k + 1);
      }
      if (i % 3 === 0) {
        const side = i % 2 ? 1 : -1;
        P.lamp.put(side * 7, 0, d, side > 0 ? 0 : Math.PI); P.halo.put(side * 5.7, 4.85, d, 0, 2.6); P.pool.put(side * 4.6, 0.04, d, 0, 9); P.wet.put(side * 4.9, 0.045, d + 5, 0, 1.6, 1, 0, World.warm, 15);
      }
      if (i % 44 === 30) P.arch.put(0, 0, d, 0, 1);
    }
  }

  drive(run, dt) {
    this.t += dt;
    const P = this.pools, z = run.z, car = this.car, puff = this.particles;
    this.road.visible = true; this.stage.visible = false;
    this.bendX += (run.curve * 0.0026 - this.bendX) * Math.min(1, 2.2 * dt);
    M.bend.value.set(this.bendX, -0.00085);
    this.roadMat.map.offset.y = (z / 11) % 1;
    this.scenery(z);

    for (const c of run.traffic) {
      const d = z - c.z; if (d < -VIEW || d > 14) continue;
      const lean = c.turn ? -c.turn * 0.12 : 0, name = c.kind === 'ramp' ? 'ramp' : 'car' + c.look;
      P[name].put(c.x, c.y, d, c.spin + lean, 1, 1, c.hit ? c.hit * 3 : 0);
      P.shade.put(c.x, 0.03, d, 0, 2.6, 4);
      if (!c.hit) for (const s of [-0.55, 0.55]) { P.brake.put(c.x + s, 0.78, d + 1.8, 0, 0.62); P.wet.put(c.x + s, 0.04, d + 4.3, 0, 0.75, 1, 0, World.red, 6); }
      if (c.blink && this.t % 0.4 < 0.22) P.blink.put(c.x + c.turn * 0.75, 0.9, d + 1.8, 0, 1.9);
    }
    for (const p of run.pickups) {
      const d = z - p.z; if (p.got || d < -150 || d > 8) continue;
      if (p.kind === 'coin') P.coin.put(p.x, 0.75 + p.y, d, this.t * 3 + p.z * 0.15);
      else { P.fuel.put(p.x, 0.15 + Math.sin(this.t * 4) * 0.12, d, Math.sin(this.t * 2) * 0.5, 1.05); P.halo.put(p.x, 0.9, d - 0.3, 0, 3.4); }
    }
    const end = z - run.length;
    if (end > -VIEW) { P.finish.put(0, 0.03, end); P.arch.put(0, 0, end); P.banner.put(0, 6.1, end + 0.2); }
    for (const p of Object.values(P)) p.flush();

    car.position.set(run.x, run.y, 0);
    car.visible = !(run.safe > 0 && this.t % 0.16 < 0.06 && !run.done);
    this.animateCar(car, dt, { speed: run.v, steer: run.vx, drift: run.drift, boost: run.boost, y: run.y });
    if (this.other) {
      const chase = run.gap !== null, o = this.other;
      if (chase) {
        // Waffles only comes into shot when he is nearly on you.
        const near = Math.max(0, 1 - run.gap / 22);
        o.visible = near > 0; o.position.set(run.x > 0 ? run.x - 2.5 : run.x + 2.5, 0, 9 - near * 6.5);
        this.animateCar(o, dt, { speed: run.v, steer: run.vx * 0.6, drift: run.drift * 0.7 });
      } else {
        const r = run.rival; o.visible = z - r.z > -VIEW && z - r.z < 12; o.position.set(r.x, 0, z - r.z);
        this.animateCar(o, dt, { speed: r.v, steer: r.vx, drift: run.drift * 0.5 });
      }
    }

    this.puff += dt;
    if (this.puff > 0.03) {
      this.puff = 0;
      if (Math.abs(run.drift) > 0.3 && run.y === 0) for (const s of [-0.75, 0.75]) puff.emit(run.x + s, 0.2, 1.2, { color: '#ff9fd0', size: 1, spread: 0.8, up: 1.1, back: 9, life: 0.7, alpha: 0.34 });
      if (run.boost > 0) puff.emit(run.x + (Math.random() - 0.5), 0.5, 1.8, { color: Math.random() < 0.5 ? '#8ff0ff' : '#ff9fd6', size: 0.55, kind: 2, spread: 1.4, up: 1.5, back: 16, life: 0.4 });
    }
    puff.update(dt, run.v, this.t);

    const cam = this.camera, tall = this.tall, rush = run.boost > 0 ? 1 : 0;
    const fov = (tall ? 64 : 52) + rush * 13 + Math.max(0, run.v - 30) * 0.25;
    cam.fov += (fov - cam.fov) * Math.min(1, 5 * dt); cam.updateProjectionMatrix();
    this.shake = Math.max(0, this.shake - dt * 1.6);
    const sh = this.shake * this.shake * 0.6;
    const follow = Math.min(1, 8 * dt);
    this.camX = (this.camX ?? 0) + (run.x * (tall ? 0.86 : 0.7) - (this.camX ?? 0)) * follow;
    cam.position.set(this.camX + (Math.random() - 0.5) * sh, (tall ? 4.1 : 3.1) + run.y * 0.4 + (Math.random() - 0.5) * sh, tall ? 8.9 : 7.2);
    this.look.set(this.camX * 0.9 + run.curve * 1.2, tall ? 1.1 : 1, -12); cam.up.set(-run.curve * 0.05, 1, 0); cam.lookAt(this.look);
    this.lens.draw();
  }

  /** The turntable behind the title and garage. lift and shift (parts of the screen) move the car up and left, clear of the panels. */
  show(dt, lift = 0, shift = 0) {
    this.t += dt; M.bend.value.set(0, 0);
    this.road.visible = false; this.stage.visible = true;
    for (const p of Object.values(this.pools)) p.flush();
    if (this.other) this.other.visible = false;
    this.car.visible = true; this.car.position.set(0, 0, 0);
    this.animateCar(this.car, dt, { speed: 0 }); this.car.rotation.y = 0;
    this.particles.update(dt, 0, this.t);
    const cam = this.camera, a = this.t * 0.35 + 2.7, d = this.tall ? 11 : 7.6;
    cam.fov = 40; cam.up.set(0, 1, 0); cam.position.set(Math.sin(a) * d, 2.3, Math.cos(a) * d); cam.lookAt(0, 0.55, 0);
    const w = innerWidth, h = innerHeight; cam.setViewOffset(w, h, w * shift, h * lift, w, h);
    this.lens.draw(); cam.clearViewOffset();
  }
}
World.tint = new THREE.Color(); World.red = new THREE.Color('#ff2048'); World.warm = new THREE.Color('#ffb08a');
