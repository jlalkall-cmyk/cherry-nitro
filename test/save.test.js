import test from 'node:test';
import assert from 'node:assert/strict';
import { levelAt, CARS } from '../src/data.js';

// A phone that already has a save from the version before this one.
const old = { name: 'CHERRY', level: 31, stars: Object.fromEntries(Array.from({ length: 31 }, (_, n) => [n, 1 + (n % 3)])), coins: 1234, car: 'nova', cars: ['cherry', 'peachy', 'minty', 'taro', 'nova'], pet: 'boba', tyres: 'slick', muted: true, tips: { turn: 1 }, losses: { 31: 2 }, upgrades: { engine: 8, tyres: 5, nitro: 4, gearbox: 3, bumper: 2 }, parts: { turbo: 3, springs: 2, injector: 3, gears: 1 }, style: { paint: '#7a2bff', vinyl: 'hearts', rims: '#ff5c9d', glow: 'rainbow', topper: 'crown', spoiler: 'angel' } };
const store = new Map([['cherry-nitro-1', JSON.stringify(old)]]);
globalThis.localStorage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)) };
const { save, keep, upgradeSave } = await import('../src/save.js');

test('an older save keeps everything, and past wins are counted', () => {
  for (const k of ['name', 'level', 'coins', 'car', 'pet', 'tyres', 'muted']) assert.deepEqual(save[k], old[k], k);
  assert.deepEqual(save.stars, old.stars); assert.deepEqual(save.upgrades, old.upgrades); assert.deepEqual(save.losses, { 31: 2 });
  for (const [k, v] of Object.entries(old.style)) assert.equal(save.style[k], v, k);
  for (const [k, v] of Object.entries(old.parts)) assert.ok(save.parts[k] >= v, k);
  for (const c of old.cars) assert.ok(save.cars.includes(c), c);
  assert.ok(save.cars.includes('bubble'), 'beat level 30, so its car is hers'); assert.ok(save.parts.exhaust >= 1);
  assert.equal(save.stats.bosses, 5); assert.equal(save.versus.ruby.w, 1); assert.equal(levelAt(save.level).name, 'Firefly Sprint');
  assert.ok(save.cars.every((c) => CARS[c]));
});
test('the untouched original is put aside, and saving again changes nothing', () => {
  assert.equal(store.get('cherry-nitro-1-before-v2'), JSON.stringify(old));
  keep(); assert.deepEqual(upgradeSave(JSON.parse(store.get('cherry-nitro-1'))), JSON.parse(JSON.stringify(save)));
});
test('odd or half-empty saves never crash or lose the level', () => {
  for (const s of [{ level: 3 }, { level: 60, stars: null, cars: null, parts: [], upgrades: 'x' }, { v: 2, level: 9, cars: ['gone'], car: 'gone', pet: 'gone', wearing: ['gone'] }]) { const u = upgradeSave(s); assert.equal(u.level, s.level); assert.ok(CARS[u.car]); }
});
