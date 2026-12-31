import { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, Timer } from 'lucide-react';
import { TRIVIA_QUESTIONS } from '../data/content';
import { AgeLevel } from '../types';
import { playAudio } from '../utils/audio';
import { StarIcon } from './StoryIcons';

interface TriviaQuestGameProps {
  level: AgeLevel;
  totalSolved: number;
  onBack: () => void;
  onSolved: () => void;
}

export function TriviaQuestGame({ level, totalSolved, onBack, onSolved }: TriviaQuestGameProps) {
  const pool = useMemo(() => {
    const exact = TRIVIA_QUESTIONS.filter((q) => q.level === level);
    const others = TRIVIA_QUESTIONS.filter((q) => q.level !== level);
    return [...exact, ...others];
  }, [level]);

  const [idx, setIdx] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const [streak, setStreak] = useState(0);
  const [timerOn, setTimerOn] = useState(level === 'legends' || level === 'explorers');
  const [secondsLeft, setSecondsLeft] = useState(15);

  const q = pool[idx % pool.length];
  const answered = selected !== null;
  const isCorrect = selected === q.correctIndex;

  useEffect(() => {
    if (!timerOn || answered) return;
    setSecondsLeft(15);
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(id);
          setSelected(-1);
          setStreak(0);
          playAudio.playGentleOops();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [idx, timerOn, answered]);

  const handlePick = (optionIdx: number) => {
    if (answered) return;
    setSelected(optionIdx);
    if (optionIdx === q.correctIndex) {
      setStreak((s) => s + 1);
      playAudio.playFanfare();
      onSolved();
    } else {
      setStreak(0);
      playAudio.playGentleOops();
    }
  };

  const handleNext = () => {
    playAudio.playTap();
    setSelected(null);
    setIdx((i) => i + 1);
  };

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

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setTimerOn((t) => !t)}
            aria-pressed={timerOn}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-bold cursor-pointer ${
              timerOn
                ? 'bg-[#FEF3C7] border-[#D97706] text-[#92400E]'
                : 'bg-white border-[#E5DCCB] text-[#526072]'
            }`}
          >
            <Timer className="w-3.5 h-3.5" />
            {timerOn ? 'Timer On' : 'Timer Off'}
          </button>
          <div className="text-sm font-bold text-[#526072] tabular-nums">
            Solved: <span className="text-[#15803D]">{totalSolved}</span> · Streak: <span className="text-[#D97706]">{streak}</span>
          </div>
        </div>
      </div>

      <section className="bg-white rounded-3xl border-2 border-[#E5DCCB] p-6 sm:p-8 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div className="text-xs font-bold text-[#0284C7]">
            Brain &amp; Trivia Quest · {q.topic} · Question {(idx % pool.length) + 1} of {pool.length}
          </div>
          {timerOn && !answered && (
            <div className={`text-sm font-display font-bold tabular-nums ${secondsLeft <= 5 ? 'text-[#E11D48]' : 'text-[#526072]'}`}>
              {secondsLeft}s
            </div>
          )}
        </div>

        <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#1E293B] leading-snug text-balance">
          {q.prompt}
        </h1>

        <div className="mt-6 grid sm:grid-cols-2 gap-3">
          {q.options.map((opt, oIdx) => {
            const picked = selected === oIdx;
            const right = oIdx === q.correctIndex;
            let cls = 'bg-[#FAF7F0] border-[#E5DCCB] text-[#1E293B] hover:border-[#0284C7]';
            if (answered) {
              if (right) cls = 'bg-[#ECFDF3] border-[#15803D] text-[#14532D]';
              else if (picked) cls = 'bg-[#FFE4E6] border-[#E11D48] text-[#881337]';
              else cls = 'bg-[#F8FAFC] border-[#E2E8F0] text-[#94A3B8]';
            }

            return (
              <button
                key={opt}
                type="button"
                disabled={answered}
                onClick={() => handlePick(oIdx)}
                className={`min-h-[60px] px-5 py-3 rounded-2xl border-2 text-left font-display text-lg font-semibold btn-tactile cursor-pointer ${cls}`}
              >
                {opt}
              </button>
            );
          })}
        </div>

        {answered && (
          <div
            className={`mt-6 p-4 rounded-2xl border-2 flex flex-wrap items-center justify-between gap-4 animate-pop-in ${
              isCorrect
                ? 'bg-[#ECFDF3] border-[#15803D]'
                : 'bg-[#FEF3C7] border-[#D97706]'
            }`}
          >
            <div className="flex items-start gap-3 max-w-lg">
              <StarIcon className="w-7 h-7 shrink-0 mt-0.5" filled={isCorrect} />
              <div>
                <div className="font-display text-lg font-bold text-[#1E293B]">
                  {isCorrect ? 'Spot on! Star earned!' : selected === -1 ? 'Time ran out!' : 'Good try!'}
                </div>
                <p className="text-sm font-semibold text-[#526072] mt-0.5">{q.explanation}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleNext}
              className="px-6 py-2.5 rounded-xl bg-[#15803D] text-white font-display font-semibold btn-tactile btn-tactile-green cursor-pointer whitespace-nowrap"
            >
              Next Question
            </button>
          </div>
        )}
      </section>
    </div>
  );
}
