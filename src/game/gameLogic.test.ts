import test from 'node:test';
import assert from 'node:assert/strict';
import { BMC_STATIONS, ROUTES } from './bmcData';
import { groundHeightAt, sampleWalkableSurface, findNearestSafePlateau } from './terrain';
import {
  createInitialPlayerState,
  applyJumpPhysics,
  applyDamage,
  evaluateBmcAnswer,
  evaluateHazards,
  checkHazardCollision,
  isVictoryAchieved,
  calculateAccuracyPercent,
} from './gameLogic';

test('all 9 Business Model Canvas blocks exist across 3 island routes', () => {
  assert.equal(BMC_STATIONS.length, 9);
  const codes = new Set(BMC_STATIONS.map((s) => s.code));
  assert.equal(codes.size, 9);
  const routes = new Set(BMC_STATIONS.map((s) => s.route));
  assert.deepEqual(routes, new Set(Object.keys(ROUTES)));
  for (const station of BMC_STATIONS) {
    assert.equal(station.options.length, 4);
    assert.ok(station.correctIndex >= 0 && station.correctIndex < 4);
    assert.ok(station.title.length > 0 && station.question.length > 0);
  }
});

test('spawn plaza and all 9 BMC monument plateaus are above water and flat', () => {
  const spawnH = groundHeightAt(0, 22);
  assert.ok(spawnH > 1.5, `Expected spawn ground above 1.5m, got ${spawnH}`);

  for (const station of BMC_STATIONS) {
    const h = groundHeightAt(station.x, station.z);
    assert.ok(h > 1.5, `Station ${station.id} at (${station.x}, ${station.z}) has height ${h}`);
    const sample = sampleWalkableSurface(station.x, station.z, h + 1, 0);
    assert.equal(sample.inWater, false);
  }
});

test('jump buffering and coyote time allow responsive ledge jumps', () => {
  const player = createInitialPlayerState();
  player.grounded = false;
  player.coyoteTimer = 0.08; // just walked off ledge
  const jumped = applyJumpPhysics(player, true, true, 0.016);
  assert.equal(jumped, true);
  assert.ok(player.vy > 9);
  assert.equal(player.coyoteTimer, 0);
});

test('hazard collision detects active rolling barrel and respects jump clearance', () => {
  const hazards = evaluateHazards(0);
  const barrel = hazards.find((h) => h.id === 'west-barrel-1');
  assert.ok(barrel);

  // Standing directly in barrel path triggers hit
  const hit = checkHazardCollision({ x: barrel.x, y: barrel.y, z: barrel.z, invulnTimer: 0 }, hazards);
  assert.ok(hit);

  // Jumping 1.5m above barrel clears it safely
  const cleared = checkHazardCollision(
    { x: barrel.x, y: barrel.y + 1.5, z: barrel.z, invulnTimer: 0 },
    hazards
  );
  assert.equal(cleared, null);
});

test('damage decrements hearts cleanly and triggers defeat at 0 hearts', () => {
  const player = createInitialPlayerState();
  assert.equal(player.hearts, 5);

  for (let i = 0; i < 4; i++) {
    player.invulnTimer = 0;
    const res = applyDamage(player, 1, 0);
    assert.equal(res.defeated, false);
  }
  assert.equal(player.hearts, 1);

  player.invulnTimer = 0;
  const finalRes = applyDamage(player, 1, 0);
  assert.equal(finalRes.defeated, true);
  assert.equal(player.hearts, 0);
});

test('BMC answer evaluation awards points on correct answers and detects victory at 9/9', () => {
  const cs = BMC_STATIONS[0];
  const wrong = evaluateBmcAnswer(cs, (cs.correctIndex + 1) % 4, false);
  assert.equal(wrong.correct, false);
  assert.equal(wrong.pointsAwarded, 0);

  const right = evaluateBmcAnswer(cs, cs.correctIndex, false);
  assert.equal(right.correct, true);
  assert.equal(right.pointsAwarded, 150);

  const unlocked = new Set(BMC_STATIONS.slice(0, 8).map((s) => s.id));
  assert.equal(isVictoryAchieved(unlocked), false);
  unlocked.add(BMC_STATIONS[8].id);
  assert.equal(isVictoryAchieved(unlocked), true);
  assert.equal(calculateAccuracyPercent(10, 1), 90);
});

test('nearest safe plateau finds spawn when near harbor', () => {
  const safe = findNearestSafePlateau(1, 20);
  assert.equal(safe.x, 0);
  assert.equal(safe.z, 22);
});
