import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildBrickGrid,
  calculateArcadeStars,
  calculateBikeStars,
  circleIntersectsRect,
  computePaddleBounceVelocity,
  getBikeSpeed,
  rectsOverlap,
} from './arcadeLogic';

test('rectsOverlap and circleIntersectsRect detect collisions accurately', () => {
  assert.equal(rectsOverlap({ x: 0, y: 0, w: 50, h: 50 }, { x: 25, y: 25, w: 50, h: 50 }), true);
  assert.equal(rectsOverlap({ x: 0, y: 0, w: 50, h: 50 }, { x: 60, y: 0, w: 50, h: 50 }), false);

  assert.equal(circleIntersectsRect(55, 25, 10, { x: 0, y: 0, w: 50, h: 50 }), true);
  assert.equal(circleIntersectsRect(80, 25, 10, { x: 0, y: 0, w: 50, h: 50 }), false);
});

test('bike speed scales up smoothly and boosts faster', () => {
  const start = getBikeSpeed(0, false);
  const later = getBikeSpeed(300, false);
  const turbo = getBikeSpeed(300, true);
  assert.ok(later > start);
  assert.ok(turbo > later);
  assert.equal(calculateBikeStars(40), 0);
  assert.equal(calculateBikeStars(80), 1);
  assert.equal(calculateBikeStars(180), 2);
  assert.equal(calculateBikeStars(320), 3);
  assert.equal(calculateArcadeStars(360), 3);
});

test('paddle deflection bounces upward and angles left/right based on impact offset', () => {
  const left = computePaddleBounceVelocity(50, 100, 100, 400);
  const right = computePaddleBounceVelocity(150, 100, 100, 400);
  const center = computePaddleBounceVelocity(100, 100, 100, 400);
  assert.ok(left.vx < 0 && left.vy < 0);
  assert.ok(right.vx > 0 && right.vy < 0);
  assert.equal(Math.round(center.vx), 0);
  assert.ok(center.vy < 0);
});

test('buildBrickGrid constructs valid bounded bricks with sturdy top row on stage 2+', () => {
  const stage1 = buildBrickGrid(720, 1);
  assert.equal(stage1.length, 36);
  assert.ok(stage1.every((b) => b.hp === 1));

  const stage2 = buildBrickGrid(720, 2);
  assert.ok(stage2.some((b) => b.hp === 2));
  assert.ok(stage2.every((b) => b.x >= 0 && b.x + b.w <= 720));
});
