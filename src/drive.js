// One trip on the road: touch controls, the dashboard, and feeding the world to the screen.
import { Run, carStats } from './sim.js';
import { save, keep, carLook } from './save.js';
import { DISTRICTS, ROAD } from './data.js';
import { icon, face } from './art.js';
import { sfx, engineSound, setSong } from './audio.js';

const SHOUT = { near: ['Close one!', 'So smooth!', 'Threaded it!'], jump: ['Wheee!'], smash: ['Boop! +2'], shield: ['Boba saved you!'], bump: ['Ouch!'], fuel: ['Fuel!'] };
const BURST = {
  coin: { color: '#ffd45e', kind: 2, size: 0.7, count: 4, up: 3, back: 5 }, smash: { color: '#ff9fd6', kind: 2, size: 1.1, count: 14, spread: 5, up: 5 }, bump: { color: '#ffb0c8', kind: 2, size: 1, count: 12, spread: 4, up: 4 },
  shield: { color: '#bff6ff', kind: 2, size: 1, count: 14, spread: 4, up: 4 }, land: { color: '#ffe3f0', size: 1, count: 8, spread: 2.5, up: 1, alpha: 0.5 }, fuel: { color: '#ff8fb4', kind: 2, size: 1, count: 8, up: 4 }, near: { color: '#8ff0ff', kind: 2, size: 0.8, count: 5, back: 10 },
};
const TIPS = [
  ['steer', () => true, 'Drag anywhere to steer'],
  ['fuel', (r) => r.fuel < r.stats.tank * 0.6, 'Grab pink fuel cans to keep going'],
  ['near', (r) => r.time > 13, 'Squeeze past cars to fill your nitro'],
  ['nitro', (r) => r.nitro >= 60 && r.time > 7, 'Tap the bolt for nitro. Boosting knocks cars away!'],
];

export class Drive {
  constructor(hud, world, level, { route, seed, onEnd, onQuit }) {
    Object.assign(this, { hud, world, level, onEnd, onQuit, paused: false, left: 0, count: 3.2, over: 0, tipOn: 0 });
    this.run = new Run(level, { route, pet: save.pet, seed, stats: carStats(save) });
    const rival = DISTRICTS[level.district].rival;
    world.setTheme(level.theme, level.rain);
    world.setCar('car', carLook());
    world.setCar('other', level.kind === 'race' ? { car: rival.car, name: rival.name.toUpperCase(), ...rival.look } : level.kind === 'chase' ? { car: 'cherry', body: 'broadside', paint: '#2343b8', vinyl: 'swoosh', name: 'WAFFLES', glow: '#4a7bff', topper: 'siren', spoiler: '' } : null);
    setSong(level.theme);
    const badge = level.kind === 'race' ? face(rival.kind) : '';
    hud.innerHTML = `<div class="hud ${level.kind}">
      <div class="top"><button class="round" data-h="pause" aria-label="Pause">${icon.pause}</button>
        <div class="track"><i></i>${badge ? `<span class="them">${badge}</span>` : ''}<span class="me">${icon.heart}</span><span class="end">${icon.flag}</span></div>
        <span class="pill coins">${icon.coin}<b>0</b></span></div>
      <div class="row"><div class="hearts"></div><div class="gauge">${icon.fuel}<div><i></i></div></div></div>
      ${level.kind === 'chase' ? `<div class="gap">${face('waffles')}<div><i></i></div><b></b></div>` : ''}${level.kind === 'race' ? '<div class="place"></div>' : ''}
      <div class="rush"></div><div class="flash"></div><div class="shouts" aria-live="polite"></div><div class="tipline"></div><div class="count"></div>
      <div class="dial"><svg viewBox="0 0 120 120" aria-hidden="true"><defs><linearGradient id="rev"><stop stop-color="#38e0ff"/><stop offset=".55" stop-color="#ff4fa3"/><stop offset="1" stop-color="#ff2f5e"/></linearGradient></defs><circle class="face-plate" cx="60" cy="60" r="57"/><path class="rail" pathLength="100" d="M27 95A48 48 0 1 1 93 95"/><path class="rev" pathLength="100" d="M27 95A48 48 0 1 1 93 95"/></svg><b class="kmh">0</b><small>km/h</small><i class="gear">1</i></div>
      <button class="nitro" data-h="nitro" aria-label="Nitro">${icon.bolt}<span><i></i><i></i><i></i></span></button></div>`;
    const $ = (s) => hud.querySelector(s);
    this.el = { me: $('.me'), them: $('.them'), track: $('.track i'), coins: $('.coins b'), hearts: $('.hearts'), fuel: $('.gauge i'), gauge: $('.gauge'), gap: $('.gap i'), gapBox: $('.gap'), gapText: $('.gap b'), place: $('.place'), rush: $('.rush'), flash: $('.flash'), shouts: $('.shouts'), tip: $('.tipline'), count: $('.count'), speed: $('.kmh'), rev: $('.rev'), gear: $('.gear'), nitro: $('.nitro'), cells: [...hud.querySelectorAll('.nitro i')] };
    this.shown = {};
    this.bind();
  }

  bind() {
    const ac = this.stop = new AbortController(), o = { signal: ac.signal };
    const keys = this.keys = new Set();
    const pad = this.world.renderer.domElement;
    let id = null, last = 0, startY = 0, startT = 0, startX = 0;
    pad.addEventListener('pointerdown', (e) => { if (id !== null) return; id = e.pointerId; last = startX = e.clientX; startY = e.clientY; startT = e.timeStamp; }, o);
    addEventListener('pointermove', (e) => {
      if (e.pointerId !== id || this.paused) return;
      const reach = Math.min(innerWidth, 560) * 0.72;
      this.run.target = Math.max(-ROAD.half + 0.9, Math.min(ROAD.half - 0.9, this.run.target + (e.clientX - last) / reach * (ROAD.half * 2)));
      last = e.clientX;
      if (startY - e.clientY > 70 && e.timeStamp - startT < 260 && Math.abs(e.clientX - startX) < 45) { startT = -1e9; this.nitro(); } // quick flick up
    }, o);
    for (const n of ['pointerup', 'pointercancel']) addEventListener(n, (e) => { if (e.pointerId === id) id = null; }, o);
    addEventListener('keydown', (e) => {
      if (e.code === 'Space' || e.code === 'ArrowUp') { e.preventDefault(); if (!e.repeat) this.nitro(); }
      if (e.code === 'Escape') this.pause(!this.paused);
      keys.add(e.code);
    }, o);
    addEventListener('keyup', (e) => keys.delete(e.code), o);
    document.addEventListener('visibilitychange', () => { if (document.hidden) this.pause(true); }, o);
    this.hud.querySelector('.nitro').addEventListener('pointerdown', (e) => { e.preventDefault(); this.nitro(); }, o);
    this.hud.addEventListener('click', (e) => {
      const h = e.target.closest('[data-h]')?.dataset.h;
      if (h === 'pause') this.pause(true);
      if (h === 'resume') this.pause(false);
      if (h === 'quit') { this.dispose(); this.onQuit(); }
    }, o);
  }

  nitro() { if (!this.paused && this.count <= 0) this.run.fireNitro(); }

  pause(on) {
    if (this.run.done || on === this.paused) return;
    this.paused = on; engineSound(0);
    this.hud.querySelector('.sheet-wrap')?.remove();
    if (!on) { this.count = Math.max(this.count, 1.2); return; }
    const d = document.createElement('div'); d.className = 'sheet-wrap';
    d.innerHTML = '<div class="sheet"><h2>Paused</h2><button class="big" data-h="resume">Keep driving</button><button class="big soft" data-h="quit">Back to the map</button></div>';
    this.hud.append(d);
  }

  frame(dt) {
    const run = this.run;
    if (this.paused) { this.world.drive(run, 0); return; }
    if (this.count > 0) {
      const before = Math.ceil(this.count); this.count -= dt; const now = Math.ceil(this.count);
      if (now !== before && now >= 0) { this.el.count.textContent = now > 0 ? now : 'Go!'; this.el.count.className = 'count'; void this.el.count.offsetWidth; this.el.count.className = 'count on'; sfx(now > 0 ? 'count' : 'go'); }
    } else if (!run.done) {
      const k = (this.keys.has('ArrowRight') || this.keys.has('KeyD') ? 1 : 0) - (this.keys.has('ArrowLeft') || this.keys.has('KeyA') ? 1 : 0);
      if (k) run.target += k * 11 * dt;
      this.left += dt;
      while (this.left >= 1 / 60) { run.step(1 / 60); this.left -= 1 / 60; }
    } else {
      // Roll on past the line, or coast to a stop.
      const win = run.done === 'win';
      run.v = Math.max(0, run.v - (win ? 10 : 24) * dt); run.z += run.v * dt; run.boost = 0;
      this.over += dt;
      if (this.over > (win ? 1.5 : 1.2)) { this.dispose(); this.onEnd(run); return; }
    }
    for (const e of run.events.splice(0)) this.react(e);
    engineSound(run.v, run.boost > 0);
    this.world.drive(run, dt);
    this.dash();
  }

  react(e) {
    const run = this.run, w = this.world;
    if (e.type === 'done') { sfx(e.result === 'win' ? 'win' : 'lose'); this.shout({ win: 'Finished!', fuel: 'Out of fuel', crash: 'Too many bumps', caught: 'Waffles got you!', beaten: 'So close!' }[e.result], 'huge'); return; }
    sfx(e.type);
    if (BURST[e.type]) w.particles.emit(run.x + (e.side || 0), 0.9 + run.y, 0, BURST[e.type]);
    if (SHOUT[e.type]) { const s = SHOUT[e.type]; this.shout(s[Math.floor(Math.random() * s.length)], e.type); }
    if (e.type === 'bump') { w.shake = 1; this.flash('#ff2d5f'); navigator.vibrate?.(60); }
    if (e.type === 'smash') w.shake = 0.5;
    if (e.type === 'boost') { w.shake = 0.45; this.flash('#8ff0ff'); save.tips.nitro = 1; }
    if (e.type === 'charge') { this.el.nitro.classList.remove('ping'); void this.el.nitro.offsetWidth; this.el.nitro.classList.add('ping'); }
  }

  flash(c) { const f = this.el.flash; f.style.setProperty('--c', c); f.classList.remove('on'); void f.offsetWidth; f.classList.add('on'); }
  shout(text, kind = '') {
    const s = document.createElement('span'); s.textContent = text; s.className = kind;
    this.el.shouts.replaceChildren(s); setTimeout(() => s.remove(), 1000);
  }

  set(key, value, fn) { if (this.shown[key] !== value) { this.shown[key] = value; fn(value); } }
  dash() {
    const { run, el } = this, pct = (v) => Math.round(Math.max(0, Math.min(1, v)) * 1000) / 10;
    this.set('p', pct(run.z / run.length), (v) => { el.me.style.left = v + '%'; el.track.style.width = v + '%'; });
    if (run.rival) {
      this.set('r', pct(run.rival.z / run.length), (v) => (el.them.style.left = v + '%'));
      const d = Math.round((run.z - run.rival.z) / 5) * 5;
      this.set('d', d, () => { el.place.textContent = d === 0 ? 'Neck and neck' : d > 0 ? `1st, ${d} m ahead` : `2nd, ${-d} m behind`; el.place.classList.toggle('ahead', d >= 0); });
    }
    if (run.gap !== null) this.set('g', Math.round(run.gap), (v) => { el.gap.style.width = pct(v / 75) + '%'; el.gapText.textContent = v + ' m'; el.gapBox.classList.toggle('near', v < 20); });
    this.set('c', run.coins, (v) => (el.coins.textContent = v));
    this.set('h', run.hearts * 10 + run.shield, () => { el.hearts.innerHTML = Array.from({ length: run.stats.hearts }, (_, i) => `<span class="${i < run.hearts ? '' : 'gone'}">${icon.heart}</span>`).join('') + (run.shield ? `<span class="shield">${icon.heart}</span>` : ''); });
    this.set('f', pct(run.fuel / run.stats.tank), (v) => { el.fuel.style.width = v + '%'; el.gauge.classList.toggle('low', run.fuel < 9); });
    this.set('n', Math.round(run.nitro), (v) => { el.cells.forEach((c, i) => c.style.setProperty('--f', Math.max(0, Math.min(1, (v - i * 33.3) / 33)))); el.nitro.classList.toggle('ready', v >= 33); });
    this.set('b', run.boost > 0, (v) => el.rush.classList.toggle('on', v));
    const gear = Math.min(6, Math.floor(run.v / 9.5) + 1), rev = run.v / 9.5 >= 6 ? 1 : (run.v / 9.5) % 1;
    this.set('e', Math.round(24 + 74 * rev), (v) => (el.rev.style.strokeDashoffset = 100 - v)); this.set('j', gear, (v) => (el.gear.textContent = v));
    this.set('s', Math.round(run.v * 4.4), (v) => (el.speed.textContent = v));
    if (this.count <= 0 && !run.done) this.tips();
  }

  tips() {
    const { run, el } = this;
    if (this.tipOn && run.time > this.tipOn) { this.tipOn = 0; el.tip.classList.remove('on'); }
    if (this.tipOn) return;
    for (const [id, when, text] of TIPS) {
      if (save.tips[id] || !when(run)) continue;
      save.tips[id] = 1; keep(); el.tip.textContent = text; el.tip.classList.add('on'); this.tipOn = run.time + 3.6;
      return;
    }
  }

  dispose() { this.stop.abort(); engineSound(0); this.hud.innerHTML = ''; }
}
