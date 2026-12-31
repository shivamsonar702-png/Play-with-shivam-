import { AgeLevel } from '../types';
import { shuffleArray } from './gameLogic';

export function getRunnerSpeed(elapsedSeconds: number, dashing: boolean): number {
  const base = Math.min(310 + elapsedSeconds * 9.5, 620);
  return dashing ? base * 1.48 : base;
}

export function getCarTrafficSpeed(elapsedSeconds: number, nitro: boolean): number {
  const base = Math.min(240 + elapsedSeconds * 8.5, 520);
  return nitro ? base * 1.55 : base;
}

export function getLaneCenterX(lane: number, roadLeft: number, roadWidth: number): number {
  const laneWidth = roadWidth / 3;
  return roadLeft + laneWidth * (lane + 0.5);
}

export interface MathQuestion {
  id: string;
  expression: string;
  answer: number;
  options: number[];
  hint: string;
  topic: string;
}

export function generateMathQuestion(
  level: AgeLevel,
  index: number,
  rng: () => number = Math.random
): MathQuestion {
  let expression = '';
  let answer = 0;
  let hint = '';
  let topic = 'Addition';

  if (level === 'sprouts') {
    const a = 1 + Math.floor(rng() * 5);
    const b = 1 + Math.floor(rng() * 5);
    if (index % 3 === 2 && a >= b) {
      expression = `${a} − ${b}`;
      answer = a - b;
      topic = 'Subtraction';
      hint = `Start at ${a} and count back ${b}.`;
    } else {
      expression = `${a} + ${b}`;
      answer = a + b;
      topic = 'Addition';
      hint = `Count ${b} more after ${a}.`;
    }
  } else if (level === 'stars') {
    const pick = index % 3;
    if (pick === 0) {
      const a = 4 + Math.floor(rng() * 14);
      const b = 3 + Math.floor(rng() * 12);
      expression = `${a} + ${b}`;
      answer = a + b;
      topic = 'Addition';
      hint = `Add the tens first, then the ones.`;
    } else if (pick === 1) {
      const b = 2 + Math.floor(rng() * 9);
      const a = b + 2 + Math.floor(rng() * 12);
      expression = `${a} − ${b}`;
      answer = a - b;
      topic = 'Subtraction';
      hint = `Think: ${b} plus what equals ${a}?`;
    } else {
      const a = 2 + Math.floor(rng() * 5);
      const b = 2 + Math.floor(rng() * 5);
      expression = `${a} × ${b}`;
      answer = a * b;
      topic = 'Times Tables';
      hint = `Add ${a} together ${b} times.`;
    }
  } else if (level === 'explorers') {
    const pick = index % 4;
    if (pick === 0) {
      const a = 4 + Math.floor(rng() * 9);
      const b = 3 + Math.floor(rng() * 9);
      expression = `${a} × ${b}`;
      answer = a * b;
      topic = 'Multiplication';
      hint = `Break ${b} into smaller friendly parts.`;
    } else if (pick === 1) {
      const divisor = 3 + Math.floor(rng() * 8);
      const quotient = 3 + Math.floor(rng() * 9);
      const dividend = divisor * quotient;
      expression = `${dividend} ÷ ${divisor}`;
      answer = quotient;
      topic = 'Division';
      hint = `${divisor} times what equals ${dividend}?`;
    } else if (pick === 2) {
      const a = 25 + Math.floor(rng() * 60);
      const b = 15 + Math.floor(rng() * 45);
      expression = `${a} + ${b}`;
      answer = a + b;
      topic = 'Mental Math';
      hint = `Add tens then ones cleanly.`;
    } else {
      const n = 4 + Math.floor(rng() * 8);
      expression = `${n}²`;
      answer = n * n;
      topic = 'Squares';
      hint = `${n} × ${n}`;
    }
  } else {
    // Teen Legends (13–16)
    const pick = index % 4;
    if (pick === 0) {
      const x = 3 + Math.floor(rng() * 11);
      const m = 2 + Math.floor(rng() * 5);
      const c = 2 + Math.floor(rng() * 12);
      const rhs = m * x + c;
      expression = `${m}x + ${c} = ${rhs}`;
      answer = x;
      topic = 'Algebra (Find x)';
      hint = `Subtract ${c}, then divide by ${m}.`;
    } else if (pick === 1) {
      const pcts = [10, 20, 25, 50];
      const pct = pcts[Math.floor(rng() * pcts.length)];
      const base = (2 + Math.floor(rng() * 10)) * 20;
      expression = `${pct}% of ${base}`;
      answer = (pct * base) / 100;
      topic = 'Percentages';
      hint = `Find 10% first (${base / 10}), then scale.`;
    } else if (pick === 2) {
      const a = 3 + Math.floor(rng() * 9);
      const b = 2 + Math.floor(rng() * 7);
      const c = 4 + Math.floor(rng() * 10);
      expression = `${a} × ${b} + ${c}`;
      answer = a * b + c;
      topic = 'Order of Ops';
      hint = `Multiply ${a} × ${b} before adding ${c}.`;
    } else {
      const n = 6 + Math.floor(rng() * 10);
      expression = `√${n * n}`;
      answer = n;
      topic = 'Square Roots';
      hint = `Which positive number times itself equals ${n * n}?`;
    }
  }

  const opts = new Set<number>([answer]);
  const deltas = [-4, -3, -2, -1, 1, 2, 3, 4, 5, 10];
  for (const d of shuffleArray(deltas, rng)) {
    const candidate = answer + d;
    if (candidate >= 0 && opts.size < 4) {
      opts.add(candidate);
    }
  }
  let extra = answer + 6;
  while (opts.size < 4) {
    opts.add(extra++);
  }

  return {
    id: `ms-${level}-${index}-${answer}`,
    expression,
    answer,
    options: shuffleArray(Array.from(opts), rng),
    hint,
    topic,
  };
}

export type MemoryTheme = 'animals' | 'math' | 'science';

export interface MemoryCard {
  uid: string;
  pairId: string;
  label: string;
  sublabel?: string;
  accent: string;
  kind: 'left' | 'right';
}

const ANIMAL_PAIRS = [
  { id: 'fox', left: 'Fox', right: 'Clever Tail', accent: '#D97706' },
  { id: 'owl', left: 'Owl', right: 'Night Flyer', accent: '#0284C7' },
  { id: 'lion', left: 'Lion', right: 'Loud Roar', accent: '#B45309' },
  { id: 'frog', left: 'Frog', right: 'Pond Hopper', accent: '#15803D' },
  { id: 'whale', left: 'Whale', right: 'Ocean Giant', accent: '#0369A1' },
  { id: 'bee', left: 'Bee', right: 'Sweet Honey', accent: '#CA8A04' },
  { id: 'eagle', left: 'Eagle', right: 'High Soarer', accent: '#7C2D12' },
  { id: 'turtle', left: 'Turtle', right: 'Strong Shell', accent: '#166534' },
];

const MATH_PAIRS = [
  { id: 'm1', left: '3 × 4', right: '12', accent: '#0284C7' },
  { id: 'm2', left: '6 + 7', right: '13', accent: '#15803D' },
  { id: 'm3', left: '15 − 6', right: '9', accent: '#E11D48' },
  { id: 'm4', left: '5 × 5', right: '25', accent: '#D97706' },
  { id: 'm5', left: '18 ÷ 3', right: '6', accent: '#0369A1' },
  { id: 'm6', left: '8 × 4', right: '32', accent: '#166534' },
  { id: 'm7', left: '7²', right: '49', accent: '#BE123C' },
  { id: 'm8', left: '50% of 40', right: '20', accent: '#B45309' },
];

const SCIENCE_PAIRS = [
  { id: 's1', left: 'H₂O', right: 'Water', accent: '#0284C7' },
  { id: 's2', left: 'O₂', right: 'Oxygen', accent: '#15803D' },
  { id: 's3', left: 'CO₂', right: 'Carbon Dioxide', accent: '#475569' },
  { id: 's4', left: 'Sun', right: 'Closest Star', accent: '#D97706' },
  { id: 's5', left: 'Mars', right: 'Red Planet', accent: '#E11D48' },
  { id: 's6', left: 'Gravity', right: 'Pulls Down', accent: '#0369A1' },
  { id: 's7', left: 'Au', right: 'Gold', accent: '#B45309' },
  { id: 's8', left: 'CPU', right: 'Computer Brain', accent: '#166534' },
];

export function buildMemoryDeck(
  level: AgeLevel,
  theme: MemoryTheme,
  rng: () => number = Math.random
): MemoryCard[] {
  const source =
    theme === 'math' ? MATH_PAIRS : theme === 'science' ? SCIENCE_PAIRS : ANIMAL_PAIRS;
  const pairCount = level === 'sprouts' ? 4 : level === 'stars' ? 6 : 8;
  const selected = source.slice(0, pairCount);
  const cards: MemoryCard[] = [];
  for (const pair of selected) {
    cards.push({
      uid: `${pair.id}-a`,
      pairId: pair.id,
      label: pair.left,
      accent: pair.accent,
      kind: 'left',
    });
    cards.push({
      uid: `${pair.id}-b`,
      pairId: pair.id,
      label: pair.right,
      accent: pair.accent,
      kind: 'right',
    });
  }
  return shuffleArray(cards, rng);
}

export function calculateGameStars(score: number, step = 40): number {
  if (score < step) return 0;
  return Math.min(4, Math.floor(score / step));
}
