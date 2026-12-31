// Natural server-backed Gemini TTS narration + volume-controlled Web Audio API chimes

export type StoryVoiceId = 'Kore' | 'Zephyr' | 'Puck';

export interface StoryVoiceOption {
  id: StoryVoiceId;
  label: string;
  description: string;
}

export const STORY_VOICES: StoryVoiceOption[] = [
  { id: 'Kore', label: 'Warm Teacher', description: 'Soft, clear & caring' },
  { id: 'Zephyr', label: 'Gentle Storyteller', description: 'Calm bedtime tone' },
  { id: 'Puck', label: 'Cheerful Friend', description: 'Bright & playful' },
];

export interface SpeakOptions {
  slow?: boolean;
  language?: 'en-US' | 'en-IN' | 'hi-IN';
  kind?: 'poem' | 'word';
  onStart?: () => void;
  onEnd?: () => void;
  onError?: (message: string) => void;
}

interface AudioPreferences {
  volume: number;
  muted: boolean;
  voice: StoryVoiceId;
}

const AUDIO_PREFS_KEY = 'play_with_shivam_audio_v1';

function clampVolume(v: number): number {
  if (!Number.isFinite(v)) return 0.72;
  return Math.max(0, Math.min(1, v));
}

function loadAudioPrefs(): AudioPreferences {
  const defaults: AudioPreferences = { volume: 0.72, muted: false, voice: 'Kore' };
  if (typeof window === 'undefined') return defaults;
  try {
    const raw = window.localStorage.getItem(AUDIO_PREFS_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw) as Partial<AudioPreferences>;
    const validVoices = new Set<StoryVoiceId>(['Kore', 'Zephyr', 'Puck']);
    return {
      volume: typeof parsed.volume === 'number' ? clampVolume(parsed.volume) : defaults.volume,
      muted: Boolean(parsed.muted),
      voice: parsed.voice && validVoices.has(parsed.voice) ? parsed.voice : defaults.voice,
    };
  } catch {
    return defaults;
  }
}

function saveAudioPrefs(prefs: AudioPreferences): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(AUDIO_PREFS_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore storage errors
  }
}

class PlayAudioEngine {
  private ctx: AudioContext | null = null;
  private prefs: AudioPreferences = loadAudioPrefs();
  private currentAudio: HTMLAudioElement | null = null;
  private currentAbort: AbortController | null = null;
  private blobUrlCache = new Map<string, string>();
  private speakId = 0;

  public getVolume(): number {
    return this.prefs.volume;
  }

  public isMuted(): boolean {
    return this.prefs.muted || this.prefs.volume <= 0.001;
  }

  public getVoice(): StoryVoiceId {
    return this.prefs.voice;
  }

  public setVolume(volume: number): number {
    const next = clampVolume(volume);
    this.prefs.volume = next;
    if (next > 0.001 && this.prefs.muted) {
      this.prefs.muted = false;
    }
    if (this.currentAudio) {
      this.currentAudio.volume = this.prefs.muted ? 0 : next;
    }
    saveAudioPrefs(this.prefs);
    return next;
  }

  public setVoice(voice: StoryVoiceId): void {
    this.prefs.voice = voice;
    saveAudioPrefs(this.prefs);
  }

  public setMuted(muted: boolean): void {
    this.prefs.muted = muted;
    if (this.currentAudio) {
      this.currentAudio.volume = muted ? 0 : this.prefs.volume;
    }
    if (muted) {
      this.stopSpeaking();
    }
    saveAudioPrefs(this.prefs);
  }

  public toggleMuted(): boolean {
    const nextMuted = !this.prefs.muted;
    if (!nextMuted && this.prefs.volume <= 0.001) {
      this.prefs.volume = 0.65;
    }
    this.setMuted(nextMuted);
    return this.prefs.muted;
  }

  private getEffectiveGain(): number {
    return this.prefs.muted ? 0 : this.prefs.volume;
  }

  private getContext(): AudioContext | null {
    if (typeof window === 'undefined' || this.isMuted()) return null;
    try {
      if (!this.ctx) {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (!AudioCtx) return null;
        this.ctx = new AudioCtx();
      }
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
      return this.ctx;
    } catch {
      return null;
    }
  }

  public playTone(
    freq: number,
    duration = 0.14,
    type: OscillatorType = 'triangle',
    baseVolume = 0.12
  ): void {
    const effective = baseVolume * this.getEffectiveGain();
    if (effective <= 0.0005) return;
    const ctx = this.getContext();
    if (!ctx) return;
    try {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(effective, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + duration + 0.02);
    } catch {
      // Ignore audio errors
    }
  }

  public playTap(): void {
    this.playTone(520 + (Math.random() - 0.5) * 35, 0.075, 'sine', 0.085);
  }

  public playSuccess(): void {
    const notes = [523.25, 659.25, 783.99];
    notes.forEach((n, i) => {
      window.setTimeout(() => this.playTone(n, 0.18, 'triangle', 0.11), i * 85);
    });
  }

  public playFanfare(): void {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, i) => {
      window.setTimeout(() => this.playTone(n, 0.28, 'triangle', 0.12), i * 100);
    });
  }

  public playGentleOops(): void {
    this.playTone(280, 0.18, 'sine', 0.09);
    window.setTimeout(() => this.playTone(220, 0.22, 'sine', 0.07), 95);
  }

  public playStarCatch(): void {
    const freq = 660 + Math.random() * 140;
    this.playTone(freq, 0.12, 'triangle', 0.11);
    window.setTimeout(() => this.playTone(freq * 1.25, 0.14, 'sine', 0.085), 50);
  }

  public playPoemLineChime(lineIndex: number): void {
    const pentatonic = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5];
    this.playTone(pentatonic[lineIndex % pentatonic.length], 0.2, 'sine', 0.06);
  }

  public stopSpeaking(): void {
    this.speakId += 1;
    if (this.currentAbort) {
      this.currentAbort.abort();
      this.currentAbort = null;
    }
    if (this.currentAudio) {
      this.currentAudio.pause();
      this.currentAudio.src = '';
      this.currentAudio = null;
    }
  }

  public async speakText(text: string, options: SpeakOptions = {}): Promise<void> {
    const clean = text.trim();
    if (!clean) {
      options.onEnd?.();
      return;
    }

    if (this.isMuted()) {
      options.onStart?.();
      window.setTimeout(() => options.onEnd?.(), Math.max(900, clean.length * 42));
      return;
    }

    this.stopSpeaking();
    const myId = this.speakId;
    const slow = Boolean(options.slow);
    const language = options.language ?? 'en-US';
    const kind = options.kind ?? 'poem';
    const voice = this.prefs.voice;
    const cacheKey = `${voice}|${language}|${kind}|${slow ? 'slow' : 'normal'}|${clean}`;

    try {
      let url = this.blobUrlCache.get(cacheKey);
      if (!url) {
        const controller = new AbortController();
        this.currentAbort = controller;

        const response = await fetch('/api/tts', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            text: clean,
            voice,
            language,
            slow,
            kind,
          }),
          signal: controller.signal,
        });

        if (myId !== this.speakId) return;

        if (!response.ok) {
          let message = 'Unable to play natural voice right now.';
          try {
            const errJson = (await response.json()) as { error?: string };
            if (errJson.error) message = errJson.error;
          } catch {
            // Keep default message
          }
          options.onError?.(message);
          options.onEnd?.();
          return;
        }

        const blob = await response.blob();
        if (myId !== this.speakId) return;
        url = URL.createObjectURL(blob);
        this.blobUrlCache.set(cacheKey, url);
        this.currentAbort = null;
      }

      if (myId !== this.speakId) return;

      const audio = new Audio(url);
      audio.volume = this.getEffectiveGain();
      this.currentAudio = audio;

      let finished = false;
      const done = () => {
        if (finished) return;
        finished = true;
        if (this.currentAudio === audio) {
          this.currentAudio = null;
        }
        if (myId === this.speakId) {
          options.onEnd?.();
        }
      };

      audio.addEventListener('ended', done, { once: true });
      audio.addEventListener('error', () => {
        options.onError?.('Could not play audio clip. Try adjusting volume or tapping again.');
        done();
      }, { once: true });

      options.onStart?.();
      await audio.play();
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') return;
      if (myId !== this.speakId) return;
      options.onError?.('Could not load natural voice right now. Please try again.');
      options.onEnd?.();
    }
  }
}

export const playAudio = new PlayAudioEngine();
