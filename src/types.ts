export type AgeLevel = 'sprouts' | 'stars' | 'explorers' | 'legends';

export type ScreenRoute =
  | 'hub'
  | 'poems'
  | 'bike-runner'
  | 'jungle-runner'
  | 'car-racer'
  | 'meteor-arcade'
  | 'brick-breaker'
  | 'math-sprint'
  | 'memory-match'
  | 'trivia-quest'
  | 'star-catcher'
  | 'spell-blocks'
  | 'pattern-train'
  | 'stickers';

export type AppPhase = 'loading' | 'welcome' | 'playing';

export type ActivityFilter = 'all' | 'poems' | 'arcade' | 'learn';

export type BuddyId = 'fox' | 'owl' | 'lion' | 'frog' | 'rocket';

export interface BuddyOption {
  id: BuddyId;
  label: string;
  accent: string;
}

export interface AgeLevelOption {
  id: AgeLevel;
  label: string;
  ages: string;
  accentBg: string;
  accentBorder: string;
}

export interface PoemLine {
  text: string;
  subtext?: string;
}

export interface RhymeQuestion {
  prompt: string;
  options: string[];
  answer: string;
  clue: string;
}

export interface PoemEntry {
  id: string;
  title: string;
  category: 'Classic' | 'Hindi-English' | 'Nature' | 'Bedtime' | 'Inspiration';
  level: AgeLevel;
  lines: PoemLine[];
  moral: string;
  quiz: RhymeQuestion;
}

export interface SpellWord {
  id: string;
  word: string;
  clue: string;
  icon: 'cat' | 'sun' | 'bee' | 'hat' | 'cup' | 'map' | 'star' | 'frog' | 'book' | 'tree' | 'kite' | 'boat';
  level: AgeLevel;
}

export interface TriviaQuestion {
  id: string;
  topic: 'Science' | 'Space' | 'Math' | 'Coding' | 'Geography' | 'Riddle';
  level: AgeLevel;
  prompt: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export type ShapeKind = 'circle' | 'square' | 'triangle' | 'star';
export type ColorKind = 'berry' | 'sky' | 'amber' | 'emerald';

export interface PatternToken {
  shape: ShapeKind;
  color: ColorKind;
}

export interface PatternQuestion {
  id: string;
  kind: 'sequence' | 'math';
  prompt: string;
  sequence?: PatternToken[];
  mathA?: number;
  mathB?: number;
  mathItem?: 'apple' | 'star' | 'leaf';
  options: (PatternToken | number)[];
  correctIndex: number;
  explanation: string;
}

export interface StickerDef {
  id: string;
  title: string;
  requirement: string;
  accent: string;
}

export interface PlayerProgress {
  childName: string;
  buddy: BuddyId;
  level: AgeLevel;
  stars: number;
  poemsCompleted: string[];
  wordsSpelled: number;
  patternsSolved: number;
  starCatcherBest: number;
  bikeRunnerBest: number;
  jungleRunnerBest: number;
  carRacerBest: number;
  meteorArcadeBest: number;
  brickBreakerBest: number;
  mathSprintBest: number;
  memoryMatchesWon: number;
  triviaSolved: number;
  unlockedStickers: string[];
}

export type FallingItemKind = 'number' | 'cloud';

export interface FallingItem {
  id: number;
  kind: FallingItemKind;
  value: number;
  x: number;
  y: number;
  speed: number;
  radius: number;
  color: string;
  rotation: number;
  rotSpeed: number;
  matchesTarget: boolean;
}

export interface StarCatcherRound {
  prompt: string;
  hint: string;
  targetCheck: (n: number) => boolean;
  targetLabel: string;
  minVal: number;
  maxVal: number;
}
