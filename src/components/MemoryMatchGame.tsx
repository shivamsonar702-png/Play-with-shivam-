import { useCallback, useEffect, useState } from 'react';
import { ArrowLeft, RotateCcw } from 'lucide-react';
import { AgeLevel } from '../types';
import { playAudio } from '../utils/audio';
import { buildMemoryDeck, MemoryCard, MemoryTheme } from '../utils/extraGamesLogic';
import { StarIcon } from './StoryIcons';

interface MemoryMatchGameProps {
  level: AgeLevel;
  wins: number;
  onBack: () => void;
  onWin: () => void;
}

const THEMES: { id: MemoryTheme; label: string }[] = [
  { id: 'animals', label: 'Animals' },
  { id: 'math', label: 'Math Pairs' },
  { id: 'science', label: 'Science' },
];

export function MemoryMatchGame({ level, wins, onBack, onWin }: MemoryMatchGameProps) {
  const [theme, setTheme] = useState<MemoryTheme>(
    level === 'legends' ? 'science' : level === 'explorers' ? 'math' : 'animals'
  );
  const [deck, setDeck] = useState<MemoryCard[]>(() => buildMemoryDeck(level, level === 'legends' ? 'science' : level === 'explorers' ? 'math' : 'animals'));
  const [flippedIds, setFlippedIds] = useState<string[]>([]);
  const [matchedPairs, setMatchedPairs] = useState<string[]>([]);
  const [moves, setMoves] = useState(0);
  const [locked, setLocked] = useState(false);
  const [won, setWon] = useState(false);

  const totalPairs = deck.length / 2;

  const resetDeck = useCallback(
    (nextTheme: MemoryTheme = theme) => {
      setTheme(nextTheme);
      setDeck(buildMemoryDeck(level, nextTheme));
      setFlippedIds([]);
      setMatchedPairs([]);
      setMoves(0);
      setLocked(false);
      setWon(false);
      playAudio.playTap();
    },
    [level, theme]
  );

  useEffect(() => {
    setDeck(buildMemoryDeck(level, theme));
    setFlippedIds([]);
    setMatchedPairs([]);
    setMoves(0);
    setLocked(false);
    setWon(false);
  }, [level, theme]);

  const handleFlip = (card: MemoryCard) => {
    if (locked || won) return;
    if (flippedIds.includes(card.uid) || matchedPairs.includes(card.pairId)) return;

    playAudio.playTap();
    const nextFlipped = [...flippedIds, card.uid];
    setFlippedIds(nextFlipped);

    if (nextFlipped.length === 2) {
      setMoves((m) => m + 1);
      setLocked(true);
      const [firstId, secondId] = nextFlipped;
      const c1 = deck.find((c) => c.uid === firstId);
      const c2 = deck.find((c) => c.uid === secondId);

      if (c1 && c2 && c1.pairId === c2.pairId) {
        const nextMatched = [...matchedPairs, c1.pairId];
        window.setTimeout(() => {
          setMatchedPairs(nextMatched);
          setFlippedIds([]);
          setLocked(false);
          playAudio.playSuccess();
          if (nextMatched.length === totalPairs) {
            setWon(true);
            playAudio.playFanfare();
            onWin();
          }
        }, 380);
      } else {
        window.setTimeout(() => {
          setFlippedIds([]);
          setLocked(false);
          playAudio.playGentleOops();
        }, 760);
      }
    }
  };

  const gridCols = deck.length <= 8 ? 'grid-cols-2 sm:grid-cols-4' : 'grid-cols-3 sm:grid-cols-4';

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-6 sm:py-8">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white border-2 border-[#E5DCCB] text-[#1E293B] font-bold text-sm btn-tactile cursor-pointer whitespace-nowrap"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Garden
        </button>

        <div className="flex flex-wrap items-center gap-1 p-1 rounded-xl bg-[#F3EDE0] border border-[#E5DCCB]" role="tablist" aria-label="Memory theme">
          {THEMES.map((t) => {
            const active = theme === t.id;
            return (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => resetDeck(t.id)}
                className={`px-3 py-1.5 rounded-lg text-xs sm:text-sm font-bold cursor-pointer ${
                  active ? 'bg-white text-[#1E293B] shadow-sm' : 'text-[#526072] hover:text-[#1E293B]'
                }`}
              >
                {t.label}
              </button>
            );
          })}
        </div>
      </div>

      <section className="bg-white rounded-3xl border-2 border-[#E5DCCB] p-5 sm:p-7 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#1E293B]">
              Memory Match
            </h1>
            <p className="text-xs sm:text-sm font-semibold text-[#526072]">
              Match every clue with its partner · Boards won: {wins}
            </p>
          </div>
          <div className="flex items-center gap-4 tabular-nums text-sm font-bold text-[#526072]">
            <span>
              Pairs: <span className="text-[#15803D]">{matchedPairs.length}/{totalPairs}</span>
            </span>
            <span>
              Moves: <span className="text-[#0284C7]">{moves}</span>
            </span>
            <button
              type="button"
              onClick={() => resetDeck(theme)}
              aria-label="Restart board"
              className="w-9 h-9 rounded-xl bg-[#FAF7F0] border-2 border-[#E5DCCB] flex items-center justify-center text-[#1E293B] cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className={`grid ${gridCols} gap-3`}>
          {deck.map((card) => {
            const isMatched = matchedPairs.includes(card.pairId);
            const isOpen = isMatched || flippedIds.includes(card.uid);
            return (
              <button
                key={card.uid}
                type="button"
                onClick={() => handleFlip(card)}
                aria-label={isOpen ? card.label : 'Hidden memory card'}
                className={`aspect-[4/3] rounded-2xl border-2 p-2 flex flex-col items-center justify-center text-center transition-all cursor-pointer select-none btn-tactile ${
                  isMatched
                    ? 'bg-[#ECFDF3] border-[#15803D] text-[#14532D]'
                    : isOpen
                      ? 'bg-white border-[#0284C7] text-[#1E293B] shadow-md'
                      : 'bg-[#FEF3C7] border-[#FDE68A] hover:border-[#D97706] text-[#B45309]'
                }`}
              >
                {isOpen ? (
                  <>
                    <span
                      className="w-2.5 h-2.5 rounded-full mb-1.5"
                      style={{ backgroundColor: card.accent }}
                    />
                    <span className="font-display text-sm sm:text-base font-bold leading-tight">
                      {card.label}
                    </span>
                  </>
                ) : (
                  <StarIcon className="w-7 h-7" filled={false} />
                )}
              </button>
            );
          })}
        </div>

        {won && (
          <div className="mt-6 p-4 rounded-2xl bg-[#ECFDF3] border-2 border-[#15803D] flex flex-wrap items-center justify-between gap-4 animate-pop-in">
            <div className="flex items-center gap-3">
              <StarIcon className="w-8 h-8 shrink-0" />
              <div>
                <div className="font-display text-xl font-bold text-[#14532D]">
                  Board Cleared in {moves} moves!
                </div>
                <div className="text-sm font-semibold text-[#166534]">
                  +2 stars earned for your Sticker Shelf!
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => resetDeck(theme)}
              className="px-5 py-2.5 rounded-xl bg-[#15803D] text-white font-display font-semibold btn-tactile btn-tactile-green cursor-pointer"
            >
              Play Again
            </button>
          </div>
        )}
      </section>
    </div>
  );
}
