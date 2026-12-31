import { ArrowLeft } from 'lucide-react';
import { STICKERS } from '../data/content';
import { PlayerProgress } from '../types';
import { StickerEmblem } from './StoryIcons';

interface StickerAlbumProps {
  progress: PlayerProgress;
  onBack: () => void;
}

export function StickerAlbum({ progress, onBack }: StickerAlbumProps) {
  const unlockedSet = new Set(progress.unlockedStickers);

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-6 sm:py-8">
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
          {progress.unlockedStickers.length} of {STICKERS.length} stickers unlocked
        </div>
      </div>

      <section className="bg-white rounded-3xl border-2 border-[#E5DCCB] p-6 sm:p-8 shadow-sm">
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#1E293B]">
          {progress.childName}&apos;s Sticker Album
        </h1>
        <p className="mt-1 text-base font-medium text-[#526072]">
          Play poems, counting games, spelling blocks, and train puzzles to unlock every badge.
        </p>

        <div className="mt-7 grid grid-cols-2 sm:grid-cols-4 gap-4">
          {STICKERS.map((sticker) => {
            const unlocked = unlockedSet.has(sticker.id);
            return (
              <div
                key={sticker.id}
                className={`rounded-2xl border-2 p-4 flex flex-col items-center text-center transition-colors ${
                  unlocked
                    ? 'bg-[#FAF7F0] border-[#FDE68A]'
                    : 'bg-[#F8FAFC] border-[#E2E8F0]'
                }`}
              >
                <StickerEmblem id={sticker.id} accent={sticker.accent} unlocked={unlocked} />
                <div className="mt-3 font-display text-base font-bold text-[#1E293B]">
                  {sticker.title}
                </div>
                <div className="mt-0.5 text-xs font-semibold text-[#526072]">
                  {unlocked ? 'Unlocked' : sticker.requirement}
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
