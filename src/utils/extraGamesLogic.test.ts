import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildMemoryDeck,
  calculateGameStars,
  generateMathQuestion,
  getCarTrafficSpeed,
  getLaneCenterX,
  getRunnerSpeed,
} from './extraGamesLogic';

test('runner and car speeds scale up and boost properly', () => {
  const r0 = getRunnerSpeed(0, false);
  const r20 = getRunnerSpeed(20, false);
  const rBoost = getRunnerSpeed(20, true);
  assert.ok(r20 > r0);
  assert.ok(rBoost > r20);

  const c0 = getCarTrafficSpeed(0, false);
  const cBoost = getCarTrafficSpeed(15, true);
  assert.ok(cBoost > c0);
});

test('getLaneCenterX centers each of the 3 highway lanes', () => {
  const left = getLaneCenterX(0, 100, 300);
  const mid = getLaneCenterX(1, 100, 300);
  const right = getLaneCenterX(2, 100, 300);
  assert.equal(left, 150);
  assert.equal(mid, 250);
  assert.equal(right, 350);
});

test('generateMathQuestion produces valid 4-option questions across all age levels', () => {
  const levels = ['sprouts', 'stars', 'explorers', 'legends'] as const;
  for (const level of levels) {
    for (let i = 0; i < 4; i++) {
      const q = generateMathQuestion(level, i, () => 0.42);
      assert.equal(q.options.length, 4);
      assert.equal(new Set(q.options).size, 4);
      assert.ok(q.options.includes(q.answer));
      assert.ok(q.expression.length > 0);
    }
  }
});

test('buildMemoryDeck creates matched pairs scaled to age level', () => {
  const sproutsDeck = buildMemoryDeck('sprouts', 'animals', () => 0.3);
  const legendsDeck = buildMemoryDeck('legends', 'science', () => 0.7);
  assert.equal(sproutsDeck.length, 8);
  assert.equal(legendsDeck.length, 16);
  const pairCounts = new Map<string, number>();
  for (const card of legendsDeck) {
    pairCounts.set(card.pairId, (pairCounts.get(card.pairId) ?? 0) + 1);
  }
  for (const count of pairCounts.values()) {
    assert.equal(count, 2);
  }
});

test('calculateGameStars awards capped non-negative stars', () => {
  assert.equal(calculateGameStars(10, 40), 0);
  assert.equal(calculateGameStars(80, 40), 2);
  assert.equal(calculateGameStars(999, 40), 4);
});
