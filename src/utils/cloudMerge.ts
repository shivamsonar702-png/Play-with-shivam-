import { AgeLevel, BuddyId, PlayerProgress } from '../types';
import { computeUnlockedStickers, sanitizeProgress } from './gameLogic';

const VALID_BUDDIES = new Set<BuddyId>(['fox', 'owl', 'lion', 'frog', 'rocket']);
const VALID_LEVELS = new Set<AgeLevel>(['sprouts', 'stars', 'explorers', 'legends']);

const MAX_COUNTER = 100000;
const MAX_HIGH_SCORE = 1000000;
const MAX_POEMS = 20;
const MAX_STICKERS = 24;

function clampInt(val: number, maxVal: number): number {
  if (!Number.isFinite(val)) return 0;
  return Math.max(0, Math.min(maxVal, Math.floor(val)));
}

function cleanStringList(items: string[], maxLen: number): string[] {
  const unique = new Set<string>();
  for (const item of items) {
    if (typeof item === 'string') {
      const trimmed = item.trim();
      if (trimmed.length >= 1 && trimmed.length <= 64) {
        unique.add(trimmed);
      }
    }
    if (unique.size >= maxLen) break;
  }
  return Array.from(unique);
}

/**
 * Pure merge helper keeping the best scores/stars and union of earned items
 * so signing in on a new device never overwrites progress downward.
 */
export function mergeProgress(local: PlayerProgress, cloud: PlayerProgress): PlayerProgress {
  const poemsCompleted = cleanStringList(
    [...cloud.poemsCompleted, ...local.poemsCompleted],
    MAX_POEMS
  );
  const baseName =
    cloud.childName && cloud.childName !== 'Little Explorer'
      ? cloud.childName
      : local.childName || 'Little Explorer';

  const merged: PlayerProgress = {
    childName: baseName.trim().slice(0, 24) || 'Little Explorer',
    buddy: VALID_BUDDIES.has(cloud.buddy) ? cloud.buddy : local.buddy,
    level: VALID_LEVELS.has(cloud.level) ? cloud.level : local.level,
    stars: clampInt(Math.max(local.stars, cloud.stars), MAX_COUNTER),
    poemsCompleted,
    wordsSpelled: clampInt(Math.max(local.wordsSpelled, cloud.wordsSpelled), MAX_COUNTER),
    patternsSolved: clampInt(Math.max(local.patternsSolved, cloud.patternsSolved), MAX_COUNTER),
    starCatcherBest: clampInt(Math.max(local.starCatcherBest, cloud.starCatcherBest), MAX_HIGH_SCORE),
    bikeRunnerBest: clampInt(Math.max(local.bikeRunnerBest, cloud.bikeRunnerBest), MAX_HIGH_SCORE),
    jungleRunnerBest: clampInt(Math.max(local.jungleRunnerBest, cloud.jungleRunnerBest), MAX_HIGH_SCORE),
    carRacerBest: clampInt(Math.max(local.carRacerBest, cloud.carRacerBest), MAX_HIGH_SCORE),
    meteorArcadeBest: clampInt(Math.max(local.meteorArcadeBest, cloud.meteorArcadeBest), MAX_HIGH_SCORE),
    brickBreakerBest: clampInt(Math.max(local.brickBreakerBest, cloud.brickBreakerBest), MAX_HIGH_SCORE),
    mathSprintBest: clampInt(Math.max(local.mathSprintBest, cloud.mathSprintBest), MAX_HIGH_SCORE),
    memoryMatchesWon: clampInt(Math.max(local.memoryMatchesWon, cloud.memoryMatchesWon), MAX_COUNTER),
    triviaSolved: clampInt(Math.max(local.triviaSolved, cloud.triviaSolved), MAX_COUNTER),
    unlockedStickers: cleanStringList(
      ['welcome-explorer', ...cloud.unlockedStickers, ...local.unlockedStickers],
      MAX_STICKERS
    ),
  };

  return {
    ...merged,
    unlockedStickers: cleanStringList(computeUnlockedStickers(merged), MAX_STICKERS),
  };
}

/**
 * Strictly shaped payload conforming to firebase-blueprint.json PlayerProfile.
 */
export function buildMutableFields(progress: PlayerProgress) {
  const safe = sanitizeProgress(progress);
  const childName = safe.childName.trim().slice(0, 24) || 'Little Explorer';
  return {
    childName,
    buddy: VALID_BUDDIES.has(safe.buddy) ? safe.buddy : ('fox' as BuddyId),
    level: VALID_LEVELS.has(safe.level) ? safe.level : ('sprouts' as AgeLevel),
    stars: clampInt(safe.stars, MAX_COUNTER),
    poemsCompleted: cleanStringList(safe.poemsCompleted, MAX_POEMS),
    wordsSpelled: clampInt(safe.wordsSpelled, MAX_COUNTER),
    patternsSolved: clampInt(safe.patternsSolved, MAX_COUNTER),
    starCatcherBest: clampInt(safe.starCatcherBest, MAX_HIGH_SCORE),
    bikeRunnerBest: clampInt(safe.bikeRunnerBest, MAX_HIGH_SCORE),
    jungleRunnerBest: clampInt(safe.jungleRunnerBest, MAX_HIGH_SCORE),
    carRacerBest: clampInt(safe.carRacerBest, MAX_HIGH_SCORE),
    meteorArcadeBest: clampInt(safe.meteorArcadeBest, MAX_HIGH_SCORE),
    brickBreakerBest: clampInt(safe.brickBreakerBest, MAX_HIGH_SCORE),
    mathSprintBest: clampInt(safe.mathSprintBest, MAX_HIGH_SCORE),
    memoryMatchesWon: clampInt(safe.memoryMatchesWon, MAX_COUNTER),
    triviaSolved: clampInt(safe.triviaSolved, MAX_COUNTER),
    unlockedStickers: cleanStringList(safe.unlockedStickers, MAX_STICKERS),
  };
}

export function getProgressFingerprint(progress: PlayerProgress): string {
  return JSON.stringify(buildMutableFields(progress));
}
