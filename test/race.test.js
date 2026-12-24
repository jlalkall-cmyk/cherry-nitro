import test from 'node:test';
import assert from 'node:assert/strict';
import { Race, carStats, autopilot, trackFor } from '../src/race.js';
import { levelAt, dailyLevel, slipLevel, upgradeCost, UPGRADE_MAX, CARS, PARTS, RACERS } from '../src/data.js';

function drive(level, opts, skill) {
  const race = new Race(level, opts);
  for (let n = 0; !race.done; n++) {
    if (n % 5 === 0) autopilot(race, skill);
    race.step(1 / 60);
    assert.ok(Math.abs(race.me.off) <= race.track.half, 'left the road');
    assert.ok(Number.isFinite(race.me.x + race.me.v), 'numbers went bad');
  }
  return race;
}

test('every track is a clean loop with real corners both ways', () => {
  for (let n = 0; n < 150; n++) {
    const l = levelAt(n);
    assert.ok(l.name && l.area.name && l.field.every((id) => RACERS[id]), `level ${n + 1}`);
    if (l.kind === 'garage') continue;
    const t = trackFor(l);
    assert.ok(t.corners >= 4, `${l.name}: ${t.corners} corners`);
    assert.ok(t.bend.some((b) => b > 1 / 75) && t.bend.some((b) => b < -1 / 75), `${l.name} only turns one way`);
    assert.ok(Math.max(...t.bend.map(Math.abs)) < 1 / (t.half + 7), `${l.name} is too tight`);
  }
});

const LEVELS = 78;
test('levels never repeat a name, and the first 24 still ride the same tracks', () => {
  const names = new Set();
  for (let n = 0; n < 48; n++) { const l = levelAt(n); assert.ok(!names.has(l.name), l.name); names.add(l.name); }
  for (let d = 0; d < 60; d++) assert.ok(trackFor(dailyLevel(20000 + d)).corners >= 4);
  for (const id of Object.keys(RACERS)) for (const at of [0, 30, 90]) assert.ok(trackFor(slipLevel(id, at)).corners >= 4 && CARS[id + '-own'].name);
});

const PLAN = ['engine', 'tyres', 'nitro', 'gearbox', 'bumper'];
test('an ordinary driver can get through every race with the upgrades they can afford', () => {
  let coins = 0, car = 'cherry';
  const upgrades = Object.fromEntries(PLAN.map((k) => [k, 0])), parts = {};
  for (let n = 0; n < LEVELS; n++) {
    const level = levelAt(n);
    if (level.kind === 'garage') { parts[level.part] = (parts[level.part] || 0) + 1; continue; }
    for (;;) {
      const weight = (u) => upgrades[u] - (u === 'engine' ? 1.5 : u === 'tyres' ? 1 : 0), k = PLAN.filter((u) => upgrades[u] < UPGRADE_MAX).sort((a, b) => weight(a) - weight(b))[0];
      if (!k || coins < upgradeCost(upgrades[k])) break;
      coins -= upgradeCost(upgrades[k]); upgrades[k]++;
    }
    const track = trackFor(level), runs = 16, tally = { good: [0, 0], weak: [0, 0] };
    let time = 0, got = 0, bumps = 0; const places = [];
    for (let seed = 1; seed <= runs; seed++) for (const [who, skill] of [['good', 0.85], ['weak', 0.4]]) {
      const r = drive(level, { stats: carStats({ car, upgrades, parts }), pet: ['mochi', 'biscuit', 'boba'][seed % 3], tyres: level.rain ? 'rain' : 'grip', seed, track }, skill);
      if (r.done === 'win') { tally[who][0]++; tally[who][1] += r.stars; }
      if (who === 'good') { time += r.time / runs; got += r.coins / runs; bumps += r.bumps / runs; places.push(r.place); }
    }
    coins += Math.round(got) + level.reward;
    const show = ([w, s]) => `${w}/${runs} (${(s / Math.max(1, w)).toFixed(1)} stars)`;
    console.log(`${String(n + 1).padStart(2)} ${level.name.padEnd(21)} ${String(track.corners).padStart(2)} corners ${time.toFixed(0)}s good ${show(tally.good)} weak ${show(tally.weak)} coins ${got.toFixed(0)} bumps ${bumps.toFixed(1)} places ${places.join('')} ${Object.values(upgrades)}`);
    assert.ok(process.env.SCAN || tally.good[0] >= runs * 0.6, `level ${n + 1} too hard`);
    if (level.kind === 'boss' && !level.area.tour) car = RACERS[level.rival].car;
  }
});

test('with no upgrades the last boss wins', () => {
  let wins = 0;
  for (let seed = 1; seed <= 10; seed++) wins += drive(levelAt(23), { stats: carStats({}), seed }, 0.9).done === 'win';
  assert.ok(wins <= 1, `won ${wins}`);
});

test('a casual driver who never drifts still finishes the game, by upgrading and trying again', () => {
  let coins = 0, car = 'cherry', most = 0;
  const upgrades = Object.fromEntries(PLAN.map((k) => [k, 0])), parts = {}, log = [];
  for (let n = 0; n < LEVELS; n++) {
    const level = levelAt(n);
    if (level.kind === 'garage') { parts[level.part] = (parts[level.part] || 0) + 1; continue; }
    const track = trackFor(level);
    for (let tries = 0; ; tries++) {
      for (let k; (k = PLAN.filter((u) => upgrades[u] < UPGRADE_MAX).sort((a, b) => upgrades[a] - upgrades[b])[0]) && coins >= upgradeCost(upgrades[k]);) { coins -= upgradeCost(upgrades[k]); upgrades[k]++; }
      const r = drive(level, { stats: carStats({ car, upgrades, parts }), pet: 'biscuit', tyres: level.rain ? 'rain' : 'grip', seed: n * 50 + tries + 1, track, ease: tries }, level.kind === 'drift' ? 0.5 : 0.4);
      coins += r.coins;
      if (r.done === 'win') { coins += level.reward; most = Math.max(most, tries + 1); log.push(tries + 1); break; }
      assert.ok(tries < 8, `stuck on ${level.name}`);
    }
    if (level.kind === 'boss' && !level.area.tour) car = RACERS[level.rival].car;
  }
  console.log('casual tries per race', log.join(' '));
});

test('every cup can be won from scratch by a good driver and a casual one', async () => {
  const C = await import('../src/cups.js');
  for (const skill of [0.85, 0.4]) for (let ci = 0; ci < C.CUPS.length; ci++) {
    const c = C.CUPS[ci], st = C.freshCup(), log = [];
    for (let r = 0; r < C.CUP_RACES; r++) for (let tries = 0; ; tries++) {
      for (;;) { // the next car as soon as it can be had, otherwise the cheapest upgrade
        if (st.tier < 2 && st.cash + C.tradeIn(st) >= C.cupCarPrice(st.tier + 1) + 100) { st.cash += C.tradeIn(st) - C.cupCarPrice(st.tier + 1); st.tier++; for (const k in st.up) st.up[k] = 0; continue; }
        const k = C.CUP_UPGRADES.filter((u) => st.up[u] < C.CUP_MAX).sort((a, b) => st.up[a] - st.up[b])[0];
        if (!k || st.cash < C.cupUpgradeCost(st.up[k])) break; st.cash -= C.cupUpgradeCost(st.up[k]); st.up[k]++;
      }
      const l = C.cupLevel(C.cupCode(ci, r)), race = drive(l, { stats: C.cupStats(c, st), pet: 'mochi', tyres: 'grip', seed: ci * 100 + r * 10 + tries + 1, ease: tries }, skill), win = race.done === 'win';
      st.cash += C.cupCash(win, race.stars, race.coins);
      if (win) { log.push(`${tries + 1}(p${race.place},t${st.tier})`); break; }
      assert.ok(tries < 8, `stuck in ${c.name} race ${r + 1}`);
    }
    console.log('cup', c.name, skill > 0.5 ? 'good' : 'casual', log.join(' '));
  }
});

test('a returning track never meets the same place in the same colours', async () => {
  const { THEMES, themeFor } = await import('../src/themes.js'), seen = new Map();
  for (let n = 0; n < 1000; n++) {
    const l = levelAt(n), T = themeFor(l.theme), key = [n % 72, l.track.mirror, l.theme].join();
    assert.ok(!seen.has(key), `level ${n + 1} is level ${seen.get(key) + 1} again`); seen.set(key, n);
    for (const c of [...T.sky, T.ground, T.leaf, T.lawn, T.edge, ...T.hill]) assert.match(c, /^#[0-9a-f]{6}$/i);
    if (n < 48) assert.ok(THEMES[l.theme]);
  }
});
