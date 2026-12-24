// What the player has done, what is next, and the rewards for it. No drawing in here.
import * as D from './data.js';
import { carStats, carLevel } from './race.js';
import { save, keep, starTotal, hasLook } from './save.js';
import { say } from './talk.js';

export const statsNow = (over = {}) => carStats({ ...save, ...over });
/** One number for how quick a car is. The other racers get one on the same scale, so the two can be compared. */
export const power = (s) => Math.round((s.speed - 30) * 6 + (s.grip - 0.8) * 150 + s.boost * 14 + s.launch * 10);
export const fieldPower = (l) => Math.round(((l.pace - 30) * 6 + (l.paceGrip - 0.8) * 150) * 0.85);
export function matchUp(l, mine) {
  const you = mine || power(statsNow()), them = fieldPower(l), r = you / them;
  return { you, them, mood: r >= 1.06 ? 'fast' : r >= 0.88 ? 'close' : 'slow', text: r >= 1.06 ? 'Your car is faster' : r >= 0.88 ? 'This will be close' : 'Their cars are faster. A garage visit would help' };
}

const looksOwned = () => Object.entries(D.STYLE).reduce((a, [slot, list]) => a + list.filter((o) => hasLook(slot, o)).length, 0);
const areasDone = () => Math.floor(save.level / D.PER_AREA);
/** Stickers: [id, name, icon, what to do, how far along, the three goals]. */
export const STICKERS = [
  ['wins', 'Winner', 'trophy', 'Come first', () => save.stats.wins, [5, 25, 75]],
  ['level', 'Going places', 'map', 'Finish levels', () => save.level, [12, 36, 84]],
  ['stars', 'Star girl', 'star', 'Collect stars', starTotal, [30, 90, 200]],
  ['drifts', 'Sideways queen', 'drift', 'Land drifts', () => save.stats.drifts, [30, 200, 700]],
  ['passes', 'Excuse me', 'flag', 'Overtake cars', () => save.stats.passes, [50, 250, 900]],
  ['boosts', 'Nitro heart', 'bolt', 'Fire nitro', () => save.stats.boosts, [40, 200, 700]],
  ['bosses', 'Boss lady', 'crown', 'Beat bosses', () => save.stats.bosses, [2, 6, 12]],
  ['escapes', 'No doughnuts here', 'siren', 'Escape Waffles', () => save.stats.escapes, [2, 8, 20]],
  ['knockouts', 'Last car standing', 'heart', 'Win knockouts', () => save.stats.knockouts, [1, 6, 18]],
  ['builds', 'Grease and glitter', 'wrench', 'Build parts', () => save.stats.builds, [3, 12, 30]],
  ['cars', 'Dream garage', 'car', 'Own cars', () => save.cars.length, [3, 9, 18]],
  ['looks', 'Best dressed', 'brush', 'Own looks', looksOwned, [20, 35, 50]],
  ['earned', 'Piggy bank', 'coin', 'Earn coins', () => save.stats.earned, [1500, 8000, 30000]],
  ['cups', 'Cup collector', 'trophy', 'Win cups', () => Object.values(save.cups).filter((c) => c.won).length, [1, 2, 4]],
  ['daily', 'Every day darling', 'gift', 'Win the race of the day', () => save.stats.daily, [1, 7, 25]],
].map(([id, name, icon, does, value, goals]) => ({ id, name, icon, does, value, goals }));
const PRIZE = [75, 200, 600];

export function sticker(s) {
  const got = save.stickers[s.id] || 0, v = s.value(), goal = s.goals[Math.min(got, 2)];
  return { ...s, got, v, goal, done: got >= 3, ready: got < 3 && v >= goal, share: Math.min(1, v / goal), prize: PRIZE[Math.min(got, 2)] };
}
export const stickersReady = () => STICKERS.map(sticker).filter((s) => s.ready);
export function claim(id) {
  const s = sticker(STICKERS.find((q) => q.id === id));
  if (!s.ready) return 0;
  save.stickers[id] = s.got + 1; earn(s.prize); keep(); return s.prize;
}
/** The three goals closest to done, for the home screen. */
export const closest = (n = 3) => STICKERS.map(sticker).filter((s) => !s.done).sort((a, b) => b.share - a.share).slice(0, n);

export function earn(coins) { save.coins += coins; save.stats.earned += coins; }

/** Your record against each racer. */
export const RIVAL_WINS = [3, 10, 25];
const RIVAL_PRIZE = [100, 300, 800];
export function rival(id) {
  const r = save.versus[id] || { w: 0, l: 0, got: 0 }, met = r.w + r.l > 0, got = r.got || 0, goal = RIVAL_WINS[Math.min(got, 2)];
  const mood = !met ? 'You have not raced yet' : got >= 3 ? 'Your biggest fan now' : r.w > r.l ? 'You are winning' : r.w === r.l ? 'Dead even' : 'Wants to stay ahead of you';
  const car = D.slipCar(id), owned = save.cars.includes(car);
  return { id, ...D.RACERS[id], ...r, slip: car, owned, open: !owned && r.w >= D.SLIP_AT, got, met, mood, goal, ready: got < 3 && r.w >= goal, prize: RIVAL_PRIZE[Math.min(got, 2)], share: Math.min(1, r.w / goal) };
}
export const rivals = () => Object.keys(D.RACERS).map(rival).sort((a, b) => b.met - a.met || b.w + b.l - a.w - a.l);
export function claimRival(id) { const r = rival(id); if (!r.ready) return 0; save.versus[id].got = r.got + 1; earn(r.prize); keep(); return r.prize; }

/** The next big thing: a boss with a car to win, or the next look the stars will unlock. */
export function nextPrizes() {
  const out = [], n = save.level, boss = n - (n % D.PER_AREA) + D.PER_AREA - 1, l = D.levelAt(boss), car = D.RACERS[l.rival].car;
  if (!save.cars.includes(car)) out.push({ kind: 'car', name: D.CARS[car].name, text: `Beat ${D.RACERS[l.rival].name} at level ${boss + 1}`, share: (n % D.PER_AREA) / D.PER_AREA });
  const have = starTotal(), look = Object.entries(D.STYLE).flatMap(([slot, list]) => list.filter((o) => o[2] > have).map((o) => ({ slot, name: o[1], at: o[2] }))).sort((a, b) => a.at - b.at)[0];
  if (look) out.push({ kind: 'look', name: `${look.name} ${D.STYLE_NAMES[look.slot].toLowerCase()}`, text: `${look.at - have} more star${look.at - have > 1 ? 's' : ''}`, share: have / look.at });
  return out;
}

export const rank = (n = save.level) => D.RANKS.filter((r) => n >= r[0]).at(-1)[1];
export const nextRank = () => D.RANKS.find((r) => save.level < r[0]);
/** One rival in the next race singles you out. Beating them pays a little extra. */
export function callout(l) {
  if (l.slip || l.day || l.cup || ['garage', 'drift'].includes(l.kind)) return null;
  const id = l.kind === 'boss' ? l.rival : l.field[(l.n * 7 + 1) % l.field.length];
  return { id, line: say(id, 'hi', l.n) };
}
/** Pays once for each area with every star in it. */
export function crown(l) {
  const i = Math.floor(l.n / D.PER_AREA); if (l.n < 0 || save.crowns[i]) return false;
  for (let s = 0; s < D.PER_AREA; s++) if ((save.stars[i * D.PER_AREA + s] || 0) < 3) return false;
  save.crowns[i] = 1; earn(D.CROWN_PRIZE); keep(); return true;
}

/** Write a finished race into the record books. Returns what changed, for the results screen. */
export function record(l, race) {
  const st = save.stats, win = race.done === 'win', before = carLevel(save.driven[save.car]);
  st.races++; st.drifts += race.drifts; st.passes += race.passes; st.boosts += race.boosts;
  if (win) {
    if (['race', 'sprint', 'knockout'].includes(l.kind)) { st.podiums++; if (race.place === 1) { st.wins++; if (l.kind === 'knockout') st.knockouts++; } }
    if (l.kind === 'boss') { st.wins++; st.bosses++; }
    if (l.kind === 'chase') st.escapes++;
    if (l.day && race.place === 1) st.daily++;
  }
  const versus = [];
  for (const id of l.field) {
    const c = race.others.find((o) => o.id === id), beat = l.kind === 'chase' ? win : !c || c.s < race.me.s, r = (save.versus[id] ||= { w: 0, l: 0, got: 0 });
    if (beat) r.w++; else r.l++;
    versus.push({ id, beat, w: r.w, l: r.l, opened: beat && r.w === D.SLIP_AT && !save.cars.includes(D.slipCar(id)) });
  }
  if (!l.cup) save.driven[save.car] = (save.driven[save.car] || 0) + 1;
  save.recent.unshift({ n: l.n, name: l.name, kind: l.kind, place: race.place, win, stars: win ? race.stars : 0 }); save.recent.length = Math.min(save.recent.length, 8);
  const call = callout(l), told = call && versus.find((v) => v.id === call.id), bounty = win && told?.beat && l.n === save.level ? D.BOUNTY : 0;
  const speaker = told || versus[0], line = speaker && { id: speaker.id, line: say(speaker.id, speaker.beat ? 'won' : 'lost', speaker.w + speaker.l) };
  const after = carLevel(save.driven[save.car]);
  keep();
  return { versus, bounty, line, carUp: after > before ? after : 0 };
}
export { carLevel, areasDone };
