import { useEffect, useState } from 'react';
import { AGE_LEVELS, ASSETS, BUDDIES } from '../data/content';
import { AgeLevel, BuddyId } from '../types';
import { BuddyIcon, StarIcon } from './StoryIcons';

interface WelcomePopupProps {
  initialName: string;
  initialBuddy: BuddyId;
  initialLevel: AgeLevel;
  stars: number;
  isReturning: boolean;
  onStart: (profile: { childName: string; buddy: BuddyId; level: AgeLevel }) => void;
}

export function WelcomePopup({
  initialName,
  initialBuddy,
  initialLevel,
  stars,
  isReturning,
  onStart,
}: WelcomePopupProps) {
  const [name, setName] = useState(initialName);
  const [buddy, setBuddy] = useState<BuddyId>(initialBuddy);
  const [level, setLevel] = useState<AgeLevel>(initialLevel);
  const [imgFailed, setImgFailed] = useState(false);

  const handleSubmit = () => {
    const clean = name.trim() || 'Little Explorer';
    onStart({ childName: clean, buddy, level });
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) {
        if (e.key === 'Enter') {
          e.preventDefault();
          handleSubmit();
        }
        return;
      }
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        handleSubmit();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center p-4 sm:p-6 bg-[#1E293B]/45 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="welcome-popup-title"
    >
      <div className="relative w-full max-w-2xl bg-[#FAF7F0] rounded-3xl border-4 border-[#E5DCCB] shadow-2xl overflow-hidden animate-pop-in my-auto">
        <div className="grid md:grid-cols-12 items-stretch">
          {/* Left illustrated panel */}
          <div className="md:col-span-5 bg-[#FEF3C7] p-6 flex flex-col items-center justify-center text-center border-b-2 md:border-b-0 md:border-r-2 border-[#E5DCCB]">
            <div className="w-40 h-40 sm:w-48 sm:h-48 rounded-2xl overflow-hidden bg-[#FAF7F0] border-2 border-[#FFFFFF] shadow-sm flex items-center justify-center">
              {!imgFailed ? (
                <img
                  src={ASSETS.mascotShivam}
                  alt="Fox and owl friends reading together"
                  referrerPolicy="no-referrer"
                  onError={() => setImgFailed(true)}
                  className="w-full h-full object-cover"
                />
              ) : (
                <BuddyIcon id={buddy} className="w-24 h-24" />
              )}
            </div>
            <p className="mt-4 font-display text-lg font-semibold text-[#1E293B]">
              {isReturning ? 'Welcome back!' : 'Hello, friend!'}
            </p>
            <p className="mt-1 text-sm font-semibold text-[#526072]">
              Ages 3–16 · Bike · Arcade · Poems
            </p>
            {stars > 0 && (
              <div className="mt-3 flex items-center gap-1.5 text-sm font-bold text-[#B45309]">
                <StarIcon className="w-4 h-4" />
                <span className="tabular-nums">{stars} {stars === 1 ? 'star' : 'stars'} saved</span>
              </div>
            )}
          </div>

          {/* Right interactive popup content */}
          <div className="md:col-span-7 p-6 sm:p-8 flex flex-col justify-between">
            <div>
              <h1
                id="welcome-popup-title"
                className="font-display text-3xl sm:text-4xl font-bold text-[#1E293B] tracking-tight text-balance"
              >
                Play with <span className="text-[#15803D]">Shivam</span>
              </h1>
              <p className="mt-2 text-sm sm:text-base font-medium text-[#526072] leading-relaxed">
                Race the Turbo Bike, play classic arcade games, solve level-smart quizzes, and hear warm poems.
              </p>

              {/* Child name input */}
              <div className="mt-5">
                <label htmlFor="player-name-input" className="block text-sm font-bold text-[#1E293B] mb-1.5">
                  Your name
                </label>
                <input
                  id="player-name-input"
                  type="text"
                  maxLength={24}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Little Explorer"
                  className="w-full h-11 px-4 rounded-xl bg-white border-2 border-[#E5DCCB] text-[#1E293B] font-bold text-base focus:outline-none focus:border-[#15803D] transition-colors"
                />
              </div>

              {/* Buddy picker */}
              <div className="mt-4">
                <span className="block text-sm font-bold text-[#1E293B] mb-1.5">
                  Choose your buddy
                </span>
                <div className="grid grid-cols-5 gap-2">
                  {BUDDIES.map((b) => {
                    const selected = b.id === buddy;
                    return (
                      <button
                        key={b.id}
                        type="button"
                        onClick={() => setBuddy(b.id)}
                        aria-label={`Choose ${b.label} buddy`}
                        aria-pressed={selected}
                        className={`flex flex-col items-center justify-center p-2 rounded-xl border-2 transition-transform cursor-pointer ${
                          selected
                            ? 'bg-[#ECFDF3] border-[#15803D] scale-105'
                            : 'bg-white border-[#E5DCCB] hover:border-[#B6AC9A]'
                        }`}
                      >
                        <BuddyIcon id={b.id} className="w-8 h-8" />
                        <span className="mt-1 text-[11px] font-bold text-[#1E293B] whitespace-nowrap">
                          {b.label}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Age Level (Ages 3–16) */}
              <div className="mt-4">
                <span className="block text-sm font-bold text-[#1E293B] mb-1.5">
                  Pick your age level
                </span>
                <div className="grid grid-cols-2 gap-2">
                  {AGE_LEVELS.map((opt) => {
                    const selected = level === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setLevel(opt.id)}
                        aria-pressed={selected}
                        className={`py-2 px-3 rounded-xl border-2 text-left transition-colors cursor-pointer ${
                          selected
                            ? `${opt.accentBg} ${opt.accentBorder} text-[#1E293B]`
                            : 'bg-white border-[#E5DCCB] text-[#526072] hover:border-[#B6AC9A]'
                        }`}
                      >
                        <div className="font-display font-semibold text-sm text-[#1E293B] truncate">
                          {opt.label}
                        </div>
                        <div className="text-xs font-semibold text-[#526072]">{opt.ages}</div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <button
              type="button"
              data-start="true"
              onClick={handleSubmit}
              className="mt-6 w-full h-13 rounded-2xl bg-[#15803D] hover:bg-[#166534] text-white font-display text-xl font-semibold btn-tactile btn-tactile-green cursor-pointer whitespace-nowrap"
            >
              Play Now
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
