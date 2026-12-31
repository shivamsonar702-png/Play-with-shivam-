import { useCallback, useEffect, useState } from 'react';
import { ArrowLeft, Lightbulb, RotateCcw, Timer } from 'lucide-react';
import { AGE_LEVELS } from '../data/content';
import { AgeLevel } from '../types';
import { playAudio } from '../utils/audio';
import { calculateGameStars, generateMathQuestion, MathQuestion } from '../utils/extraGamesLogic';
import { StarIcon } from './StoryIcons';

interface MathSprintGameProps {
  level: AgeLevel;
  bestScore: number;
  onBack: () => void;
  onFinishRun: (score: number) => void;
}

type Mode = 'sprint' | 'practice';

export function MathSprintGame({ level, bestScore, onBack, onFinishRun }: MathSprintGameProps) {
  const [mode, setMode] = useState<Mode>('sprint');
  const [started, setStarted] = useState(false);
  const [finished, setFinished] = useState(false);
  const [qIndex, setQIndex] = useState(0);
  const [question, setQuestion] = useState<MathQuestion>(() => generateMathQuestion(level, 0));
  const [selected, setSelected] = useState<number | null>(null);
  const [showHint, setShowHint] = useState(false);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [solved, setSolved] = useState(0);
  const [secondsLeft, setSecondsLeft] = useState(60);
  const [bestSnapshot, setBestSnapshot] = useState(bestScore);

  const levelInfo = AGE_LEVELS.find((l) => l.id === level) ?? AGE_LEVELS[0];

  useEffect(() => {
    setBestSnapshot((prev) => Math.max(prev, bestScore));
  }, [bestScore]);

  const finishRound = useCallback(
    (finalScore: number) => {
      setFinished(true);
      setBestSnapshot((prev) => Math.max(prev, finalScore));
      onFinishRun(finalScore);
    },
    [onFinishRun]
  );

  useEffect(() => {
    if (!started || finished || mode !== 'sprint') return;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(id);
          finishRound(score);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [started, finished, mode, finishRound, score]);

  const startRound = (nextMode: Mode = mode) => {
    setMode(nextMode);
    setScore(0);
    setStreak(0);
    setSolved(0);
    setQIndex(0);
    setSelected(null);
    setShowHint(false);
    setSecondsLeft(60);
    setFinished(false);
    setStarted(true);
    setQuestion(generateMathQuestion(level, 0));
    playAudio.playTap();
  };

  const handlePick = (opt: number) => {
    if (selected !== null || finished) return;
    setSelected(opt);
    if (opt === question.answer) {
      const nextStreak = streak + 1;
      const points = 10 + Math.min(10, (nextStreak - 1) * 2);
      setStreak(nextStreak);
      setScore((s) => s + points);
      setSolved((n) => n + 1);
      playAudio.playSuccess();
    } else {
      setStreak(0);
      playAudio.playGentleOops();
    }

    window.setTimeout(() => {
      setQIndex((prev) => {
        const nextIdx = prev + 1;
        setQuestion(generateMathQuestion(level, nextIdx));
        return nextIdx;
      });
      setSelected(null);
      setShowHint(false);
    }, 520);
  };

  const earnedStars = calculateGameStars(score, 30);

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

        <div className="text-sm font-bold text-[#526072] tabular-nums">
          Best: <span className="text-[#0284C7]">{bestSnapshot}</span> · {levelInfo.ages}
        </div>
      </div>

      {!started ? (
        <section className="bg-white rounded-3xl border-2 border-[#E5DCCB] p-6 sm:p-8 text-center shadow-sm">
          <div className="text-xs font-bold text-[#0284C7] uppercase tracking-wide">
            {levelInfo.label} · {levelInfo.ages}
          </div>
          <h1 className="mt-1 font-display text-3xl sm:text-4xl font-bold text-[#1E293B]">
            Math Sprint
          </h1>
          <p className="mt-2 text-sm sm:text-base font-semibold text-[#526072] max-w-md mx-auto">
            Fast mental math tailored to your age — from addition &amp; times tables up to algebra, percentages, and square roots!
          </p>

          <div className="mt-6 grid sm:grid-cols-2 gap-3 max-w-md mx-auto">
            <button
              type="button"
              data-start="true"
              onClick={() => startRound('sprint')}
              className="py-3.5 px-5 rounded-2xl bg-[#0284C7] hover:bg-[#0369A1] text-white font-display text-lg font-semibold btn-tactile btn-tactile-sky inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <Timer className="w-5 h-5" />
              60s Sprint
            </button>
            <button
              type="button"
              onClick={() => startRound('practice')}
              className="py-3.5 px-5 rounded-2xl bg-[#15803D] hover:bg-[#166534] text-white font-display text-lg font-semibold btn-tactile btn-tactile-green cursor-pointer"
            >
              Chill Practice
            </button>
          </div>
        </section>
      ) : finished ? (
        <section className="bg-white rounded-3xl border-2 border-[#E5DCCB] p-6 sm:p-8 text-center shadow-sm animate-pop-in">
          <h2 className="font-display text-3xl font-bold text-[#1E293B]">Time&apos;s Up!</h2>
          <div className="mt-3 font-display text-5xl font-bold text-[#0284C7] tabular-nums">{score}</div>
          <p className="mt-1 text-sm font-bold text-[#526072]">
            {solved} solved correctly · Best score: {bestSnapshot}
          </p>
          {earnedStars > 0 && (
            <div className="mt-4 inline-flex items-center gap-1.5 text-base font-bold text-[#B45309]">
              <StarIcon className="w-5 h-5" />
              +{earnedStars} {earnedStars === 1 ? 'star' : 'stars'} earned!
            </div>
          )}
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={() => startRound('sprint')}
              className="px-6 py-3 rounded-2xl bg-[#0284C7] text-white font-display font-semibold btn-tactile btn-tactile-sky inline-flex items-center gap-2 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              Sprint Again
            </button>
            <button
              type="button"
              onClick={onBack}
              className="px-6 py-3 rounded-2xl bg-white border-2 border-[#E5DCCB] text-[#1E293B] font-display font-semibold btn-tactile cursor-pointer"
            >
              Garden
            </button>
          </div>
        </section>
      ) : (
        <section className="bg-white rounded-3xl border-2 border-[#E5DCCB] p-6 sm:p-8 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-5 pb-4 border-b border-[#E5DCCB]">
            <div className="flex items-center gap-5 tabular-nums">
              <div>
                <div className="text-[11px] font-bold text-[#526072] uppercase">Score</div>
                <div className="font-display text-2xl font-bold text-[#0284C7] leading-none">{score}</div>
              </div>
              <div>
                <div className="text-[11px] font-bold text-[#526072] uppercase">Streak</div>
                <div className="font-display text-2xl font-bold text-[#D97706] leading-none">×{streak}</div>
              </div>
              <div>
                <div className="text-[11px] font-bold text-[#526072] uppercase">Solved</div>
                <div className="font-display text-2xl font-bold text-[#15803D] leading-none">{solved}</div>
              </div>
            </div>

            {mode === 'sprint' ? (
              <div
                className={`inline-flex items-center gap-1.5 font-display text-2xl font-bold tabular-nums ${
                  secondsLeft <= 10 ? 'text-[#E11D48]' : 'text-[#1E293B]'
                }`}
              >
                <Timer className="w-5 h-5" />
                {secondsLeft}s
              </div>
            ) : (
              <button
                type="button"
                onClick={() => finishRound(score)}
                className="px-4 py-1.5 rounded-xl bg-[#FAF7F0] border-2 border-[#E5DCCB] text-xs font-bold text-[#1E293B] cursor-pointer"
              >
                Finish &amp; Save
              </button>
            )}
          </div>

          <div className="text-center">
            <div className="text-xs font-bold text-[#0284C7] uppercase">
              {question.topic} · Question {qIndex + 1}
            </div>
            <div className="mt-3 font-display text-4xl sm:text-5xl font-bold text-[#1E293B] tabular-nums">
              {question.expression}
            </div>
          </div>

          <div className="mt-7 grid grid-cols-2 gap-3.5">
            {question.options.map((opt) => {
              const isPicked = selected === opt;
              const isRight = opt === question.answer;
              let cls = 'bg-[#FAF7F0] border-[#E5DCCB] text-[#1E293B] hover:border-[#0284C7]';
              if (selected !== null) {
                if (isRight) cls = 'bg-[#ECFDF3] border-[#15803D] text-[#14532D]';
                else if (isPicked) cls = 'bg-[#FFE4E6] border-[#E11D48] text-[#881337]';
                else cls = 'bg-[#F8FAFC] border-[#E2E8F0] text-[#94A3B8]';
              }
              return (
                <button
                  key={opt}
                  type="button"
                  disabled={selected !== null}
                  onClick={() => handlePick(opt)}
                  className={`min-h-[68px] rounded-2xl border-2 font-display text-2xl sm:text-3xl font-bold tabular-nums btn-tactile cursor-pointer ${cls}`}
                >
                  {opt}
                </button>
              );
            })}
          </div>

          <div className="mt-5 flex items-center justify-center">
            {!showHint ? (
              <button
                type="button"
                onClick={() => setShowHint(true)}
                className="inline-flex items-center gap-1.5 text-sm font-bold text-[#526072] hover:text-[#1E293B] cursor-pointer"
              >
                <Lightbulb className="w-4 h-4 text-[#D97706]" />
                Need a hint?
              </button>
            ) : (
              <p className="text-sm font-bold text-[#B45309] bg-[#FEF3C7] px-4 py-2 rounded-xl border border-[#FDE68A]">
                {question.hint}
              </p>
            )}
          </div>
        </section>
      )}
    </div>
  );
}
