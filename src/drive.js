// One race on screen: touch controls, the dashboard, and feeding the world to the screen.
import { Race, carStats } from './race.js';
import { save, keep, carLook } from './save.js';
import { RACERS } from './data.js';
import { HEY } from './talk.js';
import { icon, face } from './art.js';
import { sfx, engineSound, setSong } from './audio.js';

const pick = (a) => a[Math.floor(Math.random() * a.length)];
const SAY = {
  near: () => 'Close one!', drift: (e) => (e.long ? pick(['Gorgeous drift!', 'Sideways queen!']) : pick(['Nice drift!', 'So smooth!'])), pass: (e) => `Passed ${RACERS[e.id].name}!`, lap: (e) => (e.last ? 'Final lap!' : 'Next lap'),
  can: () => 'Free nitro!', shield: () => 'Boba saved you!', bump: () => 'Ouch!', tow: () => 'Slipstream!',
};
const BURST = {
  coin: { color: '#ffd45e', kind: 2, size: 0.7, count: 4, up: 3 }, bump: { color: '#ffb0c8', kind: 2, size: 1, count: 12, spread: 4, up: 4 }, wall: { color: '#ffd9a0', kind: 2, size: 0.8, count: 12, spread: 4, up: 3 }, rub: { color: '#ffd9a0', kind: 2, size: 0.6, count: 6, spread: 3, up: 2 },
  shield: { color: '#bff6ff', kind: 2, size: 1, count: 14, spread: 4, up: 4 }, can: { color: '#ff8fb4', kind: 2, size: 1, count: 10, up: 4 }, near: { color: '#8ff0ff', kind: 2, size: 0.8, count: 5 },
};
const SOUND = { coin: 'coin', can: 'fuel', near: 'near', boost: 'boost', charge: 'charge', bump: 'bump', wall: 'bump', rub: 'land', shield: 'shield', pass: 'star', drift: 'charge', lap: 'count' };
const TIPS = [
  ['turn', () => true, 'Hold and slide your thumb to steer. She drives herself forward.'],
  ['slide', (r) => r.time > 7 && Math.abs(r.track.curve(r.me.s + 25)) > 0.012, 'Hold DRIFT while you turn to fly round corners'],
  ['tow', (r) => r.tow > 0 && r.time > 12, 'Tuck in behind a car for a slipstream'],
  ['boost', (r) => r.me.nitro >= 60 && r.time > 12, 'Tap the bolt for nitro. Straights are best!'],
];
const nth = (n) => n + (['th', 'st', 'nd', 'rd'][n] || 'th');

export class Drive {
  constructor(hud, world, level, { tyres, track, seed, ease, rig, onEnd, onQuit }) {
    Object.assign(this, { hud, world, level, onEnd, onQuit, paused: false, left: 0, count: 3.2, over: 0, tipOn: 0, squeal: 0 });
    const race = this.race = new Race(level, { tyres, pet: save.pet, seed, ease, gadgets: rig ? [] : save.wearing, stats: rig ? rig.stats : carStats(save), track });
    const looks = {};
    for (const c of race.others) { const r = RACERS[c.id]; looks[c.id] = { car: r.car, name: r.name.toUpperCase(), topper: '', spoiler: '', ...r.look }; }
    world.setCar(carLook(rig ? { car: rig.car } : {})); world.setRacers(looks); world.startRace(race); setSong(level.theme);
    const chase = level.kind === 'chase', drift = level.kind === 'drift', knock = level.kind === 'knockout', map = race.track.map(100); this.map = map;
    const dots = race.others.map((c) => `<circle data-id="${c.id}" r="4.2" fill="${RACERS[c.id].look.glow}"/>`).join('');
    hud.innerHTML = `<div class="hud ${level.kind}">
      <div class="top"><button class="round" data-h="pause" aria-label="Pause">${icon.pause}</button>
        ${drift ? '<div class="points"><b>0</b><span class="stars"></span></div>' : chase ? '' : `<div class="place"><b>1st</b><small>of ${race.others.length + 1}</small></div>`}<div class="laps"></div><span class="grow"></span><span class="pill coins">${icon.coin}<b>0</b></span></div>
      <svg class="mini" viewBox="0 0 100 100" aria-hidden="true"><path class="under" d="${map.path}"/><path d="${map.path}"/>${dots}<circle class="you" r="5.4"/></svg>
      ${chase ? `<div class="gap">${face('waffles')}<div><i></i></div><b></b></div>` : ''}
      ${knock ? '<div class="cut"></div>' : ''}<div class="talk"></div><div class="rush"></div><div class="flash"></div><div class="shouts" aria-live="polite"></div><div class="tipline"></div><div class="count"></div>
      <div class="wheel"><i></i></div>
      <div class="dial"><svg viewBox="0 0 120 120" aria-hidden="true"><defs><linearGradient id="rev"><stop stop-color="#38e0ff"/><stop offset=".55" stop-color="#ff4fa3"/><stop offset="1" stop-color="#ff2f5e"/></linearGradient></defs><circle class="face-plate" cx="60" cy="60" r="57"/><path class="rail" pathLength="100" d="M27 95A48 48 0 1 1 93 95"/><path class="rev" pathLength="100" d="M27 95A48 48 0 1 1 93 95"/></svg><b class="kmh">0</b><small>km/h</small><i class="gear">1</i></div>
      <button class="driftpad" aria-label="Drift">Drift</button>
      <button class="nitro" aria-label="Nitro">${icon.bolt}<span><i></i><i></i><i></i></span></button></div>`;
    const $ = (s) => hud.querySelector(s);
    this.el = { points: $('.points b'), marks: $('.points .stars'), cut: $('.cut'), of: $('.place small'), talk: $('.talk'), coins: $('.coins b'), place: $('.place b'), laps: $('.laps'), gap: $('.gap i'), gapBox: $('.gap'), gapText: $('.gap b'), rush: $('.rush'), flash: $('.flash'), shouts: $('.shouts'), tip: $('.tipline'), count: $('.count'), speed: $('.kmh'), rev: $('.rev'), gear: $('.gear'), nitro: $('.nitro'), drift: $('.driftpad'), wheel: $('.wheel'), knob: $('.wheel i'), you: $('.you'), dots: race.others.map((c) => [c, $(`circle[data-id=${c.id}]`)]), cells: [...hud.querySelectorAll('.nitro i')] };
    this.shown = {};
    this.bind();
  }

  bind() {
    const ac = this.stop = new AbortController(), o = { signal: ac.signal }, keys = this.keys = new Set(), pad = this.world.renderer.domElement, el = this.el;
    // The steering wheel appears under the thumb, and follows it if it slides too far.
    let id = null, home = 0; const REACH = 62;
    this.thumb = 0;
    pad.addEventListener('pointerdown', (e) => { if (id !== null) return; id = e.pointerId; home = e.clientX; this.thumb = 0; el.wheel.style.cssText = `left:${e.clientX}px;top:${e.clientY}px`; el.wheel.classList.add('on'); el.knob.style.transform = ''; }, o);
    addEventListener('pointermove', (e) => {
      if (e.pointerId !== id) return;
      let d = e.clientX - home; if (Math.abs(d) > REACH) { home = e.clientX - Math.sign(d) * REACH; d = Math.sign(d) * REACH; el.wheel.style.left = home + 'px'; }
      const t = d / REACH; this.thumb = Math.sign(t) * Math.max(0, Math.abs(t) - 0.06) / 0.94; el.knob.style.transform = `translateX(${d}px)`;
    }, o);
    for (const n of ['pointerup', 'pointercancel']) addEventListener(n, (e) => { if (e.pointerId === id) { id = null; this.thumb = 0; el.wheel.classList.remove('on'); } }, o);
    el.drift.addEventListener('pointerdown', (e) => { e.preventDefault(); el.drift.setPointerCapture?.(e.pointerId); this.slide = true; el.drift.classList.add('on'); }, o);
    for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) el.drift.addEventListener(n, () => { this.slide = false; el.drift.classList.remove('on'); }, o);
    el.nitro.addEventListener('pointerdown', (e) => { e.preventDefault(); this.nitro(); }, o);
    addEventListener('keydown', (e) => { if (['Space', 'ArrowUp', 'ArrowDown'].includes(e.code)) e.preventDefault(); if ((e.code === 'ArrowUp' || e.code === 'KeyW') && !e.repeat) this.nitro(); if (e.code === 'Escape') this.pause(!this.paused); keys.add(e.code); }, o);
    addEventListener('keyup', (e) => keys.delete(e.code), o); addEventListener('blur', () => keys.clear(), o);
    document.addEventListener('visibilitychange', () => { if (document.hidden) this.pause(true); }, o);
    this.hud.addEventListener('click', (e) => {
      const h = e.target.closest('[data-h]')?.dataset.h;
      if (h === 'pause') this.pause(true); if (h === 'resume') this.pause(false); if (h === 'quit') { this.dispose(); this.onQuit(); }
    }, o);
  }

  nitro() { if (!this.paused && this.count <= 0) this.race.fireNitro(); }

  pause(on) {
    if (this.race.done || on === this.paused) return;
    this.paused = on; engineSound(0); this.hud.querySelector('.sheet-wrap')?.remove();
    if (!on) { this.count = Math.max(this.count, 1.2); return; }
    const d = document.createElement('div'); d.className = 'sheet-wrap';
    d.innerHTML = '<div class="sheet"><h2>Paused</h2><button class="big" data-h="resume">Keep driving</button><button class="big soft" data-h="quit">Back to the map</button></div>'; this.hud.append(d);
  }

  frame(dt) {
    const race = this.race, me = race.me;
    if (this.paused) { this.world.drive(race, 0); return; }
    const k = this.keys, held = (a, b) => (k.has(a) || k.has(b) ? 1 : 0), key = held('ArrowRight', 'KeyD') - held('ArrowLeft', 'KeyA');
    race.input.steer = key || this.thumb; race.input.drift = !!(this.slide || k.has('Space') || held('ShiftLeft', 'ArrowDown'));
    if (this.count > 0) {
      const before = Math.ceil(this.count); this.count -= dt; const now = Math.ceil(this.count);
      if (now !== before && now >= 0) { this.el.count.textContent = now > 0 ? now : 'Go!'; this.el.count.className = 'count'; void this.el.count.offsetWidth; this.el.count.className = 'count on'; sfx(now > 0 ? 'count' : 'go'); }
    } else if (!race.done) {
      this.left += dt; while (this.left >= 1 / 60) { race.step(1 / 60); this.left -= 1 / 60; }
    } else {
      // Roll on past the line along the middle of the road.
      me.boost = 0; me.drift = 0; me.v = Math.max(0, me.v - (race.done === 'win' ? 11 : 20) * dt); me.s += me.v * dt; me.off *= 1 - dt; me.slip *= 1 - 4 * dt; me.steer *= 1 - 5 * dt;
      race.track.at(me.s, me.off, me); me.travel = me.h; me.yaw = me.travel - me.slip;
      for (const c of race.others) { c.v = Math.max(0, c.v - 12 * dt); c.s += c.v * dt; race.settle(c); }
      this.over += dt; if (this.over > 1.7) { this.dispose(); this.onEnd(race); return; }
    }
    for (const e of race.events.splice(0)) this.react(e);
    engineSound(Math.max(me.v, 3), me.boost > 0);
    if (me.drift > 0) { this.squeal -= dt; if (this.squeal <= 0) { sfx('skid'); this.squeal = 0.17; } }
    this.world.drive(race, dt); this.dash();
  }

  react(e) {
    const race = this.race, me = race.me, w = this.world;
    if (e.type === 'out') {
      const car = w.cars.get(e.id); if (car) car.visible = false;
      this.el.dots = this.el.dots.filter(([c, dot]) => c.id !== e.id || (dot.remove(), false)); this.el.of.textContent = 'of ' + (race.others.length + 1);
      this.shout(RACERS[e.id].name + ' is out!', 'smash'); sfx('smash'); return;
    }
    if (e.type === 'pass' && race.time > (this.quiet || 0)) { this.quiet = race.time + 9; this.el.talk.innerHTML = face(RACERS[e.id].kind) + '<span>' + pick(HEY) + '</span>'; this.el.talk.className = 'talk'; void this.el.talk.offsetWidth; this.el.talk.className = 'talk on'; }
    if (e.type === 'done') { const win = e.result === 'win'; sfx(win ? 'win' : 'lose'); this.shout(e.result === 'caught' ? 'Waffles got you!' : e.result === 'out' ? 'Knocked out!' : this.level.kind === 'drift' ? Math.round(race.score * 10) + ' points' : this.level.kind === 'chase' ? 'Got away!' : win && race.place === 1 ? 'You won!' : nth(race.place) + ' place', 'huge'); return; }
    if (SOUND[e.type]) sfx(SOUND[e.type]);
    if (BURST[e.type]) w.particles.emit(me.x + (e.side ? Math.cos(me.h) * e.side : 0), race.track.height(me.x, me.z) + 0.9, me.z - (e.side ? Math.sin(me.h) * e.side : 0), BURST[e.type]);
    if (SAY[e.type]) this.shout(SAY[e.type](e), e.type);
    if (e.type === 'bump' || (e.type === 'wall' && e.hard > 0.3)) { w.shake = 0.9; this.flash('#ff2d5f'); navigator.vibrate?.(50); } else if (e.type === 'wall' || e.type === 'rub') w.shake = 0.45;
    if (e.type === 'boost') { w.shake = 0.45; this.flash('#8ff0ff'); }
    if (e.type === 'charge') { this.el.nitro.classList.remove('ping'); void this.el.nitro.offsetWidth; this.el.nitro.classList.add('ping'); }
  }

  flash(c) { const f = this.el.flash; f.style.setProperty('--c', c); f.classList.remove('on'); void f.offsetWidth; f.classList.add('on'); }
  shout(text, kind = '') { const s = document.createElement('span'); s.textContent = text; s.className = kind; this.el.shouts.replaceChildren(s); setTimeout(() => s.remove(), 1000); }

  set(key, value, fn) { if (this.shown[key] !== value) { this.shown[key] = value; fn(value); } }
  dash() {
    const { race, el } = this, me = race.me;
    if (el.place) this.set('p', race.place, (v) => { el.place.textContent = nth(v); el.place.parentNode.classList.toggle('first', v === 1); });
    if (el.points) { const pts = Math.round(race.score * 10); this.set('pt', pts, (v) => (el.points.textContent = v)); this.set('mk', race.targets.filter((t) => pts >= t).length, (v) => (el.marks.innerHTML = race.targets.map((t, i) => `<i class="${i < v ? 'on' : ''}">${icon.star}</i>`).join('') + (v < 3 ? ` next at ${race.targets[v]}` : ''))); }
    if (el.cut) this.set('cu', race.others.length > 1 ? Math.max(0, Math.ceil((race.outIn ?? 999) / 25) * 25) : -1, (v) => { el.cut.textContent = v < 0 ? 'Final two!' : `Last place out in ${v} m`; el.cut.classList.toggle('hot', v >= 0 && v < 130); });
    this.set('l', Math.min(race.laps, Math.max(1, Math.floor(me.s / race.track.length) + 1)), (v) => (el.laps.textContent = race.laps > 1 ? `Lap ${v}/${race.laps}` : ''));
    if (race.laps === 1) this.set('m', Math.max(0, Math.ceil((race.goal - me.s) / 50) * 50), (v) => (el.laps.textContent = v + ' m to go'));
    if (el.gap) { this.set('g', Math.round(race.bust * 50), (v) => (el.gap.style.width = v * 2 + '%')); this.set('gt', Math.max(0, Math.round(race.gap ?? 36)), (v) => { el.gapText.textContent = v + ' m'; el.gapBox.classList.toggle('near', v < 9); }); }
    const spot = (c, dot) => { const [x, y] = this.map.spot(c.x, c.z); dot.setAttribute('cx', x.toFixed(1)); dot.setAttribute('cy', y.toFixed(1)); };
    if ((this.tick = (this.tick || 0) + 1) % 4 === 1) { for (const [c, dot] of el.dots) spot(c, dot); spot(me, el.you); }
    this.set('c', race.coins, (v) => (el.coins.textContent = v));
    this.set('n', Math.round(me.nitro), (v) => { el.cells.forEach((c, i) => c.style.setProperty('--f', Math.max(0, Math.min(1, (v - i * 33.3) / 33)))); el.nitro.classList.toggle('ready', v >= 33); });
    this.set('b', me.boost > 0, (v) => el.rush.classList.toggle('on', v));
    const gear = Math.min(6, Math.floor(me.v / 9) + 1), rev = me.v >= 54 ? 1 : (me.v / 9) % 1;
    this.set('e', Math.round(24 + 74 * rev), (v) => (el.rev.style.strokeDashoffset = 100 - v)); this.set('j', gear, (v) => (el.gear.textContent = v)); this.set('s', Math.round(me.v * 4.4), (v) => (el.speed.textContent = v));
    if (this.count <= 0 && !race.done) this.tips();
  }

  tips() {
    const { race, el } = this;
    if (this.tipOn && race.time > this.tipOn) { this.tipOn = 0; el.tip.classList.remove('on'); }
    if (this.tipOn) return;
    for (const [id, when, text] of TIPS) { if (save.tips[id] || !when(race)) continue; save.tips[id] = 1; keep(); el.tip.textContent = text; el.tip.classList.add('on'); this.tipOn = race.time + 4; return; }
  }

  dispose() { this.stop.abort(); engineSound(0); this.hud.innerHTML = ''; }
}
