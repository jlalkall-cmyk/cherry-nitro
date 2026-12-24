// Invitation cups. A rival asks you to their circuit; everyone starts with a plain car and works up. Nothing here touches the main garage.
import * as D from './data.js';
import { carStats } from './race.js';
import { save, keep } from './save.js';

export const CUPS = [
  { id: 'bunny', host: 'clover', name: 'Bunny Hop Cup', opens: 8, invite: 'I made a race! With ribbons! Everyone starts in a little car. Please come?', cars: ['cherry', 'minty', 'peachy'], from: 0, to: 0.56, coins: 800, look: ['#ff9a5c', 'Bunny peach'] },
  { id: 'tea', host: 'bao', name: 'Bubble Tea Cup', opens: 20, invite: 'My cup, my rules: plain cars, big straws. The tea is on me.', cars: ['minty', 'taro', 'pixie'], from: 0.05, to: 0.62, coins: 1200, look: ['#b98a62', 'Milk tea'] },
  { id: 'heist', host: 'bandit', name: 'Midnight Heist Cup', opens: 32, invite: 'I may have borrowed a race track. Bring nothing. We start from zero.', cars: ['peachy', 'bubble', 'sugar'], from: 0.08, to: 0.72, coins: 1600, look: ['#2b3f8f', 'Heist blue'] },
  { id: 'crown', host: 'stardust', name: 'Rainbow Crown Cup', opens: 46, invite: 'You are invited to be dazzled. Leave that fast car at home, darling.', cars: ['taro', 'nova', 'comet'], from: 0.12, to: 0.7, coins: 2200, look: ['#ffe3f6', 'Unicorn pearl'] },
];
export const CUP_RACES = 6, CUP_MAX = 5;
const PRICE = [0, 330, 600], KINDS = ['race', 'sprint', 'race', 'knockout', 'race', 'boss'], SLOT = [0, 1, 3, 3, 0, 5], LAPS = [2, 1, 3, 3, 2, 2];
const NAMES = ['Warm-up', 'Quick Dash', 'Three Lapper', 'Last One Out', 'The Big One', 'The Final'];
export const CUP_UPGRADES = ['engine', 'tyres', 'nitro', 'gearbox'];
export const cupUpgradeCost = (lv) => 60 + lv * 45;
export const cupCarPrice = (tier) => PRICE[tier];

export const cupOpen = (c) => save.level + 1 >= c.opens;
export const freshCup = () => ({ race: 0, cash: 100, tier: 0, up: Object.fromEntries(CUP_UPGRADES.map((k) => [k, 0])), stars: [], won: 0, asked: 1 });
export const cupState = (id) => save.cups[id] || freshCup();
/** The car as it stands in the cup: its own upgrades, none of the main garage's parts. Each step up is a clearly better car. */
export function cupStats(c, st) {
  const s = carStats({ car: c.cars[st.tier], upgrades: { ...st.up, bumper: 0 } });
  return { ...s, speed: s.speed + st.tier * 1.8, grip: s.grip + st.tier * 0.06 };
}
const CODE = -100;
export const cupCode = (ci, r) => CODE - ci * 10 - r;
export const isCup = (n) => n <= CODE;
export function cupLevel(n) {
  const k = CODE - n, ci = Math.floor(k / 10), r = k % 10, c = CUPS[ci], hard = c.from + (c.to - c.from) * r / (CUP_RACES - 1), base = D.levelAt(((ci * 3 + r) % 12) * 6 + SLOT[r]);
  const crowd = ['toast', 'pearl', 'ruby', 'fern', 'truffle', 'nova', 'clover', 'bao', 'bandit', 'stardust'].filter((id) => id !== c.host), kind = KINDS[r];
  return {
    n, cup: c.id, r, kind, name: `${NAMES[r]}`, hard, area: { name: c.name, line: kind === 'boss' ? 'Last race. Just you and me.' : '' }, theme: D.AREAS[(ci * 2 + r) % D.AREAS.length].theme, rival: c.host, rain: false, laps: LAPS[r], traffic: 0,
    track: { ...base.track, mirror: !base.track.mirror }, field: kind === 'boss' ? [c.host] : [...[0, 1, 2, 3].map((i) => crowd[(ci * 3 + r + i) % crowd.length]), c.host],
    pace: (kind === 'boss' ? 37 : 37.4) + 19 * hard, paceGrip: 1.08 + 0.62 * hard, reward: 0,
  };
}
/** Cup money for a race: something for trying, more for a good finish. */
export const cupCash = (win, stars, coins) => (win ? 150 + stars * 50 : 90) + coins;

export function finishCup(l, race) {
  const c = CUPS.find((q) => q.id === l.cup), st = (save.cups[c.id] ||= freshCup()), win = race.done === 'win', cash = cupCash(win, race.stars, race.coins);
  st.cash += cash; let trophy = false, first = false;
  if (win) {
    st.stars[l.r] = Math.max(st.stars[l.r] || 0, race.stars);
    if (l.r === st.race) st.race++;
    if (st.race >= CUP_RACES && l.r === CUP_RACES - 1) { trophy = true; first = !st.won; st.won++; }
  }
  if (first) { save.coins += c.coins; save.stats.earned += c.coins; const look = 'paint:' + c.look[0]; if (!save.looks.includes(look)) save.looks.push(look); }
  keep();
  return { c, st, cash, win, trophy, first };
}
export function buyCupUpgrade(id, k) { const st = (save.cups[id] ||= freshCup()), cost = cupUpgradeCost(st.up[k]); if (st.up[k] >= CUP_MAX || st.cash < cost) return false; st.cash -= cost; st.up[k]++; keep(); return true; }
/** A better car starts with no upgrades, but you get half of what you spent on the old one back. */
export const tradeIn = (st) => Math.round(CUP_UPGRADES.reduce((a, k) => { for (let i = 0; i < st.up[k]; i++) a += cupUpgradeCost(i); return a; }, 0) / 2);
export function buyCupCar(id) {
  const st = (save.cups[id] ||= freshCup()), t = st.tier + 1; if (t > 2 || st.cash + tradeIn(st) < PRICE[t]) return false;
  st.cash += tradeIn(st) - PRICE[t]; st.tier = t; for (const k of CUP_UPGRADES) st.up[k] = 0; keep(); return true;
}
/** Run a won cup again from the start. The trophy stays. */
export function restartCup(id) { save.cups[id] = { ...freshCup(), won: save.cups[id].won }; keep(); }
