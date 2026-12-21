import test from 'node:test';
import assert from 'node:assert/strict';
import { Run, carStats, autopilot } from '../src/sim.js';
import { levelAt, LEVELS, upgradeCost, UPGRADE_MAX, CARS, PARTS } from '../src/data.js';

function drive(level, opts, skill) {
  const run = new Run(level, opts);
  let n = 0;
  while (!run.done) {
    if (n++ % 6 === 0) autopilot(run, skill);
    run.step(1 / 60);
    assert.ok(n < 60 * 240, 'level never ends');
  }
  return run;
}

const PLAN = ['engine', 'tyres', 'nitro', 'tank', 'bumper'];

test('an ordinary driver can beat every level with the upgrades they can afford', () => {
  let coins = 0, car = 'cherry';
  const upgrades = { engine: 0, tyres: 0, nitro: 0, tank: 0, bumper: 0 }, parts = {};
  for (let n = 0; n < LEVELS; n++) {
    const level = levelAt(n);
    if (level.kind === 'garage') { parts[PARTS[level.district].id] = 2; continue; }
    for (;;) {
      const weight = (u) => upgrades[u] - (u === 'engine' ? 1.5 : 0);
      const k = PLAN.filter((u) => upgrades[u] < UPGRADE_MAX).sort((a, b) => weight(a) - weight(b))[0];
      if (!k || coins < upgradeCost(upgrades[k])) break;
      coins -= upgradeCost(upgrades[k]); upgrades[k]++;
    }
    let wins = 0, stars = 0, time = 0, got = 0;
    const why = {};
    for (let seed = 1; seed <= 30; seed++) {
      const r = drive(level, { stats: carStats({ car, upgrades, parts }), pet: ['mochi', 'biscuit', 'boba'][seed % 3], route: level.kind === 'drive' ? ['scenic', 'shortcut'][seed % 2] : null, seed }, 0.55);
      why[r.done] = (why[r.done] || 0) + 1; time += r.time / 30; got += r.coins / 30;
      if (r.done === 'win') { wins++; stars += r.stars; }
    }
    coins += Math.round(got) + level.reward;
    console.log(`${String(n + 1).padStart(2)} ${level.name.padEnd(20)} win ${wins}/30 stars ${(stars / Math.max(1, wins)).toFixed(1)} ${time.toFixed(0)}s coins ${got.toFixed(0)} ${JSON.stringify(why)} ${Object.values(upgrades)}`);
    assert.ok(wins >= 9, `level ${n + 1} too hard`);
    if (level.kind === 'race') car = Object.keys(CARS)[level.district + 1];
  }
});

test('with no upgrades the last race is lost', () => {
  let wins = 0;
  for (let seed = 1; seed <= 20; seed++) wins += drive(levelAt(23), { stats: carStats({}), seed }, 0.8).done === 'win';
  assert.ok(wins <= 3, `won ${wins}`);
});
