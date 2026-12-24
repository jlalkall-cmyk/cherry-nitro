// Building a part: tap loose pieces onto the tray. Three the same snap together and go into the part.
import { rng } from './rng.js';

export const PIECES = ['gear', 'bolt', 'spring', 'piston', 'plug', 'wheel', 'nut', 'battery'];
export const SET = 3;

// Every pile is a tidy picture, the same on both sides. X marks a piece on the bottom layer.
const PILES = {
  heart: ['XX..XX', 'XXXXXX', 'XXXXXX', '.XXXX.', '..XX..'],
  bow: ['XX..XX', 'XXXXXX', 'XXXXXX', 'XXXXXX', 'XX..XX'],
  diamond: ['.XXXX.', 'XXXXXX', 'XXXXXX', '.XXXX.', '..XX..'],
  crown: ['X.XX.X', 'XXXXXX', 'XXXXXX', 'XXXXXX'],
  flower: ['.XXXX.', 'XXXXXX', 'XX..XX', 'XXXXXX', '.XXXX.'],
};
export const PILE_NAMES = Object.keys(PILES);

export function layout(name, count) {
  const mask = PILES[name], on = (x, y) => mask[y]?.[x] === 'X', top = (5 - mask.length) / 2;
  const even = [], odd = [];
  for (let y = 0; y < mask.length; y++) for (let x = 0; x < 3; x++) if (on(x, y)) even.push([[x, y], [5 - x, y]]);
  for (let y = 0; y < mask.length - 1; y++) for (let x = 0; x < 3; x++) if (on(x, y) && on(x + 1, y) && on(x, y + 1) && on(x + 1, y + 1)) odd.push(x === 2 ? [[2.5, y + 0.5]] : [[x + 0.5, y + 0.5], [4.5 - x, y + 0.5]]);
  const middle = (g) => Math.hypot(g[0][0] - 2.5, g[0][1] - (mask.length - 1) / 2);
  const cells = [];
  for (let layer = 0; cells.length < count && layer < 12; layer++) {
    const groups = [...(layer % 2 ? odd : even)].sort((a, b) => middle(a) - middle(b));
    const room = layer === 0 ? 99 : layer === 1 ? 14 : 8; let used = 0;
    for (const g of groups) if (g.length <= count - cells.length && used + g.length <= room) { used += g.length; for (const [x, y] of g) cells.push({ x, y: y + top, layer }); }
  }
  return cells.map((c, id) => ({ ...c, id }));
}
const covers = (a, b) => a.layer > b.layer && Math.abs(a.x - b.x) < 0.95 && Math.abs(a.y - b.y) < 0.95;
const pick = (list, rand) => list[Math.floor(rand() * list.length)];

/** Kinds are dealt out along a real winning run, so every pile can be finished. */
export function makeBuild({ sets, types, slots }, seed) {
  const rand = rng(seed * 311 + 7), pile = PILE_NAMES[seed % PILE_NAMES.length], pieces = layout(pile, sets * SET);
  if (pieces.length !== sets * SET) throw new Error('pile does not fit');
  const kinds = Array.from({ length: sets }, (_, i) => PIECES[i % types]);
  for (let i = kinds.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [kinds[i], kinds[j]] = [kinds[j], kinds[i]]; }
  const left = new Set(pieces), open = [], solution = [];
  while (left.size) {
    while (open.length < 2 && kinds.length) { const k = kinds.findIndex((t) => !open.some((o) => o.type === t)); open.push({ type: kinds.splice(Math.max(0, k), 1)[0], need: SET }); }
    const all = [...left], free = all.filter((p) => !all.some((q) => covers(q, p))), o = rand() < 0.68 ? open[0] : pick(open, rand), p = pick(free, rand);
    p.type = o.type; left.delete(p); solution.push(p.id);
    if (--o.need === 0) open.splice(open.indexOf(o), 1);
  }
  return { pieces, slots, solution, pile };
}

export class Build {
  constructor({ pieces, slots }) {
    this.pieces = new Map(pieces.map((p) => [p.id, { ...p }])); this.slots = slots; this.tray = []; this.events = [];
    this.need = {}; for (const p of pieces) this.need[p.type] = (this.need[p.type] || 0) + 1 / SET;
    this.sets = pieces.length / SET; this.done = 0; this.peak = 0; this.last = null; this.won = this.lost = false;
  }
  isFree(id) { const p = this.pieces.get(id); return !!p && ![...this.pieces.values()].some((q) => covers(q, p)); }
  take(id) {
    if (this.won || this.lost || !this.isFree(id)) return false;
    const p = this.pieces.get(id); this.pieces.delete(id); this.drop(p); this.last = this.tray.includes(p) ? p : null;
    this.check(); return true;
  }
  /** Same kinds sit side by side on the tray. */
  drop(p) {
    let at = this.tray.length; this.tray.forEach((q, i) => { if (q.type === p.type) at = i + 1; });
    this.tray.splice(at, 0, p); this.events.push({ type: 'tray', piece: p, at });
    if (this.tray.filter((q) => q.type === p.type).length < SET) { this.peak = Math.max(this.peak, this.tray.length); return; }
    this.tray = this.tray.filter((q) => q.type !== p.type); this.need[p.type]--; this.done++; this.events.push({ type: 'join', kind: p.type });
  }
  undo() { const p = this.last; if (!p || this.won || !this.tray.includes(p)) return null; this.tray.splice(this.tray.indexOf(p), 1); this.pieces.set(p.id, p); this.last = null; this.lost = false; return p; }
  /** Helper: finish the set that is furthest along, with pieces from anywhere in the pile. */
  magnet() {
    if (this.won) return false;
    const have = (t) => this.tray.filter((p) => p.type === t).length, type = Object.keys(this.need).filter((t) => this.need[t] > 0).sort((a, b) => have(b) - have(a))[0];
    for (let n = SET - have(type); n > 0; n--) { const p = [...this.pieces.values()].filter((q) => q.type === type).sort((a, b) => b.layer - a.layer)[0]; this.pieces.delete(p.id); this.drop(p); }
    this.last = null; this.lost = false; this.check(); return true;
  }
  addSlot() { this.slots++; this.lost = false; }
  check() { this.won = this.pieces.size === 0 && !this.tray.length; this.lost = !this.won && this.tray.length >= this.slots; }
  /** Tidy work: never more than five pieces waiting. */
  get neat() { return this.peak <= 5; }
}
