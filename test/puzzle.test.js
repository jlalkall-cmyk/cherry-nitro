import test from 'node:test';
import assert from 'node:assert/strict';
import { makeBuild, Build, layout, PILE_NAMES } from '../src/puzzle.js';
import { buildSize } from '../src/data.js';
import { rng } from '../src/rng.js';

test('every pile is symmetrical and can be finished', () => {
  for (const name of PILE_NAMES) for (const count of [27, 33, 36, 42, 45]) { const c = layout(name, count); assert.equal(c.length, count, name); for (const p of c) assert.ok(c.some((q) => q.layer === p.layer && q.y === p.y && q.x === 5 - p.x), name); }
  for (let stars = 0; stars < 5; stars++) for (let seed = 1; seed <= 150; seed++) {
    const p = makeBuild(buildSize(stars), seed), g = new Build(p);
    for (const id of p.solution) assert.ok(g.take(id));
    assert.ok(g.won && g.done === g.sets && Object.values(g.need).every((v) => Math.abs(v) < 1e-9));
  }
});
function play(p, smart, r) {
  const g = new Build(p);
  while (!g.won && !g.lost) {
    const free = [...g.pieces.values()].filter((q) => g.isFree(q.id)), have = (t) => g.tray.filter((q) => q.type === t).length, near = (t) => free.filter((q) => q.type === t).length;
    const rate = (f) => (have(f.type) ? have(f.type) * 3 + near(f.type) : near(f.type) >= 3 ? 4 : near(f.type)) + r();
    assert.ok(g.take((smart ? free.map((f) => [rate(f), f]).sort((a, b) => b[0] - a[0])[0][1] : free[Math.floor(r() * free.length)]).id));
  }
  return g;
}
test('thinking wins, random tapping does not', () => {
  const r = rng(7);
  for (let stars = 0; stars < 5; stars++) {
    let dumb = 0, smart = 0, neat = 0;
    for (let s = 1; s <= 200; s++) { const p = makeBuild(buildSize(stars), s); dumb += play(p, false, r).won; const g = play(p, true, r); smart += g.won; neat += g.won && g.neat; }
    console.log(`build star ${stars + 1}: random taps ${dumb / 2}%, simple thinking ${smart / 2}% (neat ${neat / 2}%)`);
    assert.ok(smart >= 150 && dumb < 40);
  }
});
test('the helper and undo never break a build', () => {
  for (let s = 1; s <= 60; s++) {
    const g = new Build(makeBuild(buildSize(4), s)); const id = [...g.pieces.keys()].find((i) => g.isFree(i)); g.take(id); assert.ok(g.undo()); assert.ok(g.isFree(id));
    while (!g.won) assert.ok(g.magnet());
  }
});
