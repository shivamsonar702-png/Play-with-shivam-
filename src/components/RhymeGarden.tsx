import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowLeft, CheckCircle2, Music, Pause, Play, RotateCcw, Sparkles, Volume2 } from 'lucide-react';
import { POEMS } from '../data/content';
import { AgeLevel, PoemEntry } from '../types';
import { playAudio } from '../utils/audio';
import { StarIcon } from './StoryIcons';

interface RhymeGardenProps {
  level: AgeLevel;
  completedIds: string[];
  volume: number;
  isMuted: boolean;
  onVolumeChange: (v: number) => void;
  onBack: () => void;
  onCompletePoem: (poemId: string) => void;
}

export function RhymeGarden({
  level,
  completedIds,
  volume,
  isMuted,
  onVolumeChange,
  onBack,
  onCompletePoem,
}: RhymeGardenProps) {
  const [selectedPoemId, setSelectedPoemId] = useState<string>(POEMS[0].id);
  const [mode, setMode] = useState<'read' | 'quiz'>('read');
  const [activeLine, setActiveLine] = useState<number>(-1);
  const [isReading, setIsReading] = useState(false);
  const [loadingLine, setLoadingLine] = useState(false);
  const [voiceError, setVoiceError] = useState<string | null>(null);
  const [slowMode, setSlowMode] = useState(level === 'sprouts');
  const [selectedAnswer, setSelectedAnswer] = useState<string | null>(null);
  const [quizCorrect, setQuizCorrect] = useState<boolean | null>(null);
  const [showClue, setShowClue] = useState(false);
  const readTokenRef = useRef(0);

  const poem: PoemEntry = POEMS.find((p) => p.id === selectedPoemId) ?? POEMS[0];
  const isCompleted = completedIds.includes(poem.id);
  const poemLanguage = poem.category === 'Hindi-English' ? 'en-IN' : 'en-US';
  const effectiveVolume = isMuted ? 0 : Math.round(volume * 100);

  const stopReading = useCallback(() => {
    readTokenRef.current += 1;
    setIsReading(false);
    setLoadingLine(false);
    setActiveLine(-1);
    playAudio.stopSpeaking();
  }, []);

  useEffect(() => {
    return () => stopReading();
  }, [stopReading]);

  const startReadingFromLine = useCallback(
    (lineIndex: number, token: number) => {
      if (readTokenRef.current !== token) return;
      if (lineIndex >= poem.lines.length) {
        setIsReading(false);
        setLoadingLine(false);
        setActiveLine(-1);
        playAudio.playSuccess();
        return;
      }
      setActiveLine(lineIndex);
      setLoadingLine(true);
      setVoiceError(null);
      playAudio.playPoemLineChime(lineIndex);
      const line = poem.lines[lineIndex];
      void playAudio.speakText(line.text, {
        slow: slowMode,
        language: poemLanguage,
        kind: 'poem',
        onStart: () => {
          if (readTokenRef.current === token) setLoadingLine(false);
        },
        onError: (msg) => {
          if (readTokenRef.current === token) {
            setVoiceError(msg);
            setLoadingLine(false);
          }
        },
        onEnd: () => {
          if (readTokenRef.current === token) {
            window.setTimeout(() => startReadingFromLine(lineIndex + 1, token), 320);
          }
        },
      });
    },
    [poem.lines, poemLanguage, slowMode]
  );

  const handleToggleRead = () => {
    if (isReading) {
      stopReading();
      return;
    }
    const token = readTokenRef.current + 1;
    readTokenRef.current = token;
    setIsReading(true);
    setVoiceError(null);
    startReadingFromLine(0, token);
  };

  const handleSelectPoem = (id: string) => {
    stopReading();
    playAudio.playTap();
    setSelectedPoemId(id);
    setMode('read');
    setVoiceError(null);
    setSelectedAnswer(null);
    setQuizCorrect(null);
    setShowClue(false);
  };

  const handleAnswer = (option: string) => {
    if (quizCorrect === true) return;
    setSelectedAnswer(option);
    if (option === poem.quiz.answer) {
      setQuizCorrect(true);
      playAudio.playFanfare();
      onCompletePoem(poem.id);
    } else {
      setQuizCorrect(false);
      playAudio.playGentleOops();
    }
  };

  const handleNextPoem = () => {
    const idx = POEMS.findIndex((p) => p.id === poem.id);
    const next = POEMS[(idx + 1) % POEMS.length];
    handleSelectPoem(next.id);
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-6 sm:py-8">
      {/* Top return bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
        <button
          type="button"
          onClick={() => {
            stopReading();
            onBack();
          }}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white border-2 border-[#E5DCCB] text-[#1E293B] font-bold text-sm btn-tactile cursor-pointer whitespace-nowrap"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Garden
        </button>

        <div className="text-right">
          <span className="text-xs font-bold text-[#526072]">
            {completedIds.length} of {POEMS.length} poems finished
          </span>
        </div>
      </div>

      <div className="grid lg:grid-cols-12 gap-6 items-start">
        {/* Poem Shelf */}
        <aside className="lg:col-span-4 space-y-2.5" aria-label="Poem list">
          <h2 className="font-display text-2xl font-bold text-[#1E293B] mb-3">Rhyme Garden</h2>
          {POEMS.map((item) => {
            const active = item.id === poem.id;
            const done = completedIds.includes(item.id);
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelectPoem(item.id)}
                className={`w-full text-left p-3.5 rounded-2xl border-2 transition-colors flex items-center justify-between gap-3 cursor-pointer ${
                  active
                    ? 'bg-[#FEF3C7] border-[#D97706]'
                    : 'bg-white border-[#E5DCCB] hover:border-[#B6AC9A]'
                }`}
              >
                <div className="min-w-0">
                  <div className="font-display font-semibold text-base text-[#1E293B] truncate">
                    {item.title}
                  </div>
                  <div className="text-xs font-semibold text-[#526072]">
                    {item.category}
                  </div>
                </div>
                {done ? (
                  <CheckCircle2 className="w-5 h-5 text-[#15803D] shrink-0" aria-label="Completed" />
                ) : (
                  <Music className="w-4 h-4 text-[#D97706] shrink-0 opacity-75" aria-hidden="true" />
                )}
              </button>
            );
          })}
        </aside>

        {/* Active Storybook Page */}
        <section className="lg:col-span-8 bg-white rounded-3xl border-2 border-[#E5DCCB] p-6 sm:p-8 shadow-sm">
          <div className="flex flex-wrap items-start justify-between gap-4 pb-5 border-b border-[#E5DCCB]">
            <div>
              <div className="text-xs font-bold text-[#D97706] mb-1">
                {poem.category} ·{' '}
                {poem.level === 'sprouts'
                  ? 'Ages 3–5'
                  : poem.level === 'stars'
                  ? 'Ages 6–8'
                  : poem.level === 'explorers'
                  ? 'Ages 9–12'
                  : 'Ages 13–16'}
              </div>
              <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#1E293B] text-balance">
                {poem.title}
              </h1>
            </div>

            <div className="flex items-center gap-1 p-1 rounded-xl bg-[#F3EDE0] border border-[#E5DCCB]">
              <button
                type="button"
                onClick={() => setMode('read')}
                className={`px-3.5 py-2 rounded-lg text-sm font-bold transition-colors cursor-pointer whitespace-nowrap ${
                  mode === 'read' ? 'bg-white text-[#1E293B] shadow-sm' : 'text-[#526072] hover:text-[#1E293B]'
                }`}
              >
                Read Poem
              </button>
              <button
                type="button"
                onClick={() => {
                  stopReading();
                  setMode('quiz');
                }}
                className={`px-3.5 py-2 rounded-lg text-sm font-bold transition-colors cursor-pointer whitespace-nowrap ${
                  mode === 'quiz' ? 'bg-white text-[#1E293B] shadow-sm' : 'text-[#526072] hover:text-[#1E293B]'
                }`}
              >
                Rhyme Quiz
              </button>
            </div>
          </div>

          {mode === 'read' ? (
            <div className="mt-6">
              {/* Controls + Inline Volume Slider */}
              <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={handleToggleRead}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#15803D] hover:bg-[#166534] text-white font-display font-semibold text-base btn-tactile btn-tactile-green cursor-pointer whitespace-nowrap"
                  >
                    {isReading ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5" />}
                    {isReading ? (loadingLine ? 'Loading Voice…' : 'Pause Song') : 'Read Aloud'}
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      playAudio.playTap();
                      setSlowMode((s) => !s);
                    }}
                    aria-pressed={slowMode}
                    className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border-2 text-sm font-bold transition-colors cursor-pointer whitespace-nowrap ${
                      slowMode
                        ? 'bg-[#E0F2FE] border-[#0284C7] text-[#075985]'
                        : 'bg-[#FAF7F0] border-[#E5DCCB] text-[#526072]'
                    }`}
                  >
                    <Volume2 className="w-4 h-4" />
                    {slowMode ? 'Slow Pace' : 'Normal Pace'}
                  </button>
                </div>

                {/* Quick Volume Control */}
                <div className="flex items-center gap-2.5 bg-[#FAF7F0] px-3.5 py-2 rounded-xl border border-[#E5DCCB]">
                  <label htmlFor="poem-volume-slider" className="text-xs font-bold text-[#526072] whitespace-nowrap">
                    Volume
                  </label>
                  <input
                    id="poem-volume-slider"
                    type="range"
                    min={0}
                    max={100}
                    step={1}
                    value={effectiveVolume}
                    onChange={(e) => onVolumeChange(Number(e.target.value) / 100)}
                    className="w-24 sm:w-28 accent-[#15803D] cursor-pointer"
                  />
                  <span className="text-xs font-bold text-[#1E293B] tabular-nums w-9 text-right">
                    {effectiveVolume}%
                  </span>
                </div>
              </div>

              {voiceError && (
                <div className="mb-4 px-4 py-2.5 rounded-xl bg-[#FFE4E6] border border-[#FECDD3] text-xs font-bold text-[#9F1239]">
                  {voiceError}
                </div>
              )}

              {/* Karaoke Poem Lines */}
              <div className="space-y-3 bg-[#FAF7F0] rounded-2xl p-5 sm:p-6 border border-[#E5DCCB]">
                {poem.lines.map((line, index) => {
                  const isActive = activeLine === index;
                  return (
                    <button
                      key={line.text}
                      type="button"
                      onClick={() => {
                        stopReading();
                        const token = readTokenRef.current + 1;
                        readTokenRef.current = token;
                        setActiveLine(index);
                        setLoadingLine(true);
                        setVoiceError(null);
                        playAudio.playPoemLineChime(index);
                        void playAudio.speakText(line.text, {
                          slow: slowMode,
                          language: poemLanguage,
                          kind: 'poem',
                          onStart: () => {
                            if (readTokenRef.current === token) setLoadingLine(false);
                          },
                          onError: (msg) => {
                            if (readTokenRef.current === token) {
                              setVoiceError(msg);
                              setLoadingLine(false);
                            }
                          },
                          onEnd: () => {
                            if (readTokenRef.current === token) {
                              setLoadingLine(false);
                              setActiveLine(-1);
                            }
                          },
                        });
                      }}
                      className={`w-full text-left px-4 py-3 rounded-xl transition-all cursor-pointer border-2 ${
                        isActive
                          ? 'bg-[#FEF3C7] border-[#D97706] scale-[1.01]'
                          : 'bg-white/70 border-transparent hover:bg-white'
                      }`}
                    >
                      <div className="font-display text-xl sm:text-2xl font-semibold text-[#1E293B] leading-snug">
                        {line.text}
                      </div>
                      {line.subtext && (
                        <div className="mt-1 text-sm font-semibold text-[#526072]">
                          {line.subtext}
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>

              {/* Gentle moral lesson */}
              <div className="mt-5 p-4 rounded-2xl bg-[#ECFDF3] border border-[#BBF7D0] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <div className="text-xs font-bold text-[#15803D]">Little Lesson</div>
                  <p className="text-sm font-bold text-[#1E293B] mt-0.5">{poem.moral}</p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    stopReading();
                    setMode('quiz');
                  }}
                  className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#D97706] hover:bg-[#B45309] text-white font-display font-semibold text-base btn-tactile btn-tactile-amber cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Sparkles className="w-4 h-4" />
                  Play Rhyme Quiz
                </button>
              </div>
            </div>
          ) : (
            <div className="mt-6 animate-pop-in">
              <div className="bg-[#FAF7F0] rounded-2xl p-6 border border-[#E5DCCB]">
                <div className="text-xs font-bold text-[#0284C7] mb-2">
                  Fill in the rhyme to earn a star
                </div>
                <p className="font-display text-2xl sm:text-3xl font-bold text-[#1E293B] leading-snug text-balance">
                  {poem.quiz.prompt}
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-6">
                  {poem.quiz.options.map((opt) => {
                    const chosen = selectedAnswer === opt;
                    const isRight = opt === poem.quiz.answer;
                    let cls =
                      'bg-white border-[#E5DCCB] text-[#1E293B] hover:border-[#0284C7]';
                    if (chosen && quizCorrect === true) {
                      cls = 'bg-[#ECFDF3] border-[#15803D] text-[#14532D]';
                    } else if (chosen && quizCorrect === false) {
                      cls = 'bg-[#FFE4E6] border-[#E11D48] text-[#881337] animate-wiggle-soft';
                    } else if (quizCorrect === true && isRight) {
                      cls = 'bg-[#ECFDF3] border-[#15803D] text-[#14532D]';
                    }

                    return (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => handleAnswer(opt)}
                        className={`min-h-[58px] px-5 py-3 rounded-2xl border-2 font-display text-xl font-semibold btn-tactile cursor-pointer ${cls}`}
                      >
                        {opt}
                      </button>
                    );
                  })}
                </div>

                {quizCorrect === false && (
                  <p className="mt-4 text-sm font-bold text-[#BE123C]">
                    Nice try! Give it another listen and pick the rhyming word.
                  </p>
                )}

                {quizCorrect === true && (
                  <div className="mt-5 p-4 rounded-2xl bg-[#ECFDF3] border-2 border-[#15803D] flex flex-wrap items-center justify-between gap-3 animate-pop-in">
                    <div className="flex items-center gap-2.5">
                      <StarIcon className="w-7 h-7" />
                      <div>
                        <div className="font-display text-lg font-bold text-[#14532D]">
                          {isCompleted ? 'Hooray! You got it right!' : 'Star earned! Great rhyming!'}
                        </div>
                        <div className="text-xs font-semibold text-[#166534]">
                          Answer: {poem.quiz.answer}
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={handleNextPoem}
                      className="px-5 py-2.5 rounded-xl bg-[#15803D] hover:bg-[#166534] text-white font-display font-semibold btn-tactile btn-tactile-green cursor-pointer whitespace-nowrap"
                    >
                      Next Poem
                    </button>
                  </div>
                )}

                <div className="mt-5 flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-[#E5DCCB]">
                  <button
                    type="button"
                    onClick={() => setShowClue((s) => !s)}
                    className="text-sm font-bold text-[#0284C7] hover:underline cursor-pointer"
                  >
                    {showClue ? `Hint: ${poem.quiz.clue}` : 'Need a hint?'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMode('read');
                      setSelectedAnswer(null);
                      setQuizCorrect(null);
                    }}
                    className="inline-flex items-center gap-1.5 text-sm font-bold text-[#526072] hover:text-[#1E293B] cursor-pointer"
                  >
                    <RotateCcw className="w-4 h-4" />
                    Read Again
                  </button>
                </div>
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
