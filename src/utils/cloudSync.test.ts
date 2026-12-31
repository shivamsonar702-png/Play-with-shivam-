import assert from 'node:assert/strict';
import test from 'node:test';
import { DEFAULT_PROGRESS } from './gameLogic';
import { buildMutableFields, getProgressFingerprint, mergeProgress } from './cloudMerge';

test('mergeProgress keeps higher scores and unions poems and stickers', () => {
  const local = {
    ...DEFAULT_PROGRESS,
    childName: 'Shivam',
    stars: 5,
    bikeRunnerBest: 140,
    carRacerBest: 80,
    poemsCompleted: ['twinkle-star'],
    unlockedStickers: ['welcome-explorer', 'first-poem'],
  };
  const cloud = {
    ...DEFAULT_PROGRESS,
    childName: 'Little Explorer',
    stars: 3,
    bikeRunnerBest: 90,
    carRacerBest: 210,
    poemsCompleted: ['buzzy-bee'],
    unlockedStickers: ['welcome-explorer', 'highway-driver'],
  };

  const merged = mergeProgress(local, cloud);
  assert.equal(merged.childName, 'Shivam');
  assert.equal(merged.stars, 5);
  assert.equal(merged.bikeRunnerBest, 140);
  assert.equal(merged.carRacerBest, 210);
  assert.ok(merged.poemsCompleted.includes('twinkle-star'));
  assert.ok(merged.poemsCompleted.includes('buzzy-bee'));
  assert.ok(merged.unlockedStickers.includes('bike-racer'));
  assert.ok(merged.unlockedStickers.includes('highway-driver'));
});

test('buildMutableFields enforces blueprint bounds and trims strings', () => {
  const noisy = {
    ...DEFAULT_PROGRESS,
    childName: 'A'.repeat(60),
    stars: -12,
    bikeRunnerBest: 99999999,
    poemsCompleted: Array.from({ length: 30 }, (_, i) => `poem-${i}`),
    unlockedStickers: Array.from({ length: 35 }, (_, i) => `sticker-${i}`),
  };

  const payload = buildMutableFields(noisy);
  assert.equal(payload.childName.length, 24);
  assert.equal(payload.stars, 0);
  assert.equal(payload.bikeRunnerBest, 1000000);
  assert.equal(payload.poemsCompleted.length, 20);
  assert.equal(payload.unlockedStickers.length, 24);
});

test('getProgressFingerprint stays stable for identical progress', () => {
  assert.equal(
    getProgressFingerprint(DEFAULT_PROGRESS),
    getProgressFingerprint({ ...DEFAULT_PROGRESS })
  );
});
