// Screens and the main loop.
import * as D from './data.js';
import { carStats } from './sim.js';
import { World } from './world.js';
import { Drive } from './drive.js';
import { openWorkbench } from './workbench.js';
import { save, keep, starTotal, unlockedBetween, carLook } from './save.js';
import { icon, face } from './art.js';
import { startAudio, sfx, setMuted, setSong, sleepAudio } from './audio.js';

const $ = (s) => document.querySelector(s), ui = $('#ui'), hud = $('#hud');
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const stars = (n, of = 3) => `<span class="stars">${Array.from({ length: of }, (_, i) => `<i class="${i < n ? 'on' : ''}">${icon.star}</i>`).join('')}</span>`;
const wallet = () => `<span class="pill">${icon.star}<b>${starTotal()}</b></span><span class="pill">${icon.coin}<b>${save.coins}</b></span>`;
const KIND = {
  drive: 'Get there before the fuel runs out. Three bumps and the parcel is toast.',
  chase: 'Officer Waffles thinks you have his doughnut. Reach the line before he catches you.',
  race: 'First over the line wins. Win and you keep the car.',
  garage: 'Sort the pile to build a new part. The neater you work, the better the part.',
};

let world, trip = null, screen = 'title', tab = 'tune', route = 'scenic', preview = null;
function dress() { world.setCar('car', carLook(preview || {})); }
function go(name, html) { screen = name; ui.className = name; ui.innerHTML = html; ui.scrollTop = 0; }
function stage() { world.setTheme('show'); world.setCar('other', null); setSong('calm'); preview = null; dress(); }

function title() {
  stage();
  const [a, b] = D.CONFIG.title.split(' ');
  go('title', `<div class="logo"><span>${esc(a)}</span><b>${esc(b)}</b>${D.CONFIG.dedication ? `<p class="dedication">${esc(D.CONFIG.dedication)}</p>` : ''}</div>
    <div class="start"><label>Your racer name, for the number plate<input id="name" maxlength="10" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="CHERRY" value="${esc(save.name)}"></label>
    <button class="big" data-do="map">${save.level ? 'Keep driving' : 'Start driving'}</button></div>`);
  $('#name').addEventListener('input', (e) => { save.name = e.target.value.trim().slice(0, 10); keep(); });
  $('#name').addEventListener('change', dress);
}

function map() {
  const lap = Math.floor(save.level / D.LEVELS), base = lap * D.LEVELS;
  const parts = D.DISTRICTS.map((d, di) => {
    const nodes = Array.from({ length: D.STOPS_PER }, (_, s) => {
      const n = base + di * D.STOPS_PER + s, l = D.levelAt(n), open = n <= save.level;
      return `<li class="s${s} ${open ? '' : 'locked'} ${n === save.level ? 'now' : ''}"><button data-do="prep" data-arg="${n}" ${open ? '' : 'disabled'}><span class="node ${l.kind}">${l.kind === 'race' && open ? face(d.rival.kind) : l.kind === 'chase' && open ? face('waffles') : open ? icon[l.kind] : icon.lock}</span><span class="label"><b>${l.name}</b>${open && n !== save.level ? stars(save.stars[n] || 0) : `<small>Stop ${n + 1}</small>`}</span></button></li>`;
    }).join('');
    return `<section class="district ${d.theme}"><h2>${d.name}</h2><ol>${nodes}</ol></section>`;
  }).join('');
  go('map', `<header class="bar"><button class="round" data-do="title" aria-label="Title screen">${icon.back}</button><button class="round" data-do="mute" aria-label="Sound">${save.muted ? icon.mute : icon.sound}</button><span class="grow"></span>${wallet()}</header>${lap ? `<p class="lap">Lap ${lap + 1} of town. Everyone got faster.</p>` : ''}${parts}
    <nav class="dock"><button class="big soft" data-do="garage">${icon.wrench}Garage</button><button class="big" data-do="prep" data-arg="${save.level}">Next stop</button></nav>`);
  $('li.now')?.scrollIntoView({ block: 'center' });
}

function prep(n) {
  const l = D.levelAt(n), rival = D.DISTRICTS[l.district].rival, part = D.PARTS[l.district];
  if (screen !== 'map') map();
  $('.sheet-wrap')?.remove();
  const pet = (id) => { const p = D.PETS[id]; return `<button class="card ${save.pet === id ? 'on' : ''}" data-do="pet" data-arg="${id}" data-n="${n}">${face(p.kind)}<b>${p.name}</b><small>${p.does}</small></button>`; };
  const way = (id) => `<button class="card way ${route === id ? 'on' : ''}" data-do="route" data-arg="${id}" data-n="${n}"><b>${D.ROUTES[id].name}</b><small>${D.ROUTES[id].does}</small></button>`;
  const body = l.kind === 'garage'
    ? `<div class="says">${icon.wrench}<p>${KIND.garage}</p></div><p class="stat">Your ${part.name} adds ${part.does} for good. ${save.parts[part.id] ? `Best so far: <b>${D.GRADES[save.parts[part.id]]}</b>` : 'Aim for gold!'}</p>`
    : `<div class="says">${l.kind === 'race' ? face(rival.kind) : l.kind === 'chase' ? face('waffles') : icon.box}<p>${l.kind === 'race' ? `<q>${rival.line}</q><br>` : ''}${KIND[l.kind]}</p></div>
      ${l.rain ? '<p class="stat">Rain tonight: steering is slippery. Good tyres help.</p>' : ''}
      ${l.kind === 'drive' ? `<h3>Pick a road</h3><div class="cards two">${way('scenic')}${way('shortcut')}</div>` : ''}<h3>Who rides along?</h3><div class="cards">${Object.keys(D.PETS).map(pet).join('')}</div>`;
  const wrap = document.createElement('div'); wrap.className = 'sheet-wrap'; wrap.dataset.do = 'closeSheet';
  wrap.innerHTML = `<div class="sheet" data-do="none"><button class="round close" data-do="closeSheet" aria-label="Close">${icon.back}</button><small class="where">${D.DISTRICTS[l.district].name}, stop ${n + 1}</small><h2>${l.name}</h2>${body}<button class="big" data-do="play" data-arg="${n}">${l.kind === 'garage' ? 'Build it' : 'Drive'}</button></div>`;
  ui.append(wrap);
}

function play(n) {
  const l = D.levelAt(n);
  if (l.kind === 'garage') {
    setSong('calm'); go('garagegame', '');
    openWorkbench(ui, l, { title: D.PARTS[l.district].name, onQuit: map, onDone: (grade) => built(l, grade) });
    return;
  }
  go('driving', '');
  trip = new Drive(hud, world, l, { route: l.kind === 'drive' ? route : null, seed: Math.floor(Math.random() * 1e6), onQuit: () => { trip = null; stage(); map(); }, onEnd: (run) => { trip = null; ended(l, run); } });
}

/** Save the result and work out what it unlocked. */
function reward(l, got, coins) {
  const before = starTotal(), first = l.n === save.level;
  save.stars[l.n] = Math.max(save.stars[l.n] || 0, got);
  save.coins += coins;
  if (first) save.level++;
  keep();
  return { first, fresh: unlockedBetween(before, starTotal()) };
}
const gifts = (list) => (list.length ? `<p class="gift">New look${list.length > 1 ? 's' : ''} unlocked: <b>${list.map((g) => g.name).join(', ')}</b></p>` : '');

function ended(l, run) {
  const win = run.done === 'win';
  stage();
  if (!win) {
    save.coins += run.coins; keep();
    const why = { fuel: ['Out of fuel', 'Grab more cans, or put a bigger tank in.'], crash: ['Too many bumps', 'Leave a little earlier. A better bumper adds hearts.'], caught: ['Waffles got you', 'Save your nitro for when he gets close.'], beaten: [`${D.DISTRICTS[l.district].rival.name} got there first`, 'A bit more engine, or a bit more nitro, and it is yours.'] }[run.done];
    go('result', `<div class="sheet"><h2>${why[0]}</h2><p>${why[1]}</p><p class="earned">${icon.coin}<b>+${run.coins}</b> kept</p><button class="big" data-do="prep" data-arg="${l.n}">Try again</button><button class="big soft" data-do="garage">Garage</button></div>`);
    return;
  }
  const first = l.n === save.level, bonus = first ? l.reward : Math.round(l.reward / 2);
  const r = reward(l, run.stars, run.coins + bonus), rival = D.DISTRICTS[l.district].rival;
  let prize = '';
  if (l.kind === 'race' && !save.cars.includes(rival.car)) {
    save.cars.push(rival.car); save.car = rival.car; save.style.paint = ''; keep(); dress();
    prize = `<p class="gift">You won ${rival.name}'s car! <b>${D.CARS[rival.car].name}</b>: ${D.CARS[rival.car].does.toLowerCase()}.</p>`;
  }
  const goal = (ok, t) => `<li class="${ok ? 'ok' : ''}">${icon.star}${t}</li>`;
  go('result win', `<div class="sheet"><h2>${l.kind === 'race' ? `You beat ${rival.name}!` : l.kind === 'chase' ? 'Got away!' : 'Delivered!'}</h2><div class="bigstars">${stars(run.stars)}</div>
    <ul class="goals">${goal(true, 'Finished')}${goal(run.bumps <= 1, 'One bump or fewer')}${goal(run.stars === 3 || run.caught >= run.coinsSeen * 0.5, 'Half the coins')}</ul>
    <p class="earned">${icon.coin}<b>+${run.coins + bonus}</b></p>${prize}${gifts(r.fresh)}
    <button class="big" data-do="next">Next stop</button><button class="big soft" data-do="garage">Garage</button></div>`);
  celebrate(run.stars);
}

function built(l, grade) {
  const p = D.PARTS[l.district], old = save.parts[p.id] || 0;
  save.parts[p.id] = Math.max(old, grade);
  const first = l.n === save.level, coins = first ? l.reward : 15, r = reward(l, grade, coins);
  stage(); sfx('win');
  go('result win', `<div class="sheet"><h2>${p.name} built!</h2><div class="bigstars">${stars(grade)}</div><p>${D.GRADES[grade]} quality. ${grade > old ? `Your car has more ${p.does} for good.` : 'Your best one stays on the car.'}${grade < 3 ? ' Use less of the shelf for a better one.' : ''}</p><p class="earned">${icon.coin}<b>+${coins}</b></p>${gifts(r.fresh)}
    <button class="big" data-do="next">Next stop</button><button class="big soft" data-do="play" data-arg="${l.n}">Build again</button></div>`);
  celebrate(grade);
}

function celebrate(n) {
  for (let i = 0; i < n; i++) setTimeout(() => sfx('star'), 350 + i * 260);
  const colors = ['#ff5c9d', '#ffd45e', '#6ff0ff', '#a582ff', '#fff'];
  for (let i = 0; i < 70; i++) world.particles.emit((Math.random() - 0.5) * 5, 2.5 + Math.random() * 2, (Math.random() - 0.5) * 5, { color: colors[i % 5], kind: i % 2 ? 3 : 2, size: 0.35, spread: 2, up: 3, life: 2.2 });
}

const TABS = { tune: 'Tune', style: 'Style', cars: 'Cars' };
function garage(t = tab) {
  tab = t;
  let body = '';
  if (tab === 'tune') {
    const s = carStats(save);
    body = `<p class="stat">Top speed <b>${Math.round(s.speed * 4.4)}</b> km/h, fuel <b>${Math.round(s.tank)}</b> s, boost <b>${s.boost.toFixed(1)}</b> s, hearts <b>${s.hearts}</b></p>` + Object.entries(D.UPGRADES).map(([k, u]) => {
      const lv = save.upgrades[k], cost = D.upgradeCost(lv), max = lv >= D.UPGRADE_MAX;
      return `<div class="up"><div><b>${u.name}</b><small>${u.does}</small><span class="pips">${Array.from({ length: D.UPGRADE_MAX }, (_, i) => `<i class="${i < lv ? 'on' : ''}"></i>`).join('')}</span></div><button class="buy" data-do="buy" data-arg="${k}" ${max || save.coins < cost ? 'disabled' : ''}>${max ? 'Max' : icon.coin + cost}</button></div>`;
    }).join('') + `<h3>Built parts</h3><div class="built">${D.PARTS.map((p) => `<span class="g${save.parts[p.id] || 0}"><b>${p.name}</b><small>${save.parts[p.id] ? D.GRADES[save.parts[p.id]] : 'Not built yet'}</small></span>`).join('')}</div>`;
  }
  if (tab === 'style') {
    const have = starTotal();
    body = `<p class="stat">Stars unlock looks. You have <b>${have}</b>.</p>` + Object.entries(D.STYLE).map(([slot, list]) => `<h3>${D.STYLE_NAMES[slot]}</h3><div class="swatches">${list.map(([id, name, cost]) => {
      const dot = ['paint', 'glow', 'rims'].includes(slot), open = have >= cost, c = id === 'rainbow' ? 'conic-gradient(#ff5c8f,#ffd45e,#6dffb0,#49e6ff,#b06bff,#ff5c8f)' : id || (slot === 'paint' ? D.CARS[save.car].paint : slot === 'rims' ? '#c9c6d8' : '#3a2a68');
      return `<button class="${dot ? 'dot' : 'chip'} ${save.style[slot] === id ? 'on' : ''}" style="--c:${c}" data-do="wear" data-slot="${slot}" data-arg="${id}" ${open ? '' : 'disabled'} aria-label="${name}">${dot ? '<i></i>' : ''}<small>${open ? name : icon.star + cost}</small></button>`;
    }).join('')}</div>`).join('');
  }
  if (tab === 'cars') body = Object.entries(D.CARS).map(([id, c]) => {
    const own = save.cars.includes(id), from = D.DISTRICTS.find((d) => d.rival.car === id);
    const bar = (label, v) => `<span>${label}<i style="--v:${v}"></i></span>`;
    return `<div class="up car ${save.car === id ? 'on' : ''}"><div><b>${c.name}</b><small>${own ? c.does : `Beat ${from.rival.name} in ${from.name} to win it`}</small><div class="bars">${bar('Speed', 0.4 + c.speed / 7.5)}${bar('Grip', (c.grip - 0.6) / 0.6)}${bar('Nitro', (c.nitro - 0.5) / 0.9)}${bar('Fuel', 0.4 + c.tank / 24)}</div></div><button class="buy" data-do="car" data-arg="${id}" ${own && save.car !== id ? '' : 'disabled'}>${save.car === id ? 'Driving' : own ? 'Drive' : icon.lock}</button></div>`;
  }).join('');
  const at = screen === 'shop' ? $('.panel')?.scrollTop : 0;
  if (screen !== 'shop') stage();
  go('shop', `<header class="bar"><button class="round" data-do="map" aria-label="Back to the map">${icon.back}</button><span class="grow"></span>${wallet()}</header><div class="panel"><div class="tabs">${Object.entries(TABS).map(([k, v]) => `<button class="${k === tab ? 'on' : ''}" data-do="tab" data-arg="${k}">${v}</button>`).join('')}</div>${body}</div>`);
  $('.panel').scrollTop = at || 0;
}

const DO = {
  none() {}, title, map, prep: (a) => prep(+a), play: (a) => play(+a), next: () => prep(save.level), garage: () => garage(),
  tab: (a) => { $('.panel').scrollTop = 0; garage(a); },
  closeSheet: () => $('.sheet-wrap')?.remove(),
  pet: (a, el) => { save.pet = a; keep(); redo(+el.dataset.n); },
  route: (a, el) => { route = a; redo(+el.dataset.n); },
  mute: () => { save.muted = !save.muted; setMuted(save.muted); keep(); $('[data-do=mute]').innerHTML = save.muted ? icon.mute : icon.sound; },
  buy: (k) => { const cost = D.upgradeCost(save.upgrades[k]); if (save.coins < cost || save.upgrades[k] >= D.UPGRADE_MAX) return; save.coins -= cost; save.upgrades[k]++; keep(); sfx('buy'); garage(); },
  wear: (a, el) => { save.style[el.dataset.slot] = a; keep(); dress(); garage(); },
  car: (a) => { save.car = a; keep(); dress(); garage(); },
};
function redo(n) { const at = $('.sheet')?.scrollTop || 0; prep(n); $('.sheet').scrollTop = at; $('.sheet').classList.add('still'); }

ui.addEventListener('click', (e) => {
  startAudio();
  const el = e.target.closest('[data-do]');
  if (!el || el.disabled) return;
  if (el.dataset.do !== 'none') sfx('tap');
  DO[el.dataset.do](el.dataset.arg, el);
});
addEventListener('pointerdown', startAudio);
document.addEventListener('visibilitychange', () => sleepAudio(document.hidden));
for (const n of ['gesturestart', 'dblclick']) document.addEventListener(n, (e) => e.preventDefault());
document.addEventListener('contextmenu', (e) => { if (e.target.id !== 'name') e.preventDefault(); });

let last = 0;
function loop(now) {
  requestAnimationFrame(loop);
  if (trip && !trip.paused) world.lens.watch(now - last);
  const dt = Math.min(0.05, (now - last) / 1000 || 0.016); last = now;
  if (trip) trip.frame(dt);
  else if (screen === 'title') world.show(dt, 0.04);
  else if (screen === 'shop' || screen.startsWith('result')) world.show(dt, innerHeight > innerWidth ? 0.27 : 0, innerHeight > innerWidth ? 0 : 0.22);
}

(async () => {
  setMuted(save.muted);
  try { await Promise.race([document.fonts.load('40px "Lilita One"'), new Promise((r) => setTimeout(r, 1500))]); } catch { /* plain font is fine */ }
  try { world = new World($('#road')); } catch { ui.innerHTML = '<div class="sheet"><h2>This browser cannot draw 3D</h2><p>Try Safari or Chrome with everything up to date.</p></div>'; return; }
  title();
  requestAnimationFrame(loop);
  window.cherryNitro = { save, keep, get trip() { return trip; }, get world() { return world; }, garage, map, play, prep };
})();
