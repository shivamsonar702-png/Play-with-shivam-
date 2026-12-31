import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateStarCatcherScore,
  checkBasketCatch,
  clamp,
  computeUnlockedStickers,
  createScrambledTiles,
  DEFAULT_PROGRESS,
  generatePatternQuestion,
  getStarCatcherRound,
  isWordMatch,
  sanitizeProgress,
  spawnFallingItem,
} from './gameLogic';

test('sanitizeProgress protects against invalid localStorage data', () => {
  const clean = sanitizeProgress({
    childName: '  Aarav  ',
    buddy: 'lion',
    level: 'stars',
    stars: -5,
    poemsCompleted: ['twinkle-star', 'twinkle-star', 42],
    wordsSpelled: 'oops',
    starCatcherBest: 45.8,
  });
  assert.equal(clean.childName, 'Aarav');
  assert.equal(clean.buddy, 'lion');
  assert.equal(clean.level, 'stars');
  assert.equal(clean.stars, 0);
  assert.deepEqual(clean.poemsCompleted, ['twinkle-star']);
  assert.equal(clean.wordsSpelled, 0);
  assert.equal(clean.starCatcherBest, 45);
  assert.ok(clean.unlockedStickers.includes('welcome-explorer'));
});

test('computeUnlockedStickers awards badges at thresholds', () => {
  const unlocked = computeUnlockedStickers({
    ...DEFAULT_PROGRESS,
    stars: 12,
    poemsCompleted: ['p1', 'p2', 'p3'],
    wordsSpelled: 3,
    patternsSolved: 3,
    starCatcherBest: 80,
  });
  assert.ok(unlocked.includes('first-poem'));
  assert.ok(unlocked.includes('poem-master'));
  assert.ok(unlocked.includes('word-builder'));
  assert.ok(unlocked.includes('pattern-driver'));
  assert.ok(unlocked.includes('star-catcher-rookie'));
  assert.ok(unlocked.includes('star-catcher-pro'));
  assert.ok(unlocked.includes('shining-ten'));
});

test('createScrambledTiles keeps same letters and alters order', () => {
  const tiles = createScrambledTiles('CAT', () => 0.99);
  assert.equal(tiles.length, 3);
  assert.deepEqual(
    tiles.map((t) => t.letter).sort(),
    ['A', 'C', 'T']
  );
  assert.notEqual(tiles.map((t) => t.letter).join(''), 'CAT');
  assert.equal(isWordMatch(['c', 'a', 't'], 'CAT'), true);
  assert.equal(isWordMatch(['c', 'a', 'r'], 'CAT'), false);
});

test('Star Catcher scoring, collision, and clamping work properly', () => {
  const first = calculateStarCatcherScore(0, 0, true);
  assert.equal(first.score, 10);
  assert.equal(first.streak, 1);

  const bonus = calculateStarCatcherScore(20, 2, true);
  assert.equal(bonus.score, 35);
  assert.equal(bonus.streak, 3);

  const miss = calculateStarCatcherScore(35, 3, false);
  assert.equal(miss.score, 35);
  assert.equal(miss.streak, 0);

  assert.equal(checkBasketCatch({ x: 100, y: 400, radius: 24 }, { x: 100, y: 405, width: 100, height: 48 }), true);
  assert.equal(checkBasketCatch({ x: 300, y: 400, radius: 24 }, { x: 100, y: 405, width: 100, height: 48 }), false);

  assert.equal(clamp(120, 0, 100), 100);
  assert.equal(clamp(-10, 0, 100), 0);
});

test('spawnFallingItem creates valid bounded items matching target rules', () => {
  const round = getStarCatcherRound('sprouts', 0);
  const item = spawnFallingItem(1, 600, round, 5, () => 0.5);
  assert.equal(item.kind, 'number');
  assert.ok(item.x >= 46 && item.x <= 554);
  assert.equal(item.matchesTarget, round.targetCheck(item.value));
});

test('generatePatternQuestion creates valid sequence and math puzzles', () => {
  const seqQ = generatePatternQuestion(0, 'sprouts', () => 0.2);
  assert.equal(seqQ.kind, 'sequence');
  assert.ok(seqQ.sequence && seqQ.sequence.length >= 4);
  assert.ok(seqQ.correctIndex >= 0 && seqQ.correctIndex < seqQ.options.length);

  const mathQ = generatePatternQuestion(1, 'stars', () => 0.4);
  assert.equal(mathQ.kind, 'math');
  assert.equal(mathQ.options[mathQ.correctIndex], (mathQ.mathA ?? 0) + (mathQ.mathB ?? 0));
});
