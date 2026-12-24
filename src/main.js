// Screens and the main loop.
import * as D from './data.js';
import { trackFor, autopilot } from './race.js';
import { World } from './world.js';
import { Drive } from './drive.js';
import { openWorkbench } from './workbench.js';
import { save, keep, starTotal, unlockedBetween, carLook, hasLook } from './save.js';
import * as P from './progress.js';
import { say } from './talk.js';
import * as C from './cups.js';
import { icon, face } from './art.js';
import { partArt } from './partart.js';
import { startAudio, sfx, setMuted, setSong, sleepAudio } from './audio.js';

const $ = (s) => document.querySelector(s), ui = $('#ui'), hud = $('#hud');
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const stars = (n, of = 3) => `<span class="stars">${Array.from({ length: of }, (_, i) => `<i class="${i < n ? 'on' : ''}">${icon.star}</i>`).join('')}</span>`;
const wallet = () => `<span class="pill">${icon.star}<b>${starTotal()}</b></span><span class="pill">${icon.coin}<b>${save.coins}</b></span>`;
const nth = (n) => n + (['th', 'st', 'nd', 'rd'][n] || 'th'), kmh = (v) => Math.round(v * 4.4);
const meter = (share) => `<i class="meter" style="--v:${Math.max(0, Math.min(1, share))}"></i>`;
const today = () => D.dayNumber();
const KIND = {
  race: ['Race', 'Finish in the top three to go through. Come first for all three stars.'],
  sprint: ['Sprint', 'One long road, no second lap. Finish in the top three.'],
  chase: ['Chase', 'Officer Waffles thinks you have his doughnut. Reach the line before he catches you.'],
  knockout: ['Knockout', 'Every so often, whoever is last goes home. Stay out of last place!'],
  drift: ['Drift show', 'No rivals. Hold Drift round the bends to score points before the finish line.'],
  boss: ['Boss race', 'Just the two of you.'],
  garage: ['Garage', 'Build a part. It goes on every car you own, for good.'],
};

let world, trip = null, screen = 'title', tab = 'tune', preview = null;
function dress() { world.setCar(carLook(preview?.look || {})); world.demo = preview?.slot || ''; }
function go(name, html) { screen = name; ui.className = name; ui.innerHTML = html; ui.scrollTop = 0; }
function stage() { world.setTheme('show'); world.setRacers({}); setSong('calm'); preview = null; dress(); }
const TABS = [['home', 'Home', 'home'], ['map', 'Levels', 'map'], ['garage', 'Garage', 'wrench'], ['rivals', 'Rivals', 'flag'], ['me', 'Progress', 'trophy']];
/** The bar along the bottom of every menu, so home is always one tap away. */
function nav(on) {
  const badge = { me: P.stickersReady().length, rivals: P.rivals().filter((r) => r.ready).length };
  return `<nav class="nav">${TABS.map(([id, name, ic]) => `<button class="${id === on ? 'on' : ''}" data-do="${id}">${icon[ic]}<span>${name}</span>${badge[id] ? `<em>${badge[id]}</em>` : ''}</button>`).join('')}</nav>`;
}
function sheet(html, cls = '') { $('.sheet-wrap')?.remove(); const w = document.createElement('div'); w.className = 'sheet-wrap ' + cls; w.dataset.do = 'closeSheet'; w.innerHTML = `<div class="sheet" data-do="none">${html}</div>`; ui.append(w); }

const levelFor = (n) => (C.isCup(n) ? C.cupLevel(n) : n <= -10 ? D.slipLevel(Object.keys(D.RACERS)[-10 - n], save.level) : n < 0 ? D.dailyLevel(today()) : D.levelAt(n));
const bubble = (id, line) => `<div class="bubble">${face(D.RACERS[id].kind)}<p><b>${D.RACERS[id].name}</b>${line}</p></div>`;

function title() {
  stage();
  const [a, b] = D.CONFIG.title.split(' ');
  go('title', `<div class="logo"><span>${esc(a)}</span><b>${esc(b)}</b>${D.CONFIG.dedication ? `<p class="dedication">${esc(D.CONFIG.dedication)}</p>` : ''}</div>
    <div class="start"><label>Your racer name, for the number plate<input id="name" maxlength="10" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="CHERRY" value="${esc(save.name)}"></label>
    <button class="big" data-do="home">Play</button></div>`);
  $('#name').addEventListener('input', (e) => { save.name = e.target.value.trim().slice(0, 10); keep(); });
  $('#name').addEventListener('change', dress);
}

/** Six dots: where you are in this area. */
function steps(at = save.level) {
  const first = at - (at % D.PER_AREA);
  return `<div class="steps">${Array.from({ length: D.PER_AREA }, (_, s) => { const n = first + s, l = D.levelAt(n); return `<span class="${n < at ? 'done' : n === at ? 'now' : ''} ${l.kind}">${n < at ? icon.check : l.kind === 'boss' ? face(D.RACERS[l.rival].kind) : icon[l.kind]}</span>`; }).join('')}</div>`;
}

function home() {
  if (screen !== 'home') stage();
  const l = D.levelAt(save.level), day = today(), gift = save.gift.day < day, raced = save.dailyWon >= day, you = P.power(P.statsNow()), call = P.callout(l);
  go('home', `<header class="bar"><button class="round" data-do="mute" aria-label="Sound">${save.muted ? icon.mute : icon.sound}</button><span class="grow"></span>${wallet()}</header>
    <div class="where"><h1>Level ${save.level + 1}</h1><p>${l.area.name}</p>${steps()}<p class="rank">${icon.crown}${P.rank()}</p></div>
    <div class="mycar"><b>${D.CARS[save.car].name}</b><span>Car level ${P.carLevel(save.driven[save.car])}</span><span>Power ${you}</span></div>
    <div class="hub"><div class="extras"><button class="${gift ? 'ready' : ''}" data-do="gift">${icon.gift}<span>${gift ? 'Open daily gift' : 'Gift tomorrow'}</span></button><button class="${raced ? '' : 'ready'}" data-do="daily">${icon.flag}<span>${raced ? 'Daily race won' : 'Race of the day'}</span></button></div>
      ${call ? bubble(call.id, call.line) : ''}<div class="goals-card">${P.nextPrizes().map((p) => `<div><span>${icon[p.kind === 'car' ? 'car' : 'brush']}</span><p><b>Next: ${p.name}</b><small>${p.text}</small></p>${meter(p.share)}</div>`).join('')}${P.closest(1).map((s) => `<div><span>${icon[s.icon]}</span><p><b>${s.name}</b><small>${s.ready ? 'Ready in Progress!' : `${s.does}: ${s.v} of ${s.goal}`}</small></p>${meter(s.share)}</div>`).join('')}</div>
      <button class="big" data-do="prep" data-arg="${save.level}">${l.kind === 'garage' ? 'Build' : 'Race'} level ${save.level + 1}</button></div>${nav('home')}`);
  if (D.festive() && !save.presents[presentKey()]) present();
  else if (save.news < 2) news();
  else { const ci = C.CUPS.findIndex((c) => C.cupOpen(c) && !save.cups[c.id]); if (ci >= 0) invite(ci); }
}
const presentKey = () => { const d = new Date(); return 'xmas' + (d.getMonth() === 0 ? d.getFullYear() - 1 : d.getFullYear()); };
function invite(ci) {
  const c = C.CUPS[ci]; save.cups[c.id] = C.freshCup(); keep(); sfx('star');
  sheet(`<h2>You're invited!</h2>${bubble(c.host, c.invite)}<h3>${c.name}</h3><p>Six races, and everyone starts from scratch with a plain car. Earn cup money, buy faster cars, win the trophy. Your own cars and coins stay safe at home.</p><button class="big" data-do="cup" data-arg="${ci}">Have a look</button><button class="big soft" data-do="closeSheet">Maybe later</button>`, 'mid');
}
function cup(ci) {
  const c = C.CUPS[ci], st = C.cupState(c.id), car = c.cars[st.tier], done = st.race >= C.CUP_RACES, you = P.power(C.cupStats(c, st)), next = done ? null : C.cupLevel(C.cupCode(ci, st.race)), trade = C.tradeIn(st);
  world.setTheme('show'); world.setRacers({}); preview = { look: { car } }; dress(); const at = screen === 'shop cup' ? $('.panel').scrollTop : 0;
  const more = st.tier < 2 ? c.cars[st.tier + 1] : null, price = more && C.cupCarPrice(st.tier + 1) - trade;
  go('shop cup', `<header class="bar"><button class="round" data-do="rivals" aria-label="Back">${icon.back}</button><h1>${c.name}</h1><span class="grow"></span><span class="pill cash">${icon.trophy}<b>${st.cash}</b></span></header>
    <div class="panel"><div class="steps">${Array.from({ length: C.CUP_RACES }, (_, r) => `<span class="${r < st.race ? 'done' : r === st.race ? 'now' : ''}">${r < st.race ? icon.check : r === 5 ? face(D.RACERS[c.host].kind) : r + 1}</span>`).join('')}</div>
      ${done ? `<p class="gift">You won the ${c.name}! The trophy is yours.</p><button class="big" data-do="cupAgain" data-arg="${ci}">Play it again from scratch</button>` : `<div class="match ${you >= P.fieldPower(next) * 1.06 ? 'fast' : you >= P.fieldPower(next) * 0.88 ? 'close' : 'slow'}"><span>You <b>${you}</b></span><span>Race ${st.race + 1}: ${next.name}</span><span>Them <b>${P.fieldPower(next)}</b></span></div><button class="big" data-do="prep" data-arg="${C.cupCode(ci, st.race)}">Race ${st.race + 1} of 6</button>`}
      <p class="stat">You have <b>${st.cash}</b> cup money. It only works in this cup.</p>
      ${more ? `<div class="up"><div><b>${D.CARS[more].name}</b><small>A faster car. Starts fresh${trade ? `, with ${trade} back for your old upgrades` : ''}. Power ${P.power(C.cupStats(c, { ...st, tier: st.tier + 1, up: C.freshCup().up }))} before upgrades</small></div><button class="buy" data-do="cupCar" data-arg="${ci}" ${st.cash < price ? 'disabled' : ''}>${icon.trophy}${price}</button></div>` : '<p class="stat">You have the fastest car in this cup.</p>'}
      ${C.CUP_UPGRADES.map((k) => { const lv = st.up[k], max = lv >= C.CUP_MAX, cost = C.cupUpgradeCost(lv); return `<div class="up"><div><b>${D.UPGRADES[k].name}</b><small>${D.UPGRADES[k].does}</small><span class="pips">${Array.from({ length: C.CUP_MAX }, (_, i) => `<i class="${i < lv ? 'on' : ''}"></i>`).join('')}</span></div><button class="buy" data-do="cupUp" data-k="${k}" data-arg="${ci}" ${max || st.cash < cost ? 'disabled' : ''}>${max ? 'Max' : icon.trophy + cost}</button></div>`; }).join('')}
      <p class="stat">Win the cup for <b>${c.coins}</b> coins, a trophy and <b>${c.look[1]}</b> paint.</p></div>${nav('rivals')}`);
  $('.panel').scrollTop = at;
}
const cupOf = (l) => C.CUPS.findIndex((c) => c.id === l.cup);
/** After a cup race: cup money, the next step, and the trophy at the end. */
function cupEnded(l, race) {
  const note = P.record(l, race), r = C.finishCup(l, race), ci = cupOf(l), win = r.win; stage();
  if (!win) { save.losses[l.n] = (save.losses[l.n] || 0) + 1; keep(); } else delete save.losses[l.n];
  if (r.trophy) sfx('win');
  go('result win', `<div class="sheet"><h2>${r.trophy ? 'You won the cup!' : win ? (race.place === 1 ? 'You won!' : nth(race.place) + ' place') : race.done === 'out' ? 'Knocked out' : nth(race.place) + ' place'}</h2>${win ? `<div class="bigstars">${stars(race.stars)}</div>` : '<p>You need the top three. Spend your cup money on something faster and have another go.</p>'}
    ${r.trophy ? `<div class="present">${icon.trophy}</div>${r.first ? `<p class="gift"><b>+${r.c.coins} coins</b> and <b>${r.c.look[1]}</b> paint for all your cars!</p>` : ''}` : ''}${note.line ? bubble(note.line.id, note.line.line) : ''}<p class="earned">${icon.trophy}<b>+${r.cash}</b> cup money</p>${versusRow(note.versus)}
    <button class="big" data-do="cup" data-arg="${ci}">${r.trophy ? 'See the cup' : 'Shop and race on'}</button><button class="big soft" data-do="home">Home</button></div>`);
  if (win) celebrate(race.stars);
}
function present() {
  sheet(`<div class="present">${icon.gift}</div><h2>Merry Christmas${save.name ? ', ' + esc(save.name) : ''}!</h2><p>There is a present here for you, with love.</p><button class="big" data-do="unwrap">Open it</button>`, 'mid');
}
function unwrap() {
  save.presents[presentKey()] = 1; save.looks.push('topper:santa', 'topper:antlers'); P.earn(500); save.style.topper = 'santa'; keep(); dress(); sfx('win'); celebrate(3);
  sheet(`<h2>All yours!</h2><p>A <b>Santa hat</b> (you're wearing it), <b>antlers</b> and <b>500 coins</b>. The whole town has put its lights up too.</p><button class="big" data-do="home">Lovely</button>`, 'mid');
}
function news() {
  save.news = 2; keep();
  sheet(`<h2>Lots of new things</h2><p>All your progress is safe: <b>level ${save.level + 1}</b>, <b>${starTotal()} stars</b>, <b>${save.cars.length} cars</b>.</p><ul class="news"><li>${icon.map}Levels just keep going now, through four brand new areas</li><li>${icon.wrench}A new way to build parts, and you always see what you get</li><li>${icon.flag}A rivals board, so you know who you're beating</li><li>${icon.trophy}Stickers to collect. Some are already waiting for you!</li></ul><button class="big" data-do="closeSheet">Let's go</button>`, 'mid');
}
function gift() {
  const day = today();
  if (save.gift.day >= day) { sheet(`<h2>Already opened</h2><p>Come back tomorrow for the next one.</p>${giftRow()}<button class="big" data-do="closeSheet">OK</button>`, 'mid'); return; }
  const coins = D.DAILY_GIFTS[save.gift.count % 7]; save.gift = { day, count: save.gift.count + 1 }; P.earn(coins); keep(); sfx('win'); home(); celebrate(1);
  sheet(`<h2>+${coins} coins!</h2>${giftRow()}<p>Miss a day and nothing is lost. It just waits for you.</p><button class="big" data-do="closeSheet">Thank you</button>`, 'mid');
}
const giftRow = () => { const at = (save.gift.count - 1) % 7; return `<div class="week">${D.DAILY_GIFTS.map((c, i) => `<span class="${i <= at ? 'on' : ''}">${i <= at ? icon.check : icon.gift}<small>${c}</small></span>`).join('')}</div>`; };

function map() {
  const at = Math.floor(save.level / D.PER_AREA);
  const areas = Array.from({ length: at + 2 }, (_, i) => {
    const a = D.areaAt(i), first = i * D.PER_AREA, got = Array.from({ length: 6 }, (_, s) => save.stars[first + s] || 0).reduce((x, y) => x + y, 0);
    const nodes = Array.from({ length: 6 }, (_, s) => {
      const n = first + s, l = D.levelAt(n), open = n <= save.level;
      return `<li class="s${s} ${open ? '' : 'locked'} ${n === save.level ? 'now' : ''}"><button data-do="prep" data-arg="${n}" ${open ? '' : 'disabled'}><span class="node ${l.kind}">${open ? n + 1 : icon.lock}</span><span class="label"><b>${l.name}</b><small>${KIND[l.kind][0]}</small>${n < save.level ? stars(save.stars[n] || 0) : ''}</span></button></li>`;
    }).join('');
    return `<section class="district ${a.base || a.theme} ${a.tint ? 'tint ' + a.tint : ''}"><h2>${a.name}</h2><p class="sum">${i <= at ? `${icon.star} ${got} of 18` : `Opens at level ${first + 1}`}</p><ol>${nodes}</ol></section>`;
  }).join('');
  go('map', `<header class="bar"><h1>Level ${save.level + 1}</h1><span class="grow"></span>${wallet()}</header>${areas}<p class="more">The road keeps going...</p>${nav('map')}`);
  $('li.now')?.scrollIntoView({ block: 'center' });
}

function partGain(id, plus = 1) {
  const p = D.PARTS.find((q) => q.id === id), a = P.statsNow(), b = P.statsNow({ parts: { ...save.parts, [id]: (save.parts[id] || 0) + plus } });
  const show = { speed: ['Top speed', kmh, ' km/h'], grip: ['Cornering', (v) => Math.round(v * 100), ''], nitro: ['Nitro time', (v) => v.toFixed(1), ' s'], launch: ['Acceleration', (v) => Math.round(v * 100), ''], charge: ['Nitro filling', (v) => Math.round(v * 100), '%'], tough: ['Knock protection', (v) => Math.round(v * 100), '%'] }[p.stat];
  const key = p.stat === 'nitro' ? 'boost' : p.stat, x = show[1](a[key]), y = show[1](b[key]);
  return { p, name: show[0], from: x, to: y, unit: show[2], power: [P.power(a), P.power(b)], line: `${show[0]} <b>${x}</b> to <b class="up-to">${y}${show[2]}</b>` };
}

function prep(n) {
  const l = levelFor(n), own = l.slip && save.cars.includes(D.slipCar(l.slip)), beaten = n >= 0 && n < save.level, call = beaten ? null : P.callout(l);
  let body;
  if (l.kind === 'garage') {
    const have = save.parts[l.part] || 0, full = have >= D.PART_MAX, g = partGain(l.part, full ? 0 : 1);
    body = `<div class="says">${partArt(l.part)}<div><p>${KIND.garage[1]}</p>${stars(have, D.PART_MAX)}</div></div><p class="reward">${beaten ? 'You already have this one. Build more stars in Garage, Parts.' : full ? 'Yours is as good as it gets, so this one pays coins.' : `You get: ${g.line}`}</p>`;
  } else {
    const track = trackFor(l), m = P.matchUp(l, l.cup && P.power(C.cupStats(C.CUPS[cupOf(l)], C.cupState(l.cup)))), gadgets = l.cup ? [] : Object.keys(D.GADGETS).filter((g) => save.gadgets.includes(g));
    const r = D.RACERS[l.rival], v = P.rival(l.rival), car = r.car, prize = l.kind === 'boss' && !l.slip && !l.cup && !beaten && !save.cars.includes(car);
    const pet = (id) => { const p = D.PETS[id]; return `<button class="card ${save.pet === id ? 'on' : ''}" data-do="pet" data-arg="${id}" data-n="${n}">${face(p.kind)}<b>${p.name}</b><small>${p.does}</small></button>`; };
    const tyre = (id) => `<button class="card way ${save.tyres === id ? 'on' : ''}" data-do="tyres" data-arg="${id}" data-n="${n}"><b>${D.TYRES[id].name}</b><small>${D.TYRES[id].does}</small></button>`;
    body = `<div class="says"><svg class="route" viewBox="0 0 100 100" aria-hidden="true"><path d="${track.map(100).path}"/></svg><p>${l.area.line && l.kind === 'boss' ? `<q>${l.area.line}</q><br>` : ''}${l.slip ? `<q>${say(l.slip, 'slip', 0)}</q><br>${own ? 'You already won this one, so it is just for fun.' : `Win, and <b>${D.CARS[D.slipCar(l.slip)].name}</b> is yours.`}` : KIND[l.kind][1]}${prize ? ` Win and <b>${D.CARS[car].name}</b> is yours!` : ''}</p></div>
      ${l.field.length ? `<div class="grid">${l.field.map((id) => { const q = P.rival(id); return `<span>${face(q.kind)}<small>${q.name}</small><small class="score">${q.met ? `${q.w}-${q.l}` : 'new'}</small></span>`; }).join('')}</div>` : ''}
      ${call && l.kind !== 'boss' ? bubble(call.id, `${call.line} <small>Beat ${D.RACERS[call.id].name} for ${D.BOUNTY} extra coins.</small>`) : ''}
      ${l.kind === 'boss' && v.met ? `<p class="stat">You and ${r.name}: <b>${v.w}</b> won, <b>${v.l}</b> lost.</p>` : ''}
      ${l.kind === 'drift' ? '' : `<div class="match ${m.mood}"><span>You <b>${m.you}</b></span><span>${m.text}</span><span>Them <b>${m.them}</b></span></div>`}
      <p class="stat"><b>${l.laps}</b> lap${l.laps > 1 ? 's' : ''}, <b>${track.corners}</b> corners${l.rain ? '. The road is slippery, so rain tyres help' : ''}.${l.cup ? '' : ` Finish for <b>${beaten || own ? Math.round(l.reward / 2) : l.reward}</b> coins.`}</p>
      <h3>Pick your tyres</h3><div class="cards">${Object.keys(D.TYRES).map(tyre).join('')}</div><h3>Who rides along?</h3><div class="cards">${save.pets.map(pet).join('')}</div>
      ${gadgets.length ? `<h3>Gadgets, up to ${D.GADGET_SLOTS}</h3><div class="cards">${gadgets.map((id) => `<button class="card ${save.wearing.includes(id) ? 'on' : ''}" data-do="wearGadget" data-arg="${id}" data-n="${n}"><b>${D.GADGETS[id].name}</b><small>${D.GADGETS[id].does}</small></button>`).join('')}</div>` : ''}`;
  }
  sheet(`<button class="round close" data-do="closeSheet" aria-label="Close">${icon.back}</button><small class="where-now">${l.slip || l.cup ? l.area.name : n < 0 ? 'New every day' : `Level ${n + 1}, ${l.area.name}`}</small><h2>${l.name}</h2>${body}${l.kind === 'garage' && beaten ? '<button class="big" data-do="tab" data-arg="parts">See my parts</button>' : `<button class="big" data-do="play" data-arg="${n}">${l.kind === 'garage' ? 'Build it' : 'Race'}</button>`}`);
}

function play(n) {
  const l = levelFor(n);
  if (l.kind === 'garage') { build(l.part, l); return; }
  go('driving', '');
  trip = new Drive(hud, world, l, { rig: l.cup ? { car: C.CUPS[cupOf(l)].cars[C.cupState(l.cup).tier], stats: C.cupStats(C.CUPS[cupOf(l)], C.cupState(l.cup)) } : null, tyres: save.tyres, ease: save.losses[n] || 0, track: trackFor(l), seed: Math.floor(Math.random() * 1e6), onQuit: () => { trip = null; if (l.cup) cup(cupOf(l)); else home(); }, onEnd: (race) => { trip = null; if (l.cup) cupEnded(l, race); else ended(l, race); } });
}
/** Build a star for a part: free on a garage level, or with a kit bought in the garage. */
function build(id, l = null) {
  const have = save.parts[id] || 0, full = have >= D.PART_MAX, g = partGain(id, full ? 0 : 1);
  setSong('calm'); go('garagegame', '');
  openWorkbench(ui, { part: g.p, stars: Math.min(have, 4), gain: full ? 'Already the best there is' : g.line }, { onQuit: () => (l ? home() : garage('parts')), onDone: (neat) => built(id, g, neat, l, full) });
}

/** Save the result and work out what it unlocked. */
function reward(l, got, coins) {
  const before = starTotal();
  if (l.n >= 0) { save.stars[l.n] = Math.max(save.stars[l.n] || 0, got); if (l.n === save.level) save.level++; }
  P.earn(coins); keep();
  return unlockedBetween(before, starTotal());
}
const gifts = (list) => (list.length ? `<p class="gift">New look${list.length > 1 ? 's' : ''} unlocked: <b>${list.map((g) => g.name).join(', ')}</b></p>` : '');
/** How far along everything is, shown after every level. */
function standing(l) {
  const s = P.closest(1)[0], next = P.nextPrizes()[0];
  return `<div class="standing">${l && l.n >= 0 ? `<small>${D.areaAt(Math.floor(save.level / 6)).name}, level ${save.level + 1} next</small>${steps()}` : ''}${[next && [icon[next.kind === 'car' ? 'car' : 'brush'], next.name, next.text, next.share], s && [icon[s.icon], s.name, s.ready ? 'Ready to collect!' : `${s.v} of ${s.goal}`, s.share]].filter(Boolean).map(([ic, a, b, v]) => `<div>${ic}<b>${a}</b><small>${b}</small>${meter(v)}</div>`).join('')}</div>`;
}
const versusRow = (list) => (list.length ? `<div class="grid versus">${list.map((v) => `<span class="${v.beat ? 'beat' : ''}">${face(D.RACERS[v.id].kind)}<small>${v.beat ? 'Beat' : 'Lost to'} ${D.RACERS[v.id].name}</small><small class="score">${v.w}-${v.l}</small></span>`).join('')}</div>` : '');

function ended(l, race) {
  const win = race.done === 'win', note = P.record(l, race), up = note.carUp ? `<p class="gift"><b>${D.CARS[save.car].name}</b> reached car level <b>${note.carUp}</b>. A little faster!</p>` : '';
  stage();
  if (!win) {
    P.earn(race.coins); save.losses[l.n] = (save.losses[l.n] || 0) + 1; keep();
    const why = race.done === 'caught' ? ['Waffles got you', 'Save your nitro for when he gets close, and drift the corners.'] : race.done === 'out' ? ['Knocked out', 'Keep one car behind you. Save a nitro for when the countdown gets low.']
      : l.kind === 'drift' ? ['So close', `You scored ${Math.round(race.score * 10)} and needed ${race.targets[0]}. Hold Drift and keep turning, all the way round each bend.`]
        : l.kind === 'boss' ? [`${D.RACERS[l.rival].name} got there first`, 'A bit more engine or tyre in the garage, and it is yours.'] : [`${nth(race.place)} place`, 'You need the top three. Drift through corners to fill your nitro, then use it on the straights.'];
    const m = P.matchUp(l);
    go('result', `<div class="sheet"><h2>${why[0]}</h2><p>${why[1]}</p>${note.line ? bubble(note.line.id, note.line.line) : ''}${versusRow(note.versus)}${l.kind === 'drift' ? '' : `<p class="stat">Your power <b>${m.you}</b>, theirs <b>${m.them}</b>. They'll go a little easier next time.</p>`}<p class="earned">${icon.coin}<b>+${race.coins}</b> kept</p>${up}<button class="big" data-do="prep" data-arg="${l.n}">Try again</button><div class="pair"><button class="big soft" data-do="garage">Garage</button><button class="big soft" data-do="home">Home</button></div></div>`);
    return;
  }
  delete save.losses[l.n];
  const day = l.day !== undefined, keepsake = l.slip ? D.slipCar(l.slip) : D.RACERS[l.rival].car, first = l.slip ? !save.cars.includes(keepsake) : day ? save.dailyWon < l.day : l.n === save.level, rankWas = P.rank(), bonus = first ? l.reward : Math.round(l.reward / 2);
  if (day) save.dailyWon = l.day;
  const fresh = reward(l, race.stars, race.coins + bonus + note.bounty), crowned = P.crown(l), r = D.RACERS[l.rival];
  let prize = '';
  if (l.kind === 'boss' && !save.cars.includes(keepsake)) {
    save.cars.push(keepsake); save.car = keepsake; save.style.paint = ''; keep(); dress();
    prize = `<p class="gift">You won ${r.name}'s car! <b>${D.CARS[keepsake].name}</b>. ${D.CARS[keepsake].does}.</p>`;
  }
  const goal = (ok, t) => `<li class="${ok ? 'ok' : ''}">${icon.star}${t}</li>`, placed = ['race', 'sprint', 'knockout'].includes(l.kind);
  const goals = placed ? goal(true, 'Top three') + goal(race.place <= 2, 'Second or better') + goal(race.place === 1, 'First') : l.kind === 'drift' ? race.targets.map((t) => goal(race.score * 10 >= t, `${t} points`)).join('') : goal(true, l.kind === 'boss' ? 'Won' : 'Escaped') + goal(race.bumps <= 3, 'Three knocks or fewer') + goal(race.caught >= race.coinsTotal * 0.35, 'A third of the coins');
  if (P.rank() !== rankWas) prize += `<p class="gift">New rank: <b>${P.rank()}</b>!</p>`;
  if (crowned) prize += `<p class="gift">Every star in the area! <b>+${D.CROWN_PRIZE} coins</b></p>`;
  for (const v of note.versus) if (v.opened) prize += `<p class="gift">That's ${D.SLIP_AT} wins over ${D.RACERS[v.id].name}. Challenge them for <b>their own car</b> on the Rivals page!</p>`;
  const newArea = first && l.n >= 0 && save.level % D.PER_AREA === 0 ? `<p class="gift">New area open: <b>${D.areaAt(save.level / D.PER_AREA).name}</b>!</p>` : '';
  go('result win', `<div class="sheet"><h2>${l.kind === 'boss' ? `You beat ${r.name}!` : l.kind === 'chase' ? 'Got away!' : l.kind === 'drift' ? `${Math.round(race.score * 10)} points!` : race.place === 1 ? 'You won!' : nth(race.place) + ' place'}</h2><div class="bigstars">${stars(race.stars)}</div>
    <ul class="goals">${goals}</ul><p class="earned">${icon.coin}<b>+${race.coins + bonus + note.bounty}</b>${note.bounty ? ` with ${D.BOUNTY} for beating ${D.RACERS[note.line.id].name}` : ''}</p>${note.line ? bubble(note.line.id, note.line.line) : ''}${prize}${newArea}${up}${gifts(fresh)}${versusRow(note.versus)}${standing(l)}
    <button class="big" data-do="next">${l.n < 0 ? 'Back to' : 'On to'} level ${save.level + 1}</button><div class="pair"><button class="big soft" data-do="garage">Garage</button><button class="big soft" data-do="home">Home</button></div></div>`);
  celebrate(race.stars);
}

function built(id, g, neat, l, full) {
  const now = Math.min(D.PART_MAX, (save.parts[id] || 0) + (full ? 0 : 1)); save.parts[id] = now; save.stats.builds++;
  if (!l) { save.kits = { ...save.kits, [id]: 0 }; }
  const coins = (l ? l.reward : 0) + (neat ? 50 : 0) + (full ? 150 : 0), fresh = l ? reward(l, 3, coins) : (P.earn(coins), keep(), []);
  stage(); sfx('win');
  go('result win', `<div class="sheet"><h2>${g.p.name} built!</h2><div class="newpart">${partArt(id)}${stars(now, D.PART_MAX)}</div>
    ${full ? '' : `<div class="change"><b>${g.name}</b><span>${g.from}</span>${icon.arrow}<span class="up-to">${g.to}${g.unit}</span></div><div class="change"><b>Car power</b><span>${g.power[0]}</span>${icon.arrow}<span class="up-to">${g.power[1]}</span></div><p>It's on every car you own, for good.</p>`}
    ${coins ? `<p class="earned">${icon.coin}<b>+${coins}</b>${neat ? ' with a tidy tray bonus' : ''}</p>` : ''}${gifts(fresh)}${standing(l)}
    <button class="big" data-do="next">On to level ${save.level + 1}</button><div class="pair"><button class="big soft" data-do="tab" data-arg="parts">My parts</button><button class="big soft" data-do="home">Home</button></div></div>`);
  celebrate(3);
}

function celebrate(n) {
  for (let i = 0; i < n; i++) setTimeout(() => sfx('star'), 350 + i * 260);
  const colors = ['#ff5c9d', '#ffd45e', '#6ff0ff', '#a582ff', '#fff'];
  for (let i = 0; i < 70; i++) world.particles.emit((Math.random() - 0.5) * 5, 2.5 + Math.random() * 2, (Math.random() - 0.5) * 5, { color: colors[i % 5], kind: i % 2 ? 3 : 2, size: 0.35, spread: 2, up: 3, life: 2.2 });
}

const SHOP = {
  tune: ['Tune', () => {
    const s = P.statsNow();
    return `<p class="stat">Power <b>${P.power(s)}</b>, top speed <b>${kmh(s.speed)}</b> km/h, cornering <b>${Math.round(s.grip * 100)}</b></p>` + Object.entries(D.UPGRADES).map(([k, u]) => {
      const lv = save.upgrades[k], cost = D.upgradeCost(lv), max = lv >= D.UPGRADE_MAX, plus = max ? 0 : P.power(P.statsNow({ upgrades: { ...save.upgrades, [k]: lv + 1 } })) - P.power(s);
      return `<div class="up"><div><b>${u.name}</b><small>${u.does}${plus ? ` <em>+${plus} power</em>` : ''}</small><span class="pips">${Array.from({ length: D.UPGRADE_MAX }, (_, i) => `<i class="${i < lv ? 'on' : ''}"></i>`).join('')}</span></div><button class="buy" data-do="buy" data-arg="${k}" ${max || save.coins < cost ? 'disabled' : ''}>${max ? 'Max' : icon.coin + cost}</button></div>`;
    }).join('');
  }],
  parts: ['Parts', () => `<p class="stat">Built parts work on every car. Garage levels give you a kit for free, or buy one here.</p>` + D.PARTS.map((p) => {
    const have = save.parts[p.id] || 0, max = have >= D.PART_MAX, cost = D.kitCost(have), paid = save.kits?.[p.id];
    return `<div class="up"><span class="thumb ${have ? '' : 'none'}">${partArt(p.id)}</span><div><b>${p.name}</b><small>${max ? `Best ${p.does} there is` : partGain(p.id).line}</small>${stars(have, D.PART_MAX)}</div><button class="buy" data-do="kit" data-arg="${p.id}" ${max || (!paid && save.coins < cost) ? 'disabled' : ''}>${max ? 'Max' : paid ? 'Build' : icon.coin + cost}</button></div>`;
  }).join('')],
  gadgets: ['Gadgets', () => `<p class="stat">Take up to <b>${D.GADGET_SLOTS}</b> into every race.</p>` + Object.entries(D.GADGETS).map(([id, g]) => {
    const own = save.gadgets.includes(id), on = save.wearing.includes(id);
    return `<div class="up ${on ? 'on' : ''}"><div><b>${g.name}</b><small>${g.does}</small></div><button class="buy" data-do="gadget" data-arg="${id}" ${!own && save.coins < g.cost ? 'disabled' : ''}>${own ? (on ? 'Take off' : 'Use') : icon.coin + g.cost}</button></div>`;
  }).join('')],
  style: ['Style', () => {
    const have = starTotal(), b = preview?.item;
    return `${b ? `<div class="trying"><span>Trying <b>${b[1]}</b></span><button class="buy" data-do="buyLook" ${save.coins < b[3] ? 'disabled' : ''}>${icon.coin}${b[3]}</button></div>` : ''}<p class="stat">Stars unlock looks, and coins buy the special ones. Tap one to try it on.</p>` + Object.entries(D.STYLE).map(([slot, list]) => `<h3>${D.STYLE_NAMES[slot]}</h3><div class="swatches">${list.map((o) => {
      const [id, name, need, cost] = o, open = hasLook(slot, o); if (need < 0 && !open) return '';
      const dot = ['paint', 'glow', 'rims', 'smoke', 'flame'].includes(slot), c = id === 'rainbow' ? 'conic-gradient(#ff5c8f,#ffd45e,#6dffb0,#49e6ff,#b06bff,#ff5c8f)' : id || (slot === 'paint' ? D.CARS[save.car].paint : slot === 'rims' ? '#c9c6d8' : slot === 'flame' ? '#9a7dff' : '#3a2a68');
      const on = preview?.slot === slot ? preview.item[0] === id : save.style[slot] === id;
      return `<button class="${dot ? 'dot' : 'chip'} ${on ? 'on' : ''}" style="--c:${c}" data-do="wear" data-slot="${slot}" data-arg="${id}" ${open || cost ? '' : 'disabled'} aria-label="${name}">${dot ? '<i></i>' : ''}<small>${open ? name : cost ? (dot ? '' : name + ' ') + icon.coin + cost : icon.star + (need - have) + ' more'}</small></button>`;
    }).join('')}</div>`).join('');
  }],
  cars: ['Cars', () => `<p class="stat">You own <b>${save.cars.length}</b> of ${Object.keys(D.CARS).length}. Cars level up as you race them. Rivals have special ones to win too.</p>` + Object.entries(D.CARS).filter(([id, c]) => !c.from || save.cars.includes(id)).map(([id, c]) => {
    const own = save.cars.includes(id), area = D.AREAS.findIndex((a) => D.RACERS[a.rival].car === id), lv = P.carLevel(save.driven[id]), next = D.CAR_LEVELS[lv], bar = (label, v) => `<span>${label}<i style="--v:${v}"></i></span>`;
    return `<div class="up car ${save.car === id ? 'on' : ''}"><div><b>${c.name}</b> <em class="pow">${P.power(P.statsNow({ car: id }))} power</em><small>${own || c.cost ? c.does : `Beat ${D.RACERS[D.AREAS[area].rival].name} at level ${area * 6 + 6} to win it`}</small>${own ? `<small>Car level ${lv}${next ? `, ${next - (save.driven[id] || 0)} races to the next` : ', the top'}</small>` : ''}<div class="bars">${bar('Speed', 0.25 + c.speed / 10.5)}${bar('Corners', 0.3 + (c.grip - 1) * 2.8)}${bar('Nitro', (c.nitro - 0.5) / 1.15)}${bar('Launch', 0.35 + (c.launch - 1) * 1.8)}</div></div><button class="buy" data-do="${own || !c.cost ? 'car' : 'buyCar'}" data-arg="${id}" ${own ? (save.car === id ? 'disabled' : '') : c.cost && save.coins >= c.cost ? '' : 'disabled'}>${save.car === id ? 'Driving' : own ? 'Drive' : c.cost ? icon.coin + c.cost : icon.lock}</button></div>`;
  }).join('')],
  pets: ['Pets', () => Object.entries(D.PETS).map(([id, p]) => {
    const own = save.pets.includes(id);
    return `<div class="up ${save.pet === id ? 'on' : ''}">${face(p.kind)}<div><b>${p.name}</b><small>${p.does}</small></div><button class="buy" data-do="${own ? 'choosePet' : 'adopt'}" data-arg="${id}" ${own ? (save.pet === id ? 'disabled' : '') : save.coins >= p.cost ? '' : 'disabled'}>${own ? (save.pet === id ? 'With you' : 'Choose') : icon.coin + p.cost}</button></div>`;
  }).join('')],
};
function garage(t = tab) {
  const same = screen === 'shop' && t === tab, at = same ? $('.panel')?.scrollTop : 0, slide = $('.tabs')?.scrollLeft || 0; tab = t;
  if (screen !== 'shop') stage(); else if (!same && preview) { preview = null; dress(); }
  go('shop', `<header class="bar"><h1>${D.CARS[save.car].name}</h1><span class="grow"></span>${wallet()}</header><div class="panel"><div class="tabs">${Object.entries(SHOP).map(([k, v]) => `<button class="${k === tab ? 'on' : ''}" data-do="tab" data-arg="${k}">${v[0]}</button>`).join('')}</div>${SHOP[tab][1]()}</div>${nav('garage')}`);
  $('.panel').scrollTop = at || 0; $('.tabs').scrollLeft = slide;
}

function rivals() {
  const all = P.rivals(), w = all.reduce((a, r) => a + r.w, 0), lost = all.reduce((a, r) => a + r.l, 0);
  go('page', `<header class="bar"><h1>Rivals</h1><span class="grow"></span>${wallet()}</header><p class="lead">You've beaten rivals <b>${w}</b> times and lost <b>${lost}</b>.</p><h2>Invitations</h2>${C.CUPS.map((c, ci) => { const st = C.cupState(c.id), open = C.cupOpen(c); return `<button class="cupcard ${open ? '' : 'shut'}" data-do="cup" data-arg="${ci}" ${open ? '' : 'disabled'}>${face(D.RACERS[c.host].kind)}<span><b>${c.name}</b><small>${open ? (st.won ? 'Won! Trophy on the shelf' : st.race ? `${st.race} of 6 races done` : `From ${D.RACERS[c.host].name}. Start from scratch`) : `Opens at level ${c.opens}`}</small>${meter(st.won ? 1 : st.race / 6)}</span>${open ? (st.won ? icon.trophy : icon.arrow) : icon.lock}</button>`; }).join('')}<h2>Head to head</h2>${all.map((r) => `<div class="rival ${r.met ? '' : 'unmet'}">${face(r.kind)}<div><b>${r.met ? r.name : '???'}</b><small>${r.met ? `${r.id === 'waffles' ? 'Police car' : 'Drives ' + D.CARS[r.car].name}. ${r.mood}` : r.mood}</small>${r.met ? `<div class="tug"><i style="--v:${r.w / (r.w + r.l)}"></i><span>${r.w} won</span><span>${r.l} lost</span></div>${r.owned ? `<small class="won-it">You won ${D.CARS[r.slip].name}</small>` : r.open ? `<button class="slip" data-do="prep" data-arg="${-10 - Object.keys(D.RACERS).indexOf(r.id)}">${icon.car}Race for their car</button>` : `<small>${D.SLIP_AT - r.w} more win${D.SLIP_AT - r.w > 1 ? 's' : ''} and you can race for their car</small>`}` : ''}</div>${!r.met ? '' : r.ready ? `<button class="buy" data-do="claimRival" data-arg="${r.id}">${icon.coin}${r.prize}</button>` : `<span class="medals">${stars(r.got)}<small>${r.got < 3 ? `${r.goal - r.w} more wins` : 'Done!'}</small></span>`}</div>`).join('')}${nav('rivals')}`);
}

function me() {
  const s = save.stats, got = P.STICKERS.map(P.sticker), fact = (v, t) => `<span><b>${v}</b><small>${t}</small></span>`;
  go('page', `<header class="bar"><h1>${save.name ? esc(save.name) : 'My progress'}</h1><span class="grow"></span>${wallet()}</header>
    <div class="rankcard">${icon.crown}<div><b>${P.rank()}</b><small>${P.nextRank() ? `Next: ${P.nextRank()[1]} at level ${P.nextRank()[0] + 1}` : 'The very top'}</small></div></div>
    <div class="facts">${fact(save.level, 'levels done')}${fact(s.wins, 'wins')}${fact(s.podiums + s.bosses, 'top threes')}${fact(`${save.cars.length}/${Object.keys(D.CARS).length}`, 'cars')}${fact(s.drifts, 'drifts')}${fact(s.passes, 'overtakes')}</div>
    <h2>Areas</h2>${Array.from({ length: Math.max(D.AREAS.length, Math.floor(save.level / 6) + 1) }, (_, i) => { const n = Math.max(0, Math.min(6, save.level - i * 6)); return `<div class="arearow"><b>${D.areaAt(i).name}</b><small>${n === 6 ? 'Done' : `${n} of 6`}</small>${save.crowns[i] ? icon.crown : ''}${meter(n / 6)}</div>`; }).join('')}
    <h2>Stickers</h2><div class="stickers">${got.map((q) => `<div class="stick t${q.got} ${q.ready ? 'ready' : ''}"><span>${icon[q.icon]}</span><b>${q.name}</b><small>${q.does}: ${q.done ? q.v : `${Math.min(q.v, q.goal)} of ${q.goal}`}</small>${q.ready ? `<button class="buy" data-do="claim" data-arg="${q.id}">${icon.coin}${q.prize}</button>` : stars(q.got)}${q.done || q.ready ? '' : meter(q.share)}</div>`).join('')}</div>
    <h2>Last races</h2>${save.recent.length ? save.recent.map((r) => `<div class="arearow"><b>${r.n >= 0 ? `Level ${r.n + 1}: ` : ''}${r.name}</b><small>${r.win ? (['race', 'sprint', 'knockout'].includes(r.kind) ? nth(r.place) : 'Won') : 'Lost'}</small>${stars(r.stars)}</div>`).join('') : '<p class="lead">Your next race will show up here.</p>'}${nav('me')}`);
}
const paid = (cost) => { if (save.coins < cost) return false; save.coins -= cost; sfx('buy'); return true; };
const stay = (fn) => { const y = ui.scrollTop; fn(); ui.scrollTop = y; };

const DO = {
  cup: (a) => cup(+a), cupCar: (a) => { if (C.buyCupCar(C.CUPS[+a].id)) { sfx('win'); cup(+a); celebrate(1); } }, cupUp: (a, el) => { if (C.buyCupUpgrade(C.CUPS[+a].id, el.dataset.k)) { sfx('buy'); cup(+a); } }, cupAgain: (a) => { C.restartCup(C.CUPS[+a].id); cup(+a); },
  none() {}, title, home, map, rivals, me, gift, unwrap, prep: (a) => prep(+a), play: (a) => play(+a), daily: () => prep(-1), next: () => { home(); prep(save.level); }, garage: () => garage(),
  tab: (a) => garage(a),
  closeSheet: () => $('.sheet-wrap')?.remove(),
  pet: (a, el) => { save.pet = a; keep(); redo(+el.dataset.n); },
  tyres: (a, el) => { save.tyres = a; keep(); redo(+el.dataset.n); },
  wearGadget: (a, el) => { toggle(a); redo(+el.dataset.n); },
  mute: () => { save.muted = !save.muted; setMuted(save.muted); keep(); $('[data-do=mute]').innerHTML = save.muted ? icon.mute : icon.sound; },
  buy: (k) => { if (save.upgrades[k] < D.UPGRADE_MAX && paid(D.upgradeCost(save.upgrades[k]))) { save.upgrades[k]++; keep(); garage(); } },
  kit: (id) => { const have = save.parts[id] || 0; if (have >= D.PART_MAX) return; if (!save.kits?.[id]) { if (!paid(D.kitCost(have))) return; save.kits = { ...save.kits, [id]: 1 }; keep(); } build(id); },
  gadget: (id) => { if (save.gadgets.includes(id)) toggle(id); else if (paid(D.GADGETS[id].cost)) { save.gadgets.push(id); if (save.wearing.length < D.GADGET_SLOTS) save.wearing.push(id); keep(); } garage(); },
  wear: (a, el) => {
    const slot = el.dataset.slot, item = D.STYLE[slot].find((o) => o[0] === a);
    if (hasLook(slot, item)) { save.style[slot] = a; preview = null; keep(); } else if (item[3]) preview = { slot, item, look: { [slot]: a } };
    dress(); garage();
  },
  buyLook: () => { const { slot, item } = preview; if (!paid(item[3])) return; save.looks.push(slot + ':' + item[0]); save.style[slot] = item[0]; preview = null; keep(); dress(); garage(); },
  car: (a) => { if (!save.cars.includes(a)) return; save.car = a; keep(); dress(); garage(); },
  buyCar: (a) => { if (!paid(D.CARS[a].cost)) return; save.cars.push(a); save.car = a; save.style.paint = ''; keep(); dress(); garage(); celebrate(3); },
  choosePet: (a) => { save.pet = a; keep(); garage(); },
  adopt: (a) => { if (!paid(D.PETS[a].cost)) return; save.pets.push(a); save.pet = a; keep(); garage(); celebrate(1); },
  claim: (a) => { if (P.claim(a)) { sfx('win'); stay(me); } },
  claimRival: (a) => { if (P.claimRival(a)) { sfx('win'); stay(rivals); } },
};
/** Two gadgets at most: a third takes the place of the oldest. */
function toggle(id) { const w = save.wearing, i = w.indexOf(id); if (i >= 0) w.splice(i, 1); else { w.push(id); if (w.length > D.GADGET_SLOTS) w.shift(); } keep(); }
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
  const dt = Math.min(0.05, (now - last) / 1000 || 0.016), tall = innerHeight > innerWidth; last = now;
  if (trip) trip.frame(dt);
  else if (screen === 'title') world.show(dt, 0.04);
  else if (screen === 'home') world.show(dt, tall ? 0.06 : 0, tall ? 0 : 0.2);
  else if (screen.startsWith('shop') || screen.startsWith('result')) world.show(dt, tall ? 0.29 : 0, tall ? 0 : 0.22);
}

(async () => {
  setMuted(save.muted); keep();
  try { await Promise.race([document.fonts.load('40px "Lilita One"'), new Promise((r) => setTimeout(r, 1500))]); } catch { /* plain font is fine */ }
  try { world = new World($('#road')); } catch { ui.innerHTML = '<div class="sheet"><h2>This browser cannot draw 3D</h2><p>Try Safari or Chrome with everything up to date.</p></div>'; return; }
  world.festive = D.festive();
  title();
  requestAnimationFrame(loop);
  window.cherryNitro = { save, keep, get trip() { return trip; }, get world() { return world; }, garage, cup, map, home, rivals, me, play, prep, autopilot, levelAt: D.levelAt, D };
})();
