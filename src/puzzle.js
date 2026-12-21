// The garage puzzle: take free parts off the pile and fill toolboxes of three.
import { rng } from './rng.js';

export const PIECES = ['gear', 'bolt', 'spring', 'piston', 'plug', 'wheel', 'nut', 'battery'];
const BOX = 3, OPEN = 2;

function layout(count, rand) {
  const cells = [];
  for (let layer = 0; cells.length < count; layer++) {
    const odd = layer % 2, side = odd ? 4 : 5;
    const spots = [];
    for (let y = 0; y < side; y++) for (let x = 0; x < side; x++) {
      const sx = x + odd / 2, sy = y + odd / 2;
      spots.push({ x: sx, y: sy, layer, rank: Math.hypot(sx - 2, sy - 2) + rand() * 1.8 });
    }
    spots.sort((a, b) => a.rank - b.rank);
    const want = Math.max(5, Math.round(count * 0.19));
    cells.push(...spots.slice(0, Math.min(want, count - cells.length)));
  }
  return cells.map(({ x, y, layer }, id) => ({ x, y, layer, id }));
}

const covers = (top, low) => top.layer > low.layer && Math.abs(top.x - low.x) < 0.95 && Math.abs(top.y - low.y) < 0.95;
const pick = (list, rand) => list[Math.floor(rand() * list.length)];

/** Part types are handed out along a real winning run, so every puzzle can be solved. */
export function makePuzzle({ types, boxes, slots, hold }, seed) {
  for (let attempt = 0; attempt < 200; attempt++) {
    const rand = rng(seed * 311 + attempt + 1);
    const pieces = layout(boxes * BOX, rand);
    const order = [];
    for (let i = 0; i < boxes; i++) order.push(pick(PIECES.slice(0, types).filter((t) => t !== order[i - 1]), rand));
    const need = order.map(() => BOX), left = new Set(pieces), solution = [];
    while (left.size) {
      const open = [];
      for (let i = 0; i < boxes && open.length < OPEN; i++) if (need[i] > 0) open.push(i);
      const last = open[open.length - 1], seen = new Set(open.map((i) => order[i])), later = [];
      let held = 0;
      for (let i = last + 1; i < boxes; i++) {
        held += BOX - need[i];
        // Never fill a later box completely from the pile, and never confuse it with an open one.
        if (i < last + 4 && need[i] > 1 && !seen.has(order[i])) later.push(i);
        seen.add(order[i]);
      }
      const box = later.length && held < hold && rand() < 0.5 ? pick(later, rand) : pick(open, rand);
      const all = [...left];
      const p = pick(all.filter((low) => !all.some((top) => covers(top, low))), rand);
      p.type = order[box]; need[box]--; left.delete(p); solution.push(p.id);
    }
    const test = new Puzzle({ pieces, order, slots });
    if (solution.every((id) => test.take(id)) && test.won && test.grade === 3) return { pieces, order, slots, solution };
  }
  throw new Error('no puzzle found');
}

export class Puzzle {
  constructor({ pieces, order, slots }) {
    this.pieces = new Map(pieces.map((p) => [p.id, p]));
    this.order = order.map((type) => ({ type, got: 0 }));
    this.slots = slots; this.held = []; this.peak = 0; this.boxesDone = 0; this.boxes = order.length;
    this.open = this.order.splice(0, OPEN);
    this.won = false; this.lost = false; this.events = [];
  }

  isFree(id) {
    const p = this.pieces.get(id);
    if (!p) return false;
    for (const q of this.pieces.values()) if (covers(q, p)) return false;
    return true;
  }

  take(id) {
    if (this.won || this.lost || !this.isFree(id)) return false;
    const p = this.pieces.get(id);
    const box = this.open.findIndex((b) => b && b.type === p.type);
    if (box < 0 && this.held.length >= this.slots) return false;
    this.pieces.delete(id);
    if (box >= 0) this.fill(box, p);
    else {
      this.held.push(p); this.peak = Math.max(this.peak, this.held.length);
      this.events.push({ type: 'hold', piece: p });
    }
    this.check();
    return true;
  }

  fill(i, p) {
    const box = this.open[i];
    this.events.push({ type: 'fill', piece: p, box: i, at: box.got });
    if (++box.got < BOX) return;
    this.boxesDone++;
    this.open[i] = this.order.shift() || null;
    this.events.push({ type: 'boxDone', box: i });
    this.settle();
  }

  /** Parts waiting in the slots jump into a box as soon as one wants them. */
  settle() {
    for (let k = 0; k < this.held.length; k++) {
      const i = this.open.findIndex((b) => b && b.type === this.held[k].type);
      if (i >= 0) return this.fill(i, this.held.splice(k, 1)[0]), this.settle();
    }
  }

  /** Helper: finish the first open box with parts from anywhere in the pile. */
  magnet() {
    const i = this.open.findIndex(Boolean);
    if (this.won || i < 0) return false;
    const box = this.open[i];
    for (let n = BOX - box.got; n > 0; n--) {
      const p = [...this.pieces.values()].filter((q) => q.type === box.type).sort((a, b) => b.layer - a.layer)[0];
      this.pieces.delete(p.id);
      this.fill(i, p);
    }
    this.lost = false;
    this.check();
    return true;
  }

  addSlot() { this.slots++; this.lost = false; }

  check() {
    this.won = this.open.every((b) => !b);
    if (this.won || this.held.length < this.slots) return;
    const want = this.open.filter(Boolean).map((b) => b.type);
    this.lost = ![...this.pieces.values()].some((p) => want.includes(p.type) && this.isFree(p.id));
  }

  /** 3 gold, 2 silver, 1 bronze: how few holding slots you leaned on. */
  get grade() { return this.peak <= 2 ? 3 : this.peak === 3 ? 2 : 1; }
}
