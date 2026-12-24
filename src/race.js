// The racing rules. No graphics in here, so tests can run whole races.
import { DRIVE as G, UPGRADES, PETS, CARS, PARTS, TYRES, RACERS, GADGETS, CAR_LEVELS, CAR_LEVEL_SPEED } from './data.js';
import { Track, wrap } from './track.js';
import { rng } from './rng.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/** Final stats from the car, the upgrades and the garage-built parts. */
export function carStats({ car = 'cherry', upgrades = {}, parts = {}, driven = {} }) {
  const c = CARS[car], u = (k) => (upgrades[k] || 0) * UPGRADES[k].per, part = { speed: 0, grip: 0, nitro: 0, launch: 0, charge: 0, tough: 0 };
  for (const p of PARTS) part[p.stat] += (parts[p.id] || 0) * p.per;
  return {
    speed: G.speed + c.speed + u('engine') + part.speed + (carLevel(driven[car]) - 1) * CAR_LEVEL_SPEED, grip: c.grip * (1 + u('tyres') + part.grip),
    boost: G.boostTime * c.nitro * (1 + u('nitro') + part.nitro), launch: c.launch * (1 + u('gearbox') + part.launch), tough: Math.min(0.92, u('bumper') * 0.75 + part.tough), charge: 1 + part.charge,
  };
}
export const carLevel = (races = 0) => CAR_LEVELS.filter((v) => races >= v).length;
export const trackFor = (level) => new Track(level.track);

export class Race {
  constructor(level, { tyres = 'grip', pet = 'mochi', stats, seed = 1, track = null, ease = 0, gadgets = [] }) {
    const perk = Object.assign({}, ...gadgets.map((g) => GADGETS[g]?.perk)), P = PETS[pet];
    const t = TYRES[tyres], wet = level.rain && !perk.dry ? t.wet : 1, rand = rng(seed * 31 + level.n);
    Object.assign(this, { level, track: track || trackFor(level), pet: PETS[pet], stats, rand, time: 0, done: null, stars: 0, events: [], coins: 0, caught: 0, bumps: 0, passes: 0, place: 1, bust: 0, soft: (P.soft || 0) + (perk.soft || 0), perk, drifts: 0, boosts: 0, score: 0, knocked: 0 });
    this.reach = Math.max(P.magnet || 1.9, perk.magnet || 0); this.worth = (P.coins || 1) * (perk.coins || 1); this.driftFill = (P.drift || 1) * (perk.drift || 1);
    const kind = Math.min(ease, G.easeMax); // losses so far on this stop: rivals relax a little each time
    this.pace = level.pace * (1 - G.easePace * kind); this.paceGrip = level.paceGrip * (1 - 2 * G.easePace * kind);
    this.laps = level.laps; this.goal = this.laps * this.track.length;
    this.top = stats.speed * t.speed; this.grip = stats.grip * t.grip * wet;
    const field = level.field;
    const slots = field.length + 1;
    const grid = (i) => ({ s: -8 - i * 6.5, off: i % 2 ? 3 : -3 });
    const me = { me: true, id: 'me', ...grid(level.kind === 'chase' ? 0 : slots - 1), i: 0, v: 0, steer: 0, slip: 0, travel: 0, yaw: 0, boost: 0, drift: 0, nitro: Math.min(100, 34 + (P.nitro || 0) + (perk.nitro || 0)) };
    if (perk.launch) me.boost = 1.4;
    this.me = me; this.input = { steer: 0, drift: false };
    this.track.at(me.s, me.off, me); me.travel = me.yaw = me.h; me.i = this.track.index(me.s); me.lap = -1;
    this.others = field.map((id, k) => {
      const start = level.kind === 'chase' ? { s: -44, off: 0 } : grid(k), r = RACERS[id] || {};
      return { id, ...start, v: 0, boost: 0, drift: 0, slip: 0, side: 0, aim: 0, wait: 6 + rand() * 8, flair: 1 + (r.flair || 0) + (rand() - 0.5) * 0.012 - (['race', 'sprint', 'knockout'].includes(level.kind) ? k * 0.009 : 0), line: (rand() - 0.5) * 3 };
    });
    this.traffic = Array.from({ length: level.traffic || 0 }, (_, k) => ({ id: 'car' + k, look: Math.floor(rand() * 5), s: 130 + (k + rand() * 0.5) * (this.goal - 200) / level.traffic, off: (k % 2 ? 1 : -1) * (2.2 + rand() * 3), v: 13, slip: 0, passed: false }));
    this.pickups = [];
    for (let s = 70; s < this.track.length - 30; s += 72 + rand() * 40) {
      const inside = Math.sign(this.track.curve(s + 10)) || 1, off = inside * (1 + rand() * 4.5), can = this.pickups.length && rand() < 0.16;
      if (can) this.pickups.push({ kind: 'can', s, off, lap: -1 });
      else for (let k = 0; k < 5; k++) this.pickups.push({ kind: 'coin', s: s + k * 4.5, off: clamp(off + (k - 2) * 0.35 * inside, -6.5, 6.5), lap: -1 });
    }
    this.coinsTotal = this.pickups.filter((p) => p.kind === 'coin').length * this.laps;
    if (level.kind === 'drift') {
      // Metres of bend on the lap; the stars ask for a share of them spent sideways.
      const bends = this.track.bend.filter((b) => Math.abs(b) > 0.011).length * this.track.step, soft = 1 - 0.1 * kind;
      this.targets = G.driftStars.map((v) => Math.round(bends * v * soft) * 10);
    }
    this.near = {}; this.tmp = {};
    for (const c of [...this.others, ...this.traffic]) this.settle(c);
    this.order(true);
  }

  emit(type, data) { this.events.push({ type, ...data }); }
  settle(c) { this.track.at(c.s, c.off, c); c.yaw = c.h - c.slip; }

  fireNitro() {
    const me = this.me;
    if (this.done || me.nitro < 33 || me.boost > 0) return false;
    me.nitro = Math.max(0, me.nitro - 33.3); me.boost = this.stats.boost; this.boosts++; this.emit('boost'); return true;
  }
  addNitro(n, plain) { if (!plain) n *= this.stats.charge || 1; const a = Math.floor(this.me.nitro / 33.3); this.me.nitro = Math.min(100, this.me.nitro + n); if (Math.floor(this.me.nitro / 33.3) > a) this.emit('charge'); }

  step(dt) {
    if (this.done) return;
    this.time += dt;
    this.drive(dt);
    for (const c of this.others) this.pilot(c, dt);
    for (const c of this.traffic) { c.s += c.v * dt; this.settle(c); }
    this.contacts(dt);
    this.collect();
    this.order(false);
    const me = this.me;
    if (this.level.kind === 'chase') {
      const w = this.others[0], gap = me.s - w.s; this.gap = gap;
      this.bust = clamp(this.bust + (gap < 7 ? dt / G.bustTime : -dt * 0.25), 0, 1);
      if (this.bust >= 1) return this.finish('caught');
    }
    if (this.level.kind === 'knockout' && this.others.length > 1) {
      const lead = Math.max(me.s, ...this.others.map((c) => c.s));
      this.nextOut = this.goal * (0.25 + 0.17 * this.knocked);
      this.outIn = this.nextOut - lead;
      if (lead >= this.nextOut) {
        this.knocked++;
        const last = this.others.reduce((a, c) => (c.s < a.s ? c : a));
        if (me.s < last.s) return this.finish('out');
        this.others.splice(this.others.indexOf(last), 1); this.emit('out', { id: last.id }); this.order(true);
      }
    }
    if (me.s >= this.goal && this.level.kind === 'drift') return this.finish(this.score * 10 >= this.targets[0] ? 'win' : 'beaten');
    if (me.s >= this.goal) return this.finish(this.level.kind === 'boss' ? (this.place === 1 ? 'win' : 'beaten') : this.place <= 3 || this.level.kind === 'chase' ? 'win' : 'beaten');
    if (this.time > 260) return this.finish('beaten');
  }

  /** The player's car. It accelerates by itself; corners are about steering and drifting. */
  drive(dt) {
    const me = this.me, T = this.track, st = this.stats;
    me.steer += (clamp(this.input.steer, -1, 1) - me.steer) * Math.min(1, 11 * dt);
    const turn = Math.abs(me.steer), sliding = this.input.drift && me.v > 17 && turn > 0.22;
    const pull = G.pull * this.grip * (sliding ? G.driftPull : 1), v = Math.max(me.v, 9);
    me.boost = Math.max(0, me.boost - dt);
    const k = T.curve(me.s), off = wrap(me.h - me.travel);
    let rate = -me.steer * Math.min(G.turnMax, pull / v);
    // A little help: the car leans into the bend and lines up with the road when the wheel is loose.
    rate += -k * me.v * G.helpBend * (1 - turn * 0.5) + off * G.helpLine * (1 - turn);
    if (Math.abs(off) > 1.2) rate += off * 2.5;
    me.travel += rate * dt;
    me.slip += ((sliding ? me.steer * 0.62 : me.steer * 0.1) - me.slip) * Math.min(1, 6 * dt);
    me.yaw = me.travel - me.slip;

    const corner = T.limit(me.s + 2, G.pull * this.grip * (sliding ? G.driftPull : 1) * G.help, G.brake);
    let top = this.top * (me.boost > 0 ? G.boostMult : 1) * (this.tow > 0 ? 1 + (G.towMult - 1) * (this.perk.tow || 1) : 1) * (1 - 0.05 * turn);
    if (corner < top) top = corner;
    if (this.input.drift && !sliding) top = Math.min(top, 14);
    const push = G.push * st.launch * (me.boost > 0 ? 2.4 : 1) * clamp(1.25 - me.v / (this.top * 1.15), 0.16, 1);
    me.v += clamp(top - me.v, -G.brake * 1.5 * dt, push * dt);
    if (sliding) {
      me.v = Math.max(12, me.v - G.driftDrag * turn * dt);
      this.addNitro(this.driftFill * G.nitroDrift * turn * dt * (Math.abs(k) > 0.008 ? 1 : 0.25));
      me.drift += dt; if (Math.abs(k) > 0.008) this.score += turn * me.v * dt;
    } else { if (me.drift > 0.9) this.drifts++, this.emit('drift', { long: me.drift > 1.8 }); me.drift = 0; }

    me.x -= Math.sin(me.travel) * me.v * dt; me.z -= Math.cos(me.travel) * me.v * dt;
    const at = T.locate(me.x, me.z, me.i, this.tmp), before = ((me.s % T.length) + T.length) % T.length;
    let ds = at.s - before; if (ds > T.length / 2) ds -= T.length; if (ds < -T.length / 2) ds += T.length;
    const lapWas = Math.floor(me.s / T.length); me.s += ds; me.i = at.i; me.h = at.h; me.off = at.off;
    const lap = Math.floor(me.s / T.length);
    if (lap > lapWas && lap > 0 && lap < this.laps) this.emit('lap', { last: lap === this.laps - 1 });
    const edge = T.half - 1.1;
    if (Math.abs(me.off) > edge) {
      const side = Math.sign(me.off), into = clamp(Math.sin(wrap(me.h - me.travel)) * side, 0, 1);
      this.push(me, side * edge);
      if (into > 0.02) me.travel = me.h + side * 0.035; // slide along the barrier, turned slightly back in
      if (into > 0.13 && !(this.wallRest > 0)) { this.hurt(into * 0.75); this.wallRest = 0.5; this.emit('wall', { side, hard: into }); }
      me.v = Math.max(8, me.v - G.scrape * dt);
    }
    this.wallRest = Math.max(0, (this.wallRest || 0) - dt);
  }
  push(me, off) { const s = me.s, i = me.i, h = me.h, p = {}; this.track.at(s, off, p); me.x = p.x; me.z = p.z; me.off = off; me.i = i; me.h = h; }
  hurt(amount) {
    if (this.soft > 0) { this.soft--; this.emit('shield'); return; }
    this.bumps++; this.me.v *= 1 - amount * (1 - this.stats.tough);
  }

  /** Everyone else: same physics limits, a tidy racing line, and eyes for the cars around them. */
  pilot(c, dt) {
    const T = this.track, L = this.level, me = this.me, chase = L.kind === 'chase', lead = c.s - me.s;
    const hurry = clamp(-lead / 70, -1, 1) * (chase ? 0.1 : G.band);
    const top = this.pace * c.flair * (1 + hurry) * (c.boost > 0 ? 1.18 : 1), grip = G.pull * this.paceGrip * (1 + hurry * 0.8);
    c.boost = Math.max(0, c.boost - dt); c.wait -= dt;
    if (c.wait < 0 && Math.abs(T.curve(c.s + 20)) < 0.006 && c.v > 20) { c.boost = 1.3; c.wait = 9 + this.rand() * 9; }
    const want = Math.min(top, T.limit(c.s + 2, grip * G.help, G.brake));
    c.v += clamp(want - c.v, -G.brake * 1.5 * dt, G.push * (0.95 + this.pace / 200) * clamp(1.25 - c.v / (top * 1.15), 0.16, 1) * dt);
    const k = T.curve(c.s + 16);
    let aim = clamp(k * 330, -5.2, 5.2) + c.line * (1 - Math.min(1, Math.abs(k) * 60));
    if (chase && lead < 0 && lead > -30) aim = me.off;
    for (const o of this.around(c)) {
      const d = o.s - c.s;
      if (d > -2 && d < 17 && Math.abs(o.off - c.off) < 2.6 && !(chase && o === me)) aim = o.off + (o.off > c.off || (o.off === c.off && c.line < 0) ? -3.1 : 3.1) * (Math.abs(o.off) > 4.6 && Math.sign(o.off) !== Math.sign(o.off - c.off) ? -1 : 1);
    }
    c.aim += (clamp(aim, -6.6, 6.6) - c.aim) * Math.min(1, 3 * dt);
    const move = clamp((c.aim - c.off) * 2.4, -7, 7) * clamp(c.v / 15, 0, 1);
    c.side += (move - c.side) * Math.min(1, 6 * dt);
    c.s += c.v * dt / clamp(1 - T.curve(c.s) * c.off, 0.6, 1.5); c.off = clamp(c.off + c.side * dt, -7.2, 7.2); // inside line, shorter way round
    const here = T.curve(c.s), slide = Math.abs(here) > 0.014 && c.v > 18 ? clamp(here * 16, -0.5, 0.5) : 0;
    c.drift = slide; c.slip += (slide + c.side * 0.03 - c.slip) * Math.min(1, 5 * dt);
    this.settle(c);
  }
  *around(c) { if (c !== this.me) yield this.me; for (const o of this.others) if (o !== c) yield o; for (const o of this.traffic) yield o; }

  contacts(dt) {
    const me = this.me, near = this.near, cars = [me, ...this.others, ...this.traffic];
    this.tow = Math.max(0, (this.tow || 0) - dt);
    for (let i = 0; i < cars.length; i++) for (let j = i + 1; j < cars.length; j++) {
      const a = cars[i], b = cars[j], ds = b.s - a.s, dx = b.off - a.off, gap = Math.abs(ds);
      if (a === me && ds > 4 && ds < 20 && Math.abs(dx) < 1.7 && me.v > 24) { if (!this.tow) this.emit('tow'); this.tow = 0.35; this.addNitro(G.nitroTow * dt); }
      if (gap > 3.7) { if (a === me && near[b.id] && gap > 5) { if (!near[b.id].hit && near[b.id].side !== Math.sign(ds)) { this.addNitro(G.nitroNear * (this.pet.near || 1)); if (ds < 0) this.emit('near', { side: Math.sign(dx) }); } delete near[b.id]; } continue; }
      if (a === me && Math.abs(dx) < 3.1 && !near[b.id]) near[b.id] = { side: Math.sign(ds) };
      const wide = 1.85 - Math.abs(dx);
      if (wide <= 0) continue;
      if (a === me && near[b.id]) near[b.id].hit = true;
      const dir = Math.sign(dx) || 1, back = ds > 0 ? a : b, front = ds > 0 ? b : a, fast = back.v - front.v;
      const nudge = (c, by) => { const to = clamp(c.off + by, -7.3, 7.3); if (c.me) this.push(c, to); else { c.off = to; this.settle(c); } };
      const boosted = a === me && me.boost > 0;
      nudge(a, -dir * wide * (boosted ? 0.15 : 0.5)); nudge(b, dir * wide * (boosted ? 1.2 : 0.5));
      if (gap > 2.2 && fast > 0) {
        const traffic = !!front.look || front.look === 0;
        front.v += Math.min(fast * 0.45, 8);
        if (back.me && !boosted && !(this.hitRest > 0)) { if (fast > 5) { this.hurt(Math.min(0.42, fast / 60 + (traffic ? 0.12 : 0))); this.emit('bump'); this.hitRest = 0.8; } else back.v = front.v; }
        else if (!back.me) back.v = Math.min(back.v, front.v * 0.97);
      } else if (a === me && !(this.hitRest > 0)) { this.emit('rub'); this.hitRest = 0.4; }
    }
    this.hitRest = Math.max(0, (this.hitRest || 0) - dt);
  }

  collect() {
    const me = this.me, L = this.track.length, lap = Math.max(0, Math.floor(me.s / L)), here = ((me.s % L) + L) % L, reach = this.reach;
    for (const p of this.pickups) {
      if (p.lap >= lap || Math.abs(p.s - here) > 2.4 || Math.abs(p.off - me.off) > (p.kind === 'coin' ? reach : 2.1)) continue;
      p.lap = lap;
      if (p.kind === 'coin') { this.caught++; this.coins = Math.floor(this.caught * this.worth); this.addNitro(0.6); this.emit('coin'); } else { this.addNitro(33.4, true); this.emit('can'); }
    }
  }

  order(first) {
    let place = 1, passed = null;
    for (const c of this.others) { const ahead = c.s > this.me.s; if (ahead) place++; if (!first && c.ahead && !ahead) passed = c; c.ahead = ahead; }
    if (passed && this.time > 3 && this.level.kind !== 'chase') { this.passes++; this.emit('pass', { id: passed.id }); }
    this.place = place;
  }

  finish(result) {
    this.done = result;
    if (result === 'win') {
      const k = this.level.kind;
      if (k === 'race' || k === 'sprint' || k === 'knockout') this.stars = 4 - this.place;
      else if (k === 'drift') this.stars = this.targets.filter((v) => this.score * 10 >= v).length;
      else this.stars = 1 + (this.bumps <= 3 ? 1 : 0) + (this.caught >= this.coinsTotal * 0.35 ? 1 : 0);
    }
    this.emit('done', { result });
  }
}

/** A robot driver for the tests, using the same wheel and buttons as a person. skill 0..1. */
export function autopilot(race, skill = 1) {
  const me = race.me, T = race.track, k = T.curve(me.s + 14);
  const p = T.at(me.s + 10 + me.v * 0.42, clamp(k * 260, -4.5, 4.5) * skill, {});
  const want = Math.atan2(-(p.x - me.x), -(p.z - me.z)), miss = -wrap(want - me.travel);
  race.input.steer = clamp(miss * (3 + skill * 3) + (race.rand() - 0.5) * (1 - skill) * 1.3, -1, 1);
  race.input.drift = skill > 0.45 && Math.abs(T.curve(me.s + 5)) > 0.017 && me.v > 20;
  if (me.nitro > 34 && Math.abs(T.curve(me.s + 25)) < 0.005 && Math.abs(T.curve(me.s + 60)) < 0.012) race.fireNitro();
}
