import {
  AgeLevel,
  ColorKind,
  FallingItem,
  PatternQuestion,
  PatternToken,
  PlayerProgress,
  ShapeKind,
  StarCatcherRound,
} from '../types';

export const STORAGE_KEY = 'play_with_shivam_progress_v1';

export const DEFAULT_PROGRESS: PlayerProgress = {
  childName: 'Little Explorer',
  buddy: 'fox',
  level: 'sprouts',
  stars: 0,
  poemsCompleted: [],
  wordsSpelled: 0,
  patternsSolved: 0,
  starCatcherBest: 0,
  bikeRunnerBest: 0,
  jungleRunnerBest: 0,
  carRacerBest: 0,
  meteorArcadeBest: 0,
  brickBreakerBest: 0,
  mathSprintBest: 0,
  memoryMatchesWon: 0,
  triviaSolved: 0,
  unlockedStickers: ['welcome-explorer'],
};

export function sanitizeProgress(raw: unknown): PlayerProgress {
  if (!raw || typeof raw !== 'object') {
    return { ...DEFAULT_PROGRESS, poemsCompleted: [], unlockedStickers: ['welcome-explorer'] };
  }
  const obj = raw as Record<string, unknown>;
  const validBuddies = new Set(['fox', 'owl', 'lion', 'frog', 'rocket']);
  const validLevels = new Set(['sprouts', 'stars', 'explorers', 'legends']);
  const childName =
    typeof obj.childName === 'string' && obj.childName.trim().length > 0
      ? obj.childName.trim().slice(0, 24)
      : DEFAULT_PROGRESS.childName;
  const buddy = validBuddies.has(String(obj.buddy))
    ? (obj.buddy as PlayerProgress['buddy'])
    : DEFAULT_PROGRESS.buddy;
  const level: AgeLevel = validLevels.has(String(obj.level))
    ? (obj.level as AgeLevel)
    : 'sprouts';
  const nonNegInt = (v: unknown) =>
    typeof v === 'number' && Number.isFinite(v) ? Math.max(0, Math.floor(v)) : 0;
  const poemsCompleted = Array.isArray(obj.poemsCompleted)
    ? Array.from(new Set(obj.poemsCompleted.filter((item): item is string => typeof item === 'string')))
    : [];
  const unlockedStickers = Array.isArray(obj.unlockedStickers)
    ? Array.from(
        new Set(['welcome-explorer', ...obj.unlockedStickers.filter((item): item is string => typeof item === 'string')])
      )
    : ['welcome-explorer'];

  return {
    childName,
    buddy,
    level,
    stars: nonNegInt(obj.stars),
    poemsCompleted,
    wordsSpelled: nonNegInt(obj.wordsSpelled),
    patternsSolved: nonNegInt(obj.patternsSolved),
    starCatcherBest: nonNegInt(obj.starCatcherBest),
    bikeRunnerBest: nonNegInt(obj.bikeRunnerBest),
    jungleRunnerBest: nonNegInt(obj.jungleRunnerBest),
    carRacerBest: nonNegInt(obj.carRacerBest),
    meteorArcadeBest: nonNegInt(obj.meteorArcadeBest),
    brickBreakerBest: nonNegInt(obj.brickBreakerBest),
    mathSprintBest: nonNegInt(obj.mathSprintBest),
    memoryMatchesWon: nonNegInt(obj.memoryMatchesWon),
    triviaSolved: nonNegInt(obj.triviaSolved),
    unlockedStickers,
  };
}

export function computeUnlockedStickers(progress: PlayerProgress): string[] {
  const unlocked = new Set<string>(['welcome-explorer', ...progress.unlockedStickers]);
  if (progress.poemsCompleted.length >= 1) unlocked.add('first-poem');
  if (progress.poemsCompleted.length >= 3) unlocked.add('poem-master');
  if (progress.bikeRunnerBest >= 120) unlocked.add('bike-racer');
  if (progress.jungleRunnerBest >= 120) unlocked.add('jungle-sprinter');
  if (progress.carRacerBest >= 150) unlocked.add('highway-driver');
  if (progress.meteorArcadeBest >= 120) unlocked.add('arcade-ace');
  if (progress.brickBreakerBest >= 150) unlocked.add('brick-breaker');
  if (progress.mathSprintBest >= 80) unlocked.add('math-wizard');
  if (progress.memoryMatchesWon >= 2) unlocked.add('memory-master');
  if (progress.triviaSolved >= 5) unlocked.add('trivia-genius');
  if (progress.starCatcherBest >= 30) unlocked.add('star-catcher-rookie');
  if (progress.starCatcherBest >= 70) unlocked.add('star-catcher-pro');
  if (progress.wordsSpelled >= 3) unlocked.add('word-builder');
  if (progress.patternsSolved >= 3) unlocked.add('pattern-driver');
  if (progress.stars >= 10) unlocked.add('shining-ten');
  return Array.from(unlocked);
}

export function loadProgress(): PlayerProgress {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_PROGRESS, poemsCompleted: [], unlockedStickers: ['welcome-explorer'] };
    return sanitizeProgress(JSON.parse(raw));
  } catch {
    return { ...DEFAULT_PROGRESS, poemsCompleted: [], unlockedStickers: ['welcome-explorer'] };
  }
}

export function saveProgress(progress: PlayerProgress): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
  } catch {
    // Ignore storage quota errors in restricted frames
  }
}

// Deterministic-friendly shuffle helper
export function shuffleArray<T>(items: T[], rng: () => number = Math.random): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export interface LetterTile {
  id: string;
  letter: string;
}

export function createScrambledTiles(word: string, rng: () => number = Math.random): LetterTile[] {
  const upper = word.toUpperCase();
  const baseTiles = upper.split('').map((letter, idx) => ({ id: `${letter}-${idx}`, letter }));
  if (baseTiles.length <= 1) return baseTiles;
  let shuffled = shuffleArray(baseTiles, rng);
  // Ensure scrambled order differs from target when possible
  const isSame = shuffled.every((t, i) => t.letter === upper[i]);
  if (isSame) {
    shuffled = [...shuffled.slice(1), shuffled[0]];
  }
  return shuffled;
}

export function isWordMatch(chosenLetters: string[], targetWord: string): boolean {
  return chosenLetters.join('').toUpperCase() === targetWord.toUpperCase();
}

export function getNextHintLetterIndex(chosenLetters: string[], targetWord: string): number {
  const target = targetWord.toUpperCase();
  if (chosenLetters.length >= target.length) return -1;
  return chosenLetters.length;
}

// Star Catcher pure logic
export const STAR_CATCHER_ROUNDS_SPROUTS: StarCatcherRound[] = [
  {
    prompt: 'Catch numbers smaller than 5',
    hint: '1, 2, 3, or 4',
    targetCheck: (n) => n >= 1 && n <= 4,
    targetLabel: '1–4',
    minVal: 1,
    maxVal: 8,
  },
  {
    prompt: 'Catch numbers bigger than 4',
    hint: '5, 6, 7, 8, or 9',
    targetCheck: (n) => n >= 5 && n <= 9,
    targetLabel: '5–9',
    minVal: 1,
    maxVal: 9,
  },
  {
    prompt: 'Catch even numbers',
    hint: '2, 4, 6, 8',
    targetCheck: (n) => n % 2 === 0,
    targetLabel: 'EVEN',
    minVal: 1,
    maxVal: 9,
  },
];

export const STAR_CATCHER_ROUNDS_STARS: StarCatcherRound[] = [
  {
    prompt: 'Catch even numbers',
    hint: '2, 4, 6, 8, 10',
    targetCheck: (n) => n % 2 === 0,
    targetLabel: 'EVEN',
    minVal: 1,
    maxVal: 10,
  },
  {
    prompt: 'Catch odd numbers',
    hint: '1, 3, 5, 7, 9',
    targetCheck: (n) => n % 2 === 1,
    targetLabel: 'ODD',
    minVal: 1,
    maxVal: 10,
  },
  {
    prompt: 'Catch multiples of 3',
    hint: '3, 6, 9, 12',
    targetCheck: (n) => n % 3 === 0,
    targetLabel: '×3',
    minVal: 1,
    maxVal: 12,
  },
];

export function getStarCatcherRound(level: AgeLevel, roundIndex: number): StarCatcherRound {
  const pool = level === 'stars' ? STAR_CATCHER_ROUNDS_STARS : STAR_CATCHER_ROUNDS_SPROUTS;
  return pool[Math.abs(roundIndex) % pool.length];
}

export function spawnFallingItem(
  id: number,
  width: number,
  round: StarCatcherRound,
  elapsedSeconds: number,
  rng: () => number = Math.random
): FallingItem {
  const margin = 46;
  const x = margin + rng() * Math.max(40, width - margin * 2);
  const speedScale = 1 + Math.min(elapsedSeconds / 45, 0.7);
  const isCloud = rng() < 0.2;

  if (isCloud) {
    return {
      id,
      kind: 'cloud',
      value: 0,
      x,
      y: -36,
      speed: (82 + rng() * 28) * speedScale,
      radius: 26,
      color: '#64748B',
      rotation: 0,
      rotSpeed: 0,
      matchesTarget: false,
    };
  }

  // Bias ~62% of numbered stars to match the current educational prompt so kids succeed happily
  const wantMatch = rng() < 0.62;
  const candidates: number[] = [];
  for (let n = round.minVal; n <= round.maxVal; n++) {
    if (round.targetCheck(n) === wantMatch) {
      candidates.push(n);
    }
  }
  const value =
    candidates.length > 0
      ? candidates[Math.floor(rng() * candidates.length)]
      : round.minVal + Math.floor(rng() * (round.maxVal - round.minVal + 1));

  const colors = ['#F59E0B', '#E11D48', '#0284C7', '#16A34A'];
  return {
    id,
    kind: 'number',
    value,
    x,
    y: -36,
    speed: (78 + rng() * 34) * speedScale,
    radius: 27,
    color: colors[value % colors.length],
    rotation: (rng() - 0.5) * 0.2,
    rotSpeed: (rng() - 0.5) * 0.7,
    matchesTarget: round.targetCheck(value),
  };
}

export function checkBasketCatch(
  item: { x: number; y: number; radius: number },
  basket: { x: number; y: number; width: number; height: number }
): boolean {
  const halfW = basket.width * 0.52;
  const topY = basket.y - basket.height * 0.45;
  const bottomY = basket.y + basket.height * 0.45;
  return (
    item.y + item.radius * 0.75 >= topY &&
    item.y - item.radius * 0.35 <= bottomY &&
    item.x + item.radius * 0.55 >= basket.x - halfW &&
    item.x - item.radius * 0.55 <= basket.x + halfW
  );
}

export function calculateStarCatcherScore(
  currentScore: number,
  streak: number,
  correct: boolean
): { score: number; streak: number; delta: number } {
  if (correct) {
    const nextStreak = streak + 1;
    const bonus = nextStreak >= 3 ? 5 : 0;
    const delta = 10 + bonus;
    return { score: currentScore + delta, streak: nextStreak, delta };
  }
  return { score: Math.max(0, currentScore), streak: 0, delta: 0 };
}

export function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

// Color & Pattern Train generator
const SHAPES: ShapeKind[] = ['circle', 'square', 'triangle', 'star'];
const COLORS: ColorKind[] = ['berry', 'sky', 'amber', 'emerald'];

function tokenEquals(a: PatternToken, b: PatternToken): boolean {
  return a.shape === b.shape && a.color === b.color;
}

export function generatePatternQuestion(
  index: number,
  level: AgeLevel,
  rng: () => number = Math.random
): PatternQuestion {
  const isMath = index % 2 === 1;

  if (isMath) {
    const maxN = level === 'stars' ? 6 : 4;
    const a = 1 + Math.floor(rng() * maxN);
    const b = 1 + Math.floor(rng() * maxN);
    const answer = a + b;
    const mathItems: ('apple' | 'star' | 'leaf')[] = ['apple', 'star', 'leaf'];
    const mathItem = mathItems[index % mathItems.length];
    const distractors = new Set<number>([answer]);
    const offsets = [-2, -1, 1, 2, 3];
    for (const off of shuffleArray(offsets, rng)) {
      const candidate = answer + off;
      if (candidate > 0 && distractors.size < 4) {
        distractors.add(candidate);
      }
    }
    const options = shuffleArray(Array.from(distractors), rng);
    return {
      id: `math-${index}-${a}-${b}`,
      kind: 'math',
      prompt: `How many ${mathItem}s are on the train altogether?`,
      mathA: a,
      mathB: b,
      mathItem,
      options,
      correctIndex: options.indexOf(answer),
      explanation: `${a} plus ${b} equals ${answer}!`,
    };
  }

  const shapePool = shuffleArray(SHAPES, rng);
  const colorPool = shuffleArray(COLORS, rng);
  const tokenA: PatternToken = { shape: shapePool[0], color: colorPool[0] };
  const tokenB: PatternToken = { shape: shapePool[1], color: colorPool[1] };
  const tokenC: PatternToken = { shape: shapePool[2], color: colorPool[2] };

  let sequence: PatternToken[];
  let answer: PatternToken;
  let explanation: string;

  if (level === 'stars' && index % 4 === 2) {
    // A - B - C - A - B - ?
    sequence = [tokenA, tokenB, tokenC, tokenA, tokenB];
    answer = tokenC;
    explanation = `The train repeats every 3 cars, so ${tokenC.color} ${tokenC.shape} comes next!`;
  } else if (index % 4 === 0) {
    // A - B - A - B - ?
    sequence = [tokenA, tokenB, tokenA, tokenB];
    answer = tokenA;
    explanation = `It alternates back and forth, so ${tokenA.color} ${tokenA.shape} is next!`;
  } else {
    // A - A - B - A - A - ?
    sequence = [tokenA, tokenA, tokenB, tokenA, tokenA];
    answer = tokenB;
    explanation = `Two of the first car, then one of the second!`;
  }

  const optionCandidates: PatternToken[] = [
    tokenA,
    tokenB,
    tokenC,
    { shape: shapePool[3], color: colorPool[3] },
  ];
  const uniqueOptions: PatternToken[] = [];
  for (const tok of optionCandidates) {
    if (!uniqueOptions.some((u) => tokenEquals(u, tok))) {
      uniqueOptions.push(tok);
    }
  }
  const options = shuffleArray(uniqueOptions, rng);
  const correctIndex = options.findIndex((opt) => tokenEquals(opt, answer));

  return {
    id: `seq-${index}-${tokenA.shape}-${tokenB.shape}`,
    kind: 'sequence',
    prompt: 'Which car comes next on the train?',
    sequence,
    options,
    correctIndex,
    explanation,
  };
}
