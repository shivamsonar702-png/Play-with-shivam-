import { useEffect, useState } from 'react';
import { ASSETS, LOADING_MESSAGES } from '../data/content';
import { StarIcon } from './StoryIcons';

interface LoadingScreenProps {
  onComplete: () => void;
}

export function LoadingScreen({ onComplete }: LoadingScreenProps) {
  const [progress, setProgress] = useState(12);
  const [messageIndex, setMessageIndex] = useState(0);
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    const start = performance.now();
    const duration = 1900;
    let rafId = 0;

    const tick = (now: number) => {
      const elapsed = now - start;
      const ratio = Math.min(1, elapsed / duration);
      // Smooth ease-out curve
      const eased = 1 - Math.pow(1 - ratio, 2.2);
      const pct = Math.max(12, Math.round(eased * 100));
      setProgress(pct);
      setMessageIndex(Math.min(LOADING_MESSAGES.length - 1, Math.floor(ratio * LOADING_MESSAGES.length)));
      if (ratio >= 1) {
        onComplete();
      } else {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [onComplete]);

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#FAF7F0] px-6 overflow-hidden select-none"
      role="status"
      aria-live="polite"
      aria-label="Loading Play with Shivam"
    >
      {/* Gentle drifting storybook clouds */}
      <svg
        className="pointer-events-none absolute top-10 left-[8%] w-32 text-[#F3EDE0] animate-float-slow"
        viewBox="0 0 120 56"
        aria-hidden="true"
      >
        <ellipse cx="42" cy="36" rx="34" ry="18" fill="currentColor" />
        <ellipse cx="74" cy="28" rx="28" ry="20" fill="currentColor" />
        <ellipse cx="94" cy="38" rx="22" ry="14" fill="currentColor" />
      </svg>
      <svg
        className="pointer-events-none absolute top-20 right-[10%] w-28 text-[#E0F2FE] animate-float-gentle"
        viewBox="0 0 120 56"
        aria-hidden="true"
      >
        <ellipse cx="42" cy="36" rx="34" ry="18" fill="currentColor" />
        <ellipse cx="74" cy="28" rx="28" ry="20" fill="currentColor" />
      </svg>
      <svg
        className="pointer-events-none absolute bottom-12 left-[14%] w-10 animate-float-gentle"
        viewBox="0 0 24 24"
        aria-hidden="true"
      >
        <path d="M12 2.4l2.85 5.77 6.37.93-4.61 4.49 1.09 6.35L12 16.94l-5.7 3 1.09-6.35-4.61-4.49 6.37-.93L12 2.4z" fill="#FDE68A" />
      </svg>
      <svg
        className="pointer-events-none absolute bottom-16 right-[16%] w-8 animate-bounce-hop"
        viewBox="0 0 24 24"
        aria-hidden="true"
      >
        <path d="M12 2.4l2.85 5.77 6.37.93-4.61 4.49 1.09 6.35L12 16.94l-5.7 3 1.09-6.35-4.61-4.49 6.37-.93L12 2.4z" fill="#BBF7D0" />
      </svg>

      {/* Main focal loader card */}
      <div className="relative flex flex-col items-center max-w-md w-full animate-pop-in">
        {/* Bouncing mascot circle */}
        <div className="relative mb-6 w-44 h-44 rounded-full bg-[#FEF3C7] border-4 border-[#FFFFFF] shadow-lg overflow-hidden animate-bounce-hop flex items-center justify-center">
          {!imgFailed ? (
            <img
              src={ASSETS.mascotShivam}
              alt="Play with Shivam friendly fox and owl reading"
              referrerPolicy="no-referrer"
              onError={() => setImgFailed(true)}
              className="w-full h-full object-cover"
            />
          ) : (
            <StarIcon className="w-20 h-20" />
          )}
        </div>

        {/* Title Lockup */}
        <h1 className="font-display text-4xl sm:text-5xl font-bold text-[#1E293B] tracking-tight text-center text-balance mb-2">
          Play with <span className="text-[#15803D]">Shivam</span>
        </h1>
        <p className="text-base font-semibold text-[#526072] mb-7 text-center">
          Poems, games, and joyful learning
        </p>

        {/* Custom tactile progress bar */}
        <div className="w-full max-w-xs h-5 rounded-full bg-[#E5DCCB] p-1 overflow-hidden shadow-inner relative">
          <div
            className="h-full rounded-full bg-[#15803D] relative overflow-hidden transition-[width] duration-150 ease-out"
            style={{ width: `${progress}%` }}
          >
            <div className="absolute inset-0 w-1/3 bg-white/30 animate-shimmer-bar rounded-full" />
          </div>
        </div>

        <div className="mt-4 flex items-center justify-between w-full max-w-xs text-sm font-bold text-[#526072]">
          <span className="truncate pr-2">{LOADING_MESSAGES[messageIndex]}</span>
          <span className="tabular-nums text-[#15803D] shrink-0">{progress}%</span>
        </div>

        <button
          type="button"
          onClick={onComplete}
          className="mt-8 text-xs font-bold text-[#526072] underline underline-offset-4 hover:text-[#1E293B] transition-colors cursor-pointer"
        >
          Skip loading
        </button>
      </div>
    </div>
  );
}
