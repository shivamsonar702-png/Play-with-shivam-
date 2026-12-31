import { useMemo, useState } from 'react';
import { ArrowLeft, HelpCircle, RotateCcw, Volume2 } from 'lucide-react';
import { SPELL_WORDS } from '../data/content';
import { AgeLevel } from '../types';
import { playAudio } from '../utils/audio';
import { createScrambledTiles, getNextHintLetterIndex, isWordMatch, LetterTile } from '../utils/gameLogic';
import { StarIcon, WordClueIcon } from './StoryIcons';

interface SpellBlocksGameProps {
  level: AgeLevel;
  totalSpelled: number;
  onBack: () => void;
  onWordSpelled: () => void;
}

export function SpellBlocksGame({ level, totalSpelled, onBack, onWordSpelled }: SpellBlocksGameProps) {
  const wordPool = useMemo(() => {
    const primary = SPELL_WORDS.filter((w) => w.level === level);
    const secondary = SPELL_WORDS.filter((w) => w.level !== level);
    return [...primary, ...secondary];
  }, [level]);

  const [wordIndex, setWordIndex] = useState(0);
  const currentWord = wordPool[wordIndex % wordPool.length];
  const [tiles, setTiles] = useState<LetterTile[]>(() => createScrambledTiles(currentWord.word));
  const [picked, setPicked] = useState<LetterTile[]>([]);
  const [status, setStatus] = useState<'playing' | 'correct' | 'wrong'>('playing');
  const [hintLetter, setHintLetter] = useState<string | null>(null);

  const loadWord = (idx: number) => {
    const next = wordPool[idx % wordPool.length];
    setWordIndex(idx);
    setTiles(createScrambledTiles(next.word));
    setPicked([]);
    setStatus('playing');
    setHintLetter(null);
  };

  const handlePickTile = (tile: LetterTile) => {
    if (status === 'correct') return;
    playAudio.playTap();
    const nextPicked = [...picked, tile];
    setPicked(nextPicked);
    setStatus('playing');
    setHintLetter(null);

    if (nextPicked.length === currentWord.word.length) {
      if (isWordMatch(nextPicked.map((t) => t.letter), currentWord.word)) {
        setStatus('correct');
        playAudio.playFanfare();
        onWordSpelled();
        window.setTimeout(() => {
          void playAudio.speakText(currentWord.word.toLowerCase(), {
            slow: false,
            kind: 'word',
          });
        }, 280);
      } else {
        setStatus('wrong');
        playAudio.playGentleOops();
      }
    }
  };

  const handleRemovePicked = (tileIdx: number) => {
    if (status === 'correct') return;
    playAudio.playTap();
    setPicked((prev) => prev.filter((_, i) => i !== tileIdx));
    setStatus('playing');
  };

  const handleHint = () => {
    const idx = getNextHintLetterIndex(picked.map((t) => t.letter), currentWord.word);
    if (idx >= 0) {
      const letter = currentWord.word[idx];
      setHintLetter(letter);
      playAudio.playTap();
      void playAudio.speakText(`Try the letter ${letter}`, {
        slow: true,
        kind: 'word',
      });
    }
  };

  const pickedIds = new Set(picked.map((t) => t.id));

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-6 sm:py-8">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white border-2 border-[#E5DCCB] text-[#1E293B] font-bold text-sm btn-tactile cursor-pointer whitespace-nowrap"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Garden
        </button>

        <div className="text-sm font-bold text-[#526072] tabular-nums">
          Words spelled: <span className="text-[#15803D]">{totalSpelled}</span>
        </div>
      </div>

      <section className="bg-white rounded-3xl border-2 border-[#E5DCCB] p-6 sm:p-8 shadow-sm text-center">
        <div className="text-xs font-bold text-[#E11D48] mb-1">
          ABC Spell Blocks · Word {(wordIndex % wordPool.length) + 1} of {wordPool.length}
        </div>
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#1E293B]">
          Build the Word
        </h1>

        {/* Picture Clue */}
        <div className="mt-5 mx-auto w-36 h-36 rounded-3xl bg-[#FAF7F0] border-2 border-[#E5DCCB] flex items-center justify-center">
          <WordClueIcon icon={currentWord.icon} className="w-24 h-24" />
        </div>

        <p className="mt-4 max-w-md mx-auto text-base font-bold text-[#526072]">
          {currentWord.clue}
        </p>

        <div className="mt-3 flex items-center justify-center gap-3">
          <button
            type="button"
            onClick={() =>
              void playAudio.speakText(currentWord.word.toLowerCase(), {
                slow: true,
                kind: 'word',
              })
            }
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#E0F2FE] border border-[#BAE6FD] text-[#075985] text-sm font-bold cursor-pointer hover:bg-[#BAE6FD]"
          >
            <Volume2 className="w-4 h-4" />
            Hear Word
          </button>
          <button
            type="button"
            onClick={handleHint}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#FEF3C7] border border-[#FDE68A] text-[#92400E] text-sm font-bold cursor-pointer hover:bg-[#FDE68A]"
          >
            <HelpCircle className="w-4 h-4" />
            Hint
          </button>
        </div>

        {/* Target Word Slots */}
        <div className="mt-7 flex items-center justify-center gap-3 flex-wrap">
          {currentWord.word.split('').map((_, slotIdx) => {
            const tile = picked[slotIdx];
            const isCorrect = status === 'correct';
            const isWrong = status === 'wrong';
            return (
              <button
                key={slotIdx}
                type="button"
                disabled={!tile || isCorrect}
                onClick={() => handleRemovePicked(slotIdx)}
                aria-label={tile ? `Remove letter ${tile.letter}` : `Empty letter slot ${slotIdx + 1}`}
                className={`w-16 h-16 sm:w-20 sm:h-20 rounded-2xl border-3 font-display text-3xl sm:text-4xl font-bold flex items-center justify-center transition-all ${
                  tile
                    ? isCorrect
                      ? 'bg-[#ECFDF3] border-[#15803D] text-[#14532D]'
                      : isWrong
                      ? 'bg-[#FFE4E6] border-[#E11D48] text-[#881337] animate-wiggle-soft cursor-pointer'
                      : 'bg-[#FEF3C7] border-[#D97706] text-[#1E293B] cursor-pointer btn-tactile'
                    : 'bg-[#FAF7F0] border-dashed border-[#B6AC9A] text-[#94A3B8]'
                }`}
              >
                {tile ? tile.letter : ''}
              </button>
            );
          })}
        </div>

        {hintLetter && (
          <p className="mt-3 text-sm font-bold text-[#D97706]">
            Next wooden block: {hintLetter}
          </p>
        )}

        {status === 'wrong' && (
          <p className="mt-3 text-sm font-bold text-[#BE123C]">
            Almost there! Tap a letter block above to rearrange.
          </p>
        )}

        {/* Scrambled Wooden Tiles */}
        <div className="mt-7 flex items-center justify-center gap-3 flex-wrap">
          {tiles.map((tile) => {
            const used = pickedIds.has(tile.id);
            const isHinted = hintLetter === tile.letter && !used;
            return (
              <button
                key={tile.id}
                type="button"
                disabled={used}
                onClick={() => handlePickTile(tile)}
                aria-label={`Letter block ${tile.letter}`}
                className={`w-16 h-16 sm:w-20 sm:h-20 rounded-2xl border-2 font-display text-3xl sm:text-4xl font-bold flex items-center justify-center transition-all ${
                  used
                    ? 'bg-[#F3EDE0] border-[#E5DCCB] text-[#CBD5E1] cursor-default'
                    : isHinted
                    ? 'bg-[#FEF3C7] border-[#D97706] text-[#92400E] btn-tactile btn-tactile-amber scale-105 cursor-pointer'
                    : 'bg-[#FFFFFF] border-[#CBD5E1] text-[#1E293B] hover:border-[#0284C7] btn-tactile cursor-pointer'
                }`}
              >
                {tile.letter}
              </button>
            );
          })}
        </div>

        {/* Bottom action / success banner */}
        <div className="mt-8 min-h-[60px] flex items-center justify-center">
          {status === 'correct' ? (
            <div className="w-full max-w-md p-4 rounded-2xl bg-[#ECFDF3] border-2 border-[#15803D] flex flex-wrap items-center justify-between gap-3 animate-pop-in">
              <div className="flex items-center gap-2">
                <StarIcon className="w-7 h-7" />
                <span className="font-display text-xl font-bold text-[#14532D]">
                  Awesome! {currentWord.word}!
                </span>
              </div>
              <button
                type="button"
                onClick={() => loadWord(wordIndex + 1)}
                className="px-5 py-2 rounded-xl bg-[#15803D] text-white font-display font-semibold btn-tactile btn-tactile-green cursor-pointer"
              >
                Next Word
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => {
                playAudio.playTap();
                setPicked([]);
                setStatus('playing');
              }}
              className="inline-flex items-center gap-1.5 text-sm font-bold text-[#526072] hover:text-[#1E293B] cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              Clear Blocks
            </button>
          )}
        </div>
      </section>
    </div>
  );
}
