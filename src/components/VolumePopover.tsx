import { useEffect, useRef, useState } from 'react';
import { Play, Volume1, Volume2, VolumeX } from 'lucide-react';
import { playAudio, STORY_VOICES, StoryVoiceId } from '../utils/audio';

interface VolumePopoverProps {
  volume: number;
  isMuted: boolean;
  voice: StoryVoiceId;
  onVolumeChange: (nextVolume: number) => void;
  onToggleMute: () => void;
  onVoiceChange: (nextVoice: StoryVoiceId) => void;
}

export function VolumePopover({
  volume,
  isMuted,
  voice,
  onVolumeChange,
  onToggleMute,
  onVoiceChange,
}: VolumePopoverProps) {
  const [open, setOpen] = useState(false);
  const [testing, setTesting] = useState(false);
  const [testError, setTestError] = useState<string | null>(null);
  const wrapRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('mousedown', onPointerDown);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('mousedown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  const effectivePercent = isMuted ? 0 : Math.round(volume * 100);
  const Icon = isMuted || effectivePercent === 0 ? VolumeX : effectivePercent < 55 ? Volume1 : Volume2;

  const handleTestVoice = () => {
    setTestError(null);
    setTesting(true);
    void playAudio.speakText('Hello friend! Let us read a poem together.', {
      kind: 'poem',
      slow: false,
      onEnd: () => setTesting(false),
      onError: (msg) => {
        setTestError(msg);
        setTesting(false);
      },
    });
  };

  return (
    <div ref={wrapRef} className="relative">
      <button
        type="button"
        onClick={() => {
          playAudio.playTap();
          setOpen((o) => !o);
        }}
        aria-expanded={open}
        aria-haspopup="dialog"
        aria-label={`Sound and voice settings, volume ${effectivePercent}%`}
        className="h-9 px-2.5 rounded-xl bg-white border border-[#E5DCCB] flex items-center gap-1.5 text-[#1E293B] hover:border-[#B6AC9A] cursor-pointer text-xs font-bold tabular-nums"
      >
        <Icon className="w-4 h-4" />
        <span className="hidden sm:inline">{effectivePercent}%</span>
      </button>

      {open && (
        <div
          role="dialog"
          aria-label="Sound and voice settings"
          className="absolute right-0 mt-2 w-72 rounded-2xl bg-[#FAF7F0] border-2 border-[#E5DCCB] shadow-xl p-4 z-50 animate-pop-in"
        >
          <div className="flex items-center justify-between mb-2">
            <label htmlFor="global-volume-slider" className="font-display text-base font-bold text-[#1E293B]">
              Volume
            </label>
            <div className="flex items-center gap-2">
              <span className="text-sm font-bold text-[#15803D] tabular-nums">{effectivePercent}%</span>
              <button
                type="button"
                onClick={onToggleMute}
                aria-label={isMuted ? 'Unmute sound' : 'Mute sound'}
                className="px-2.5 py-1 rounded-lg bg-white border border-[#E5DCCB] text-xs font-bold text-[#1E293B] hover:border-[#B6AC9A] cursor-pointer"
              >
                {isMuted ? 'Unmute' : 'Mute'}
              </button>
            </div>
          </div>

          <input
            id="global-volume-slider"
            type="range"
            min={0}
            max={100}
            step={1}
            value={effectivePercent}
            onChange={(e) => onVolumeChange(Number(e.target.value) / 100)}
            className="w-full accent-[#15803D] cursor-pointer h-2.5 rounded-full"
          />

          <div className="mt-4 pt-3 border-t border-[#E5DCCB]">
            <div className="font-display text-sm font-bold text-[#1E293B] mb-2">Storyteller Voice</div>
            <div className="space-y-1.5">
              {STORY_VOICES.map((option) => {
                const selected = option.id === voice;
                return (
                  <button
                    key={option.id}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => {
                      playAudio.playTap();
                      onVoiceChange(option.id);
                    }}
                    className={`w-full text-left px-3 py-2 rounded-xl border-2 transition-colors cursor-pointer ${
                      selected
                        ? 'bg-[#ECFDF3] border-[#15803D]'
                        : 'bg-white border-[#E5DCCB] hover:border-[#B6AC9A]'
                    }`}
                  >
                    <div className="text-sm font-bold text-[#1E293B]">{option.label}</div>
                    <div className="text-xs font-semibold text-[#526072]">{option.description}</div>
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={handleTestVoice}
              disabled={testing}
              className="mt-3 w-full inline-flex items-center justify-center gap-1.5 py-2 rounded-xl bg-[#15803D] hover:bg-[#166534] disabled:opacity-60 text-white text-sm font-display font-semibold cursor-pointer btn-tactile btn-tactile-green"
            >
              <Play className="w-4 h-4" />
              {testing ? 'Speaking…' : 'Hear Voice'}
            </button>

            {testError && (
              <p className="mt-2 text-xs font-bold text-[#BE123C] leading-snug">{testError}</p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
