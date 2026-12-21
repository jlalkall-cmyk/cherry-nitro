import test from 'node:test';
import assert from 'node:assert/strict';
import { makePuzzle, Puzzle } from '../src/puzzle.js';
import { levelAt } from '../src/data.js';
import { rng } from '../src/rng.js';

const garages = [4, 10, 16, 22, 28, 34, 40, 46, 70, 94];

test('every garage puzzle can be solved, and gold is possible', () => {
  for (const n of garages) for (let seed = 1; seed <= 60; seed++) {
    const p = makePuzzle(levelAt(n).puzzle, seed), g = new Puzzle(p);
    for (const id of p.solution) assert.ok(g.take(id));
    assert.ok(g.won && g.held.length === 0);
    assert.equal(g.grade, 3);
  }
});

const play = (p, smart, r) => {
  const g = new Puzzle(p);
  while (!g.won && !g.lost) {
    const free = [...g.pieces.values()].filter((q) => g.isFree(q.id));
    const hit = free.filter((q) => g.open.some((b) => b && b.type === q.type));
    let pool = hit.length && (smart || g.held.length >= g.slots) ? hit : free;
    if (smart && !hit.length) { // like a person: move whatever is hiding a wanted part
      const hides = (f) => [...g.pieces.values()].filter((w) => g.open.some((b) => b && b.type === w.type) && f.layer > w.layer && Math.abs(f.x - w.x) < 0.95 && Math.abs(f.y - w.y) < 0.95).length;
      const most = Math.max(...free.map(hides));
      pool = free.filter((f) => hides(f) === most);
    }
    assert.ok(g.take(pool[Math.floor(r() * pool.length)].id));
  }
  return g;
};

test('careless tapping loses more than careful tapping', () => {
  const r = rng(7);
  for (const n of [4, 10, 16, 22]) {
    let dumb = 0, smart = 0, gold = 0;
    for (let s = 1; s <= 200; s++) {
      const p = makePuzzle(levelAt(n).puzzle, s);
      dumb += play(p, false, r).won;
      const g = play(p, true, r); smart += g.won; gold += g.won && g.grade === 3;
    }
    console.log(`garage ${n + 1}: random taps win ${dumb / 2}%, simple careful play ${smart / 2}% (gold ${gold / 2}%)`);
    assert.ok(smart > dumb && smart >= 170);
  }
});

test('the magnet never breaks a puzzle', () => {
  for (let s = 1; s <= 50; s++) {
    const g = new Puzzle(makePuzzle(levelAt(22).puzzle, s));
    while (!g.won) assert.ok(g.magnet());
    assert.equal(g.pieces.size, 0);
  }
});
