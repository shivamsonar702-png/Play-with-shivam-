import { useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import { AgeLevel, PatternQuestion, PatternToken } from '../types';
import { playAudio } from '../utils/audio';
import { generatePatternQuestion } from '../utils/gameLogic';
import { MathItemIcon, PatternShapeToken, StarIcon } from './StoryIcons';

interface PatternTrainGameProps {
  level: AgeLevel;
  totalSolved: number;
  onBack: () => void;
  onSolved: () => void;
}

export function PatternTrainGame({ level, totalSolved, onBack, onSolved }: PatternTrainGameProps) {
  const [questionIndex, setQuestionIndex] = useState(0);
  const [question, setQuestion] = useState<PatternQuestion>(() => generatePatternQuestion(0, level));
  const [pickedIndex, setPickedIndex] = useState<number | null>(null);
  const [isCorrect, setIsCorrect] = useState<boolean | null>(null);
  const [streak, setStreak] = useState(0);

  const handleChoose = (idx: number) => {
    if (isCorrect === true) return;
    setPickedIndex(idx);
    if (idx === question.correctIndex) {
      setIsCorrect(true);
      setStreak((s) => s + 1);
      playAudio.playFanfare();
      onSolved();
    } else {
      setIsCorrect(false);
      setStreak(0);
      playAudio.playGentleOops();
    }
  };

  const handleNext = () => {
    const nextIdx = questionIndex + 1;
    setQuestionIndex(nextIdx);
    setQuestion(generatePatternQuestion(nextIdx, level));
    setPickedIndex(null);
    setIsCorrect(null);
    playAudio.playTap();
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-6 sm:py-8">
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
          Solved: <span className="text-[#15803D]">{totalSolved}</span> · Streak: <span className="text-[#D97706]">{streak}</span>
        </div>
      </div>

      <section className="bg-white rounded-3xl border-2 border-[#E5DCCB] p-6 sm:p-8 shadow-sm">
        <div className="text-center">
          <div className="text-xs font-bold text-[#15803D] mb-1">
            Color &amp; Pattern Train · {question.kind === 'sequence' ? 'Shape Sequence' : 'Visual Math'}
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#1E293B] text-balance">
            {question.prompt}
          </h1>
        </div>

        {/* Train Track Stage */}
        <div className="mt-7 bg-[#E0F2FE] rounded-3xl border-2 border-[#BAE6FD] p-5 sm:p-6 overflow-x-auto">
          {question.kind === 'sequence' && question.sequence ? (
            <div className="flex items-center justify-center gap-2 sm:gap-3 min-w-max mx-auto">
              {question.sequence.map((tok, i) => (
                <div key={i} className="flex items-center gap-2 sm:gap-3">
                  <div className="flex flex-col items-center">
                    <div className="w-20 h-20 sm:w-22 sm:h-22 rounded-2xl bg-white border-3 border-[#0284C7] flex flex-col items-center justify-center shadow-sm">
                      <PatternShapeToken shape={tok.shape} color={tok.color} size={46} />
                    </div>
                    <div className="flex items-center justify-between w-14 -mt-1.5" aria-hidden="true">
                      <span className="w-4 h-4 rounded-full bg-[#334155] border-2 border-[#0F172A]" />
                      <span className="w-4 h-4 rounded-full bg-[#334155] border-2 border-[#0F172A]" />
                    </div>
                  </div>
                  <div className="w-3 h-2 rounded-full bg-[#475569] -mt-2" aria-hidden="true" />
                </div>
              ))}
              {/* Mystery Car */}
              <div className="flex flex-col items-center">
                <div
                  className={`w-20 h-20 sm:w-22 sm:h-22 rounded-2xl border-3 flex items-center justify-center shadow-sm ${
                    isCorrect === true
                      ? 'bg-[#ECFDF3] border-[#15803D]'
                      : 'bg-[#FEF3C7] border-dashed border-[#D97706]'
                  }`}
                >
                  {isCorrect === true ? (
                    <PatternShapeToken
                      shape={(question.options[question.correctIndex] as PatternToken).shape}
                      color={(question.options[question.correctIndex] as PatternToken).color}
                      size={46}
                    />
                  ) : (
                    <span className="font-display text-4xl font-bold text-[#B45309]">?</span>
                  )}
                </div>
                <div className="flex items-center justify-between w-14 -mt-1.5" aria-hidden="true">
                  <span className="w-4 h-4 rounded-full bg-[#334155] border-2 border-[#0F172A]" />
                  <span className="w-4 h-4 rounded-full bg-[#334155] border-2 border-[#0F172A]" />
                </div>
              </div>
            </div>
          ) : (
            <div className="flex flex-wrap items-center justify-center gap-4 sm:gap-6">
              <div className="bg-white rounded-2xl border-2 border-[#0284C7] p-4 flex flex-wrap items-center justify-center gap-2 max-w-[200px]">
                {Array.from({ length: question.mathA ?? 1 }).map((_, idx) => (
                  <MathItemIcon key={idx} item={question.mathItem ?? 'apple'} size={32} />
                ))}
              </div>
              <span className="font-display text-4xl font-bold text-[#075985]">+</span>
              <div className="bg-white rounded-2xl border-2 border-[#0284C7] p-4 flex flex-wrap items-center justify-center gap-2 max-w-[200px]">
                {Array.from({ length: question.mathB ?? 1 }).map((_, idx) => (
                  <MathItemIcon key={idx} item={question.mathItem ?? 'apple'} size={32} />
                ))}
              </div>
              <span className="font-display text-4xl font-bold text-[#075985]">=</span>
              <div className="w-20 h-20 rounded-2xl bg-[#FEF3C7] border-3 border-dashed border-[#D97706] flex items-center justify-center font-display text-4xl font-bold text-[#B45309]">
                {isCorrect === true ? String(question.options[question.correctIndex]) : '?'}
              </div>
            </div>
          )}

          {/* Wooden Track Line */}
          <div className="mt-4 h-2.5 rounded-full bg-[#92400E]" aria-hidden="true" />
        </div>

        {/* Choice Buttons */}
        <div className="mt-7 grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
          {question.options.map((opt, idx) => {
            const chosen = pickedIndex === idx;
            const isRightOption = idx === question.correctIndex;
            let cls = 'bg-[#FAF7F0] border-[#E5DCCB] hover:border-[#0284C7]';
            if (chosen && isCorrect === true) {
              cls = 'bg-[#ECFDF3] border-[#15803D]';
            } else if (chosen && isCorrect === false) {
              cls = 'bg-[#FFE4E6] border-[#E11D48] animate-wiggle-soft';
            } else if (isCorrect === true && isRightOption) {
              cls = 'bg-[#ECFDF3] border-[#15803D]';
            }

            return (
              <button
                key={idx}
                type="button"
                onClick={() => handleChoose(idx)}
                aria-label={
                  typeof opt === 'number'
                    ? `Answer ${opt}`
                    : `Option ${opt.color} ${opt.shape}`
                }
                className={`min-h-[88px] rounded-2xl border-3 flex items-center justify-center btn-tactile cursor-pointer ${cls}`}
              >
                {typeof opt === 'number' ? (
                  <span className="font-display text-4xl font-bold text-[#1E293B] tabular-nums">
                    {opt}
                  </span>
                ) : (
                  <PatternShapeToken shape={opt.shape} color={opt.color} size={52} />
                )}
              </button>
            );
          })}
        </div>

        {isCorrect === false && (
          <p className="mt-5 text-center text-sm font-bold text-[#BE123C]">
            Look closely at the train cars and try another one!
          </p>
        )}

        {isCorrect === true && (
          <div className="mt-6 p-4 rounded-2xl bg-[#ECFDF3] border-2 border-[#15803D] flex flex-wrap items-center justify-between gap-4 animate-pop-in">
            <div className="flex items-center gap-3">
              <StarIcon className="w-8 h-8 shrink-0" />
              <div>
                <div className="font-display text-xl font-bold text-[#14532D]">All Aboard! Star Earned!</div>
                <div className="text-sm font-semibold text-[#166534]">{question.explanation}</div>
              </div>
            </div>
            <button
              type="button"
              onClick={handleNext}
              className="px-6 py-2.5 rounded-xl bg-[#15803D] text-white font-display font-semibold btn-tactile btn-tactile-green cursor-pointer whitespace-nowrap"
            >
              Next Puzzle
            </button>
          </div>
        )}
      </section>
    </div>
  );
}
