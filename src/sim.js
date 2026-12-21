// The driving rules. No graphics in here, so tests can play whole levels.
import { ROAD, DRIVE, UPGRADES, PETS, CARS, PARTS, ROUTES } from './data.js';
import { rng } from './rng.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const AHEAD = 230;

/** Final stats from the car, the upgrades and the garage-built parts. */
export function carStats({ car = 'cherry', upgrades = {}, parts = {} }) {
  const c = CARS[car], u = (k) => (upgrades[k] || 0) * UPGRADES[k].per;
  const part = { speed: 0, grip: 0, nitro: 0, tank: 0 };
  for (const p of PARTS) part[p.stat] += (parts[p.id] || 0) * p.per;
  return {
    speed: DRIVE.baseSpeed + c.speed + u('engine') + part.speed,
    grip: c.grip * (1 + u('tyres') + part.grip),
    boost: DRIVE.boostTime * c.nitro * (1 + u('nitro') + part.nitro),
    tank: DRIVE.tank + c.tank + u('tank') + part.tank,
    hearts: DRIVE.hearts + Math.floor(u('bumper')),
  };
}

export class Run {
  constructor(level, { route = null, pet = 'mochi', stats, seed = 1 }) {
    const r = ROUTES[route] || { length: 1, traffic: 1, coins: 1, ramps: 1 };
    Object.assign(this, {
      level, route: r, stats, pet: PETS[pet], rand: rng(seed + level.n * 97),
      length: Math.round(level.length * r.length), z: 0, v: stats.speed * 0.5, x: 0, vx: 0, y: 0, vy: 0, target: 0,
      fuel: stats.tank, hearts: stats.hearts, shield: PETS[pet].shield || 0, nitro: 34, boost: 0, safe: 0,
      time: 0, coins: 0, coinsSeen: 0, caught: 0, bumps: 0, nearMisses: 0, curve: 0, drift: 0, done: null, stars: 0, events: [],
      traffic: [], pickups: [], nextRow: 70, nextCoins: 45, nextCan: DRIVE.canEvery * 0.7, sinceRamp: 0, id: 0,
    });
    this.makeCurves();
    this.rival = level.kind === 'race' ? { z: 5, x: 1.35, vx: 0, v: stats.speed * 0.5, lane: 2 } : null;
    if (this.rival) this.x = this.target = -1.35;
    this.gap = level.kind === 'chase' ? 42 : null;
  }

  makeCurves() {
    this.bends = [];
    let z = 120, side = this.rand() < 0.5 ? -1 : 1;
    while (z < this.length) {
      const len = 110 + this.rand() * 130;
      this.bends.push({ z, len, amount: side * this.level.curve * (0.5 + 0.5 * this.rand()) });
      z += len + 50 + this.rand() * 110;
      side = this.rand() < 0.75 ? -side : side;
    }
  }

  curveAt(z) {
    for (const b of this.bends) if (z >= b.z && z < b.z + b.len) return b.amount * Math.sin(Math.PI * (z - b.z) / b.len);
    return 0;
  }

  emit(type, data) { this.events.push({ type, ...data }); }

  fireNitro() {
    if (this.done || this.nitro < 33 || this.boost > 0) return false;
    this.nitro = Math.max(0, this.nitro - 33.3);
    this.boost = this.stats.boost;
    this.emit('boost');
    return true;
  }

  spawn() {
    const { level, rand } = this;
    const horizon = this.z + AHEAD, moved = DRIVE.trafficSpeed * this.time;
    // Traffic rows all move at one speed, so rows never close up and a way through always exists.
    while (this.nextRow + moved < horizon) {
      const z = this.nextRow + moved;
      const crowd = level.crowd * this.route.traffic;
      const count = 1 + (rand() < crowd * 1.5 ? 1 : 0) + (rand() < crowd * 0.7 - 0.1 ? 1 : 0);
      const lanes = [0, 1, 2, 3].map((l) => [rand(), l]).sort((a, b) => a[0] - b[0]).map((a) => a[1]).slice(0, count);
      this.sinceRamp++;
      const ramp = this.sinceRamp > 5 && rand() < 0.3 * this.route.ramps;
      if (ramp) this.sinceRamp = 0;
      lanes.forEach((lane, i) => {
        const car = { id: this.id++, kind: ramp && i === 0 ? 'ramp' : 'car', look: Math.floor(rand() * 5), z: z + (rand() - 0.5) * 7, lane, x: ROAD.lanes[lane], turn: 0, passed: false, hit: 0, y: 0, spin: 0 };
        if (car.kind === 'car' && count <= 2 && rand() < level.laneChange) {
          const to = lane + (rand() < 0.5 ? -1 : 1);
          if (to >= 0 && to < 4 && !lanes.includes(to)) car.turn = to - lane;
        }
        this.traffic.push(car);
      });
      this.nextRow += level.rowGap * (0.85 + rand() * 0.4) / Math.sqrt(this.route.traffic);
    }
    while (this.nextCoins < Math.min(horizon, this.length - 40)) {
      const lane = Math.floor(rand() * 4);
      const step = rand() < 0.45 ? (lane < 2 ? 1 : -1) : 0;
      for (let i = 0; i < DRIVE.coinLine; i++) {
        const t = i / (DRIVE.coinLine - 1);
        this.pickups.push({ kind: 'coin', z: this.nextCoins + i * 4.5, x: ROAD.lanes[lane] + step * 2.7 * t, y: 0 });
      }
      this.coinsSeen += DRIVE.coinLine;
      this.nextCoins += DRIVE.coinLineEvery / this.route.coins * (0.8 + rand() * 0.4);
    }
    while (this.nextCan < Math.min(horizon, this.length - 60)) {
      this.pickups.push({ kind: 'fuel', z: this.nextCan, x: ROAD.lanes[Math.floor(rand() * 4)], y: 0 });
      this.nextCan += DRIVE.canEvery * (0.85 + rand() * 0.3);
    }
  }

  step(dt) {
    if (this.done) return;
    const { stats, level } = this;
    this.time += dt;
    this.spawn();

    const top = stats.speed * (this.boost > 0 ? DRIVE.boostMult : 1);
    this.boost = Math.max(0, this.boost - dt);
    this.safe = Math.max(0, this.safe - dt);
    const pull = this.boost > 0 ? DRIVE.accel * 3.2 : DRIVE.accel;
    this.v += clamp(top - this.v, -14 * dt, pull * dt);
    this.z += this.v * dt;
    this.fuel -= dt;

    // Steering chases the finger. Curves push the car wide; grip fights back.
    const wet = level.rain ? DRIVE.rainGrip + 0.2 * clamp(stats.grip - 1, 0, 1) : 1;
    const grip = stats.grip * wet;
    this.curve = this.curveAt(this.z);
    const max = DRIVE.lateral * grip * (this.y > 0 ? 0.6 : 1);
    this.target = clamp(this.target, -ROAD.half + 0.9, ROAD.half - 0.9);
    const want = clamp((this.target - this.x) * 7, -max, max) - this.curve * DRIVE.curvePush * (this.v / 31) / grip;
    this.vx += (want - this.vx) * Math.min(1, DRIVE.lateralAccel * grip * dt);
    this.x = clamp(this.x + this.vx * dt, -ROAD.half + 0.7, ROAD.half - 0.7);
    const drifting = Math.abs(this.curve) > 0.28 && this.y === 0 && this.v > 20;
    const slide = drifting ? Math.sign(this.curve) * Math.min(1, Math.abs(this.curve) * 1.3) : 0;
    this.drift += (slide - this.drift) * Math.min(1, 5 * dt);
    if (drifting) this.addNitro(DRIVE.nitroDrift * Math.abs(this.curve) * dt);

    if (this.y > 0 || this.vy > 0) {
      this.vy -= DRIVE.gravity * dt;
      this.y += this.vy * dt;
      if (this.y <= 0) { this.y = 0; this.vy = 0; this.emit('land'); }
    }

    this.stepTraffic(dt);
    if (this.done) return;
    this.stepPickups(dt);
    if (this.rival) this.stepRival(dt);
    if (this.gap !== null) {
      // Waffles sprints if he falls far back, so the chase stays close.
      this.gap = Math.min(75, this.gap + (this.v - level.copSpeed * (this.gap > 55 ? 1.12 : 1)) * dt);
      if (this.gap <= 0) return this.finish('caught');
    }
    if (this.rival && this.rival.z >= this.length && this.rival.z > this.z) return this.finish('beaten');
    if (this.z >= this.length) return this.finish('win');
    if (this.fuel <= 0) return this.finish('fuel');
  }

  addNitro(n) {
    const before = Math.floor(this.nitro / 33.3);
    this.nitro = Math.min(100, this.nitro + n);
    if (Math.floor(this.nitro / 33.3) > before) this.emit('charge');
  }

  stepTraffic(dt) {
    for (const c of this.traffic) {
      if (c.hit) {
        c.hit += dt; c.z += c.hv * dt; c.x += c.hx * dt; c.spin += c.hs * dt;
        c.y = Math.max(0, 5 * c.hit - 6 * c.hit * c.hit);
        c.hv *= 1 - 1.2 * dt;
        continue;
      }
      c.z += DRIVE.trafficSpeed * dt;
      const dz = c.z - this.z;
      if (c.turn && dz < 85) {
        c.blink = true;
        if (dz < 62) {
          const to = ROAD.lanes[c.lane + c.turn];
          c.x += clamp(to - c.x, -3 * dt, 3 * dt);
          if (Math.abs(to - c.x) < 0.01) { c.lane += c.turn; c.turn = 0; c.blink = false; }
        }
      }
      const dx = Math.abs(c.x - this.x);
      if (Math.abs(dz) < DRIVE.hitZ && dx < DRIVE.hitX && this.y < 1.1) {
        if (c.kind === 'ramp') {
          if (this.y === 0 && dz > 0 && this.vy <= 0) this.jump();
        } else if (this.boost > 0) this.smash(c);
        else if (this.safe === 0) this.bump(c);
        if (this.done) return;
      }
      if (!c.passed && dz < -0.5) {
        c.passed = true;
        if (dx < DRIVE.nearX && !c.hit && this.y < 1 && this.safe === 0) {
          this.nearMisses++;
          this.addNitro(DRIVE.nitroNear * (this.pet.near || 1));
          this.emit('near', { side: Math.sign(c.x - this.x) });
        }
      }
    }
    if (this.traffic.length && (this.traffic[0].z < this.z - 30 || this.traffic[0].hit > 1.6)) this.traffic = this.traffic.filter((c) => c.z > this.z - 25 && c.hit < 1.6);
  }

  jump() {
    this.vy = DRIVE.jumpSpeed; this.y = 0.01;
    const air = 2 * DRIVE.jumpSpeed / DRIVE.gravity;
    for (let i = 0; i < 6; i++) {
      const t = air * (0.18 + 0.12 * i);
      this.pickups.push({ kind: 'coin', z: this.z + this.v * t, x: this.x, y: DRIVE.jumpSpeed * t - DRIVE.gravity * t * t / 2, bonus: true });
    }
    this.emit('jump');
  }

  knock(c, v, side, spin) {
    c.hit = 0.001; c.hv = v; c.hx = (c.x >= this.x ? 1 : -1) * side; c.hs = spin; c.turn = 0; c.blink = false;
  }

  smash(c) {
    this.knock(c, this.v * 1.15, 9, 7);
    this.coins += 2;
    this.emit('smash');
  }

  bump(c) {
    this.knock(c, this.v * 0.9, 6, 4);
    this.safe = DRIVE.invulnerable;
    if (this.shield > 0) { this.shield--; this.emit('shield'); return; }
    this.v *= DRIVE.hitSlow; this.hearts--; this.bumps++;
    this.emit('bump');
    if (this.hearts <= 0) this.finish('crash');
  }

  stepPickups(dt) {
    const reach = this.pet.magnet || 1.3;
    for (const p of this.pickups) {
      if (p.got) continue;
      const dz = p.z - this.z;
      if (dz < -8) { p.got = true; continue; }
      if (dz > 14) continue;
      const dx = this.x - p.x;
      if (p.kind === 'coin' && dz < 11 && Math.abs(dx) < reach) p.x += dx * Math.min(1, 11 * dt);
      if (Math.abs(dz) < 1.9 && Math.abs(this.x - p.x) < 1.45 && Math.abs(this.y - p.y) < 1.7) {
        p.got = true;
        if (p.kind === 'coin') {
          this.coins++; if (!p.bonus) this.caught++;
          this.addNitro(DRIVE.nitroCoin); this.emit('coin');
        } else { this.fuel = Math.min(this.stats.tank + DRIVE.canFuel, this.fuel + DRIVE.canFuel); this.emit('fuel'); }
      }
    }
    if (this.pickups.length > 60) this.pickups = this.pickups.filter((p) => !p.got);
  }

  stepRival(dt) {
    const r = this.rival, lead = r.z - this.z;
    const band = clamp(-lead / 90, -0.07, 0.05);
    r.v += clamp(this.level.rivalSpeed * (1 + band) - r.v, -12 * dt, 10 * dt);
    r.z += r.v * dt;
    // Head for the nearest lane with nothing in it soon.
    let best = r.lane, bestCost = 1e9;
    for (let i = 0; i < 4; i++) {
      const x = ROAD.lanes[i];
      let cost = Math.abs(i - r.lane);
      for (const c of this.traffic) if (!c.hit && Math.abs(c.x - x) < 2 && c.z > r.z - 3 && c.z < r.z + 34) cost += 12;
      if (Math.abs(lead) < 7 && Math.abs(x - this.x) < 2.2) cost += 5;
      if (cost < bestCost) { bestCost = cost; best = i; }
    }
    r.lane = best;
    r.vx = clamp((ROAD.lanes[best] - r.x) * 5, -9, 9);
    r.x += r.vx * dt;
  }

  finish(result) {
    this.done = result;
    if (result === 'win') this.stars = 1 + (this.bumps <= 1 ? 1 : 0) + (this.caught >= this.coinsSeen * 0.5 ? 1 : 0);
    this.emit('done', { result });
  }
}

/** A plain robot driver, used by the tests. skill 0..1 is how far ahead it looks. */
export function autopilot(run, skill = 1) {
  const look = 26 + 34 * skill;
  let best = 0, bestCost = 1e9;
  ROAD.lanes.forEach((x, i) => {
    let cost = Math.abs(x - run.x) * 0.5;
    for (const c of run.traffic) {
      const dz = c.z - run.z, to = c.turn && dz < 85 ? ROAD.lanes[c.lane + c.turn] : c.x;
      if (c.hit || dz < -3 || dz > look) continue;
      if (Math.abs(c.x - x) < 1.9 || Math.abs(to - x) < 1.9) cost += c.kind === 'ramp' ? -3 : 60 * (1 - dz / (look * 1.3));
      else if (dz < 6 && Math.sign(c.x - run.x) === Math.sign(x - run.x) && Math.abs(c.x - run.x) < Math.abs(x - run.x)) cost += 50;
    }
    for (const p of run.pickups) {
      const dz = p.z - run.z;
      if (!p.got && dz > 0 && dz < look && Math.abs(p.x - x) < 1.4) cost -= p.kind === 'fuel' ? 14 : 1.1 * skill;
    }
    if (cost < bestCost) { bestCost = cost; best = i; }
  });
  run.target = ROAD.lanes[best];
  if (run.nitro > 66) run.fireNitro();
}
