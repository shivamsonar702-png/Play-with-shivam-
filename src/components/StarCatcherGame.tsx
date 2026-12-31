import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowLeft, Pause, Play, RotateCcw, Volume2, VolumeX } from 'lucide-react';
import { AgeLevel, FallingItem } from '../types';
import { playAudio } from '../utils/audio';
import {
  calculateStarCatcherScore,
  checkBasketCatch,
  clamp,
  getStarCatcherRound,
  spawnFallingItem,
} from '../utils/gameLogic';
import { StarIcon } from './StoryIcons';

interface StarCatcherGameProps {
  level: AgeLevel;
  bestScore: number;
  isMuted: boolean;
  onToggleMute: () => void;
  onBack: () => void;
  onFinishRun: (score: number) => void;
}

type GamePhase = 'title' | 'playing' | 'paused' | 'gameover';

interface Particle {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
}

const PARTICLE_POOL_SIZE = 48;
const MAX_LIVES = 3;

export function StarCatcherGame({
  level,
  bestScore,
  isMuted,
  onToggleMute,
  onBack,
  onFinishRun,
}: StarCatcherGameProps) {
  const [phase, setPhase] = useState<GamePhase>('title');
  const [score, setScore] = useState(0);
  const [lives, setLives] = useState(MAX_LIVES);
  const [streak, setStreak] = useState(0);
  const [roundIdx, setRoundIdx] = useState(0);
  const [feedback, setFeedback] = useState<string>('');
  const [finalScore, setFinalScore] = useState(0);
  const [bestSnapshot, setBestSnapshot] = useState(bestScore);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const phaseRef = useRef<GamePhase>('title');
  const onFinishRef = useRef(onFinishRun);
  onFinishRef.current = onFinishRun;

  // Mutable simulation state (decoupled from React 60Hz reconciliation)
  const simRef = useRef({
    width: 720,
    height: 440,
    basketX: 360,
    basketWidth: 108,
    basketHeight: 50,
    basketSquash: 0,
    keys: new Set<string>(),
    pointerTargetX: null as number | null,
    items: [] as FallingItem[],
    nextId: 1,
    spawnTimer: 0.6,
    elapsed: 0,
    hitstop: 0,
    shake: 0,
    score: 0,
    lives: MAX_LIVES,
    streak: 0,
    roundIdx: 0,
    catchesThisRound: 0,
    particles: Array.from({ length: PARTICLE_POOL_SIZE }, (): Particle => ({
      active: false,
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      life: 0,
      maxLife: 0.5,
      size: 6,
      color: '#F59E0B',
    })),
  });

  useEffect(() => {
    setBestSnapshot((prev) => Math.max(prev, bestScore));
  }, [bestScore]);

  useEffect(() => {
    phaseRef.current = phase;
    document.body.dataset.state = phase === 'gameover' ? 'gameover' : phase;
    return () => {
      document.body.dataset.state = 'playing';
    };
  }, [phase]);

  const spawnBurst = useCallback((x: number, y: number, color: string, count: number) => {
    const pool = simRef.current.particles;
    let spawned = 0;
    for (let i = 0; i < pool.length && spawned < count; i++) {
      const p = pool[i];
      if (!p.active) {
        const angle = (Math.PI * 2 * spawned) / count + Math.random() * 0.4;
        const speed = 70 + Math.random() * 140;
        p.active = true;
        p.x = x;
        p.y = y;
        p.vx = Math.cos(angle) * speed;
        p.vy = Math.sin(angle) * speed - 40;
        p.maxLife = 0.42 + Math.random() * 0.25;
        p.life = p.maxLife;
        p.size = 5 + Math.random() * 5;
        p.color = color;
        spawned++;
      }
    }
  }, []);

  const startGame = useCallback(() => {
    const sim = simRef.current;
    sim.items = [];
    sim.score = 0;
    sim.lives = MAX_LIVES;
    sim.streak = 0;
    sim.roundIdx = 0;
    sim.catchesThisRound = 0;
    sim.elapsed = 0;
    sim.spawnTimer = 0.35;
    sim.hitstop = 0;
    sim.shake = 0;
    sim.basketX = sim.width / 2;
    sim.pointerTargetX = null;
    sim.keys.clear();
    sim.particles.forEach((p) => {
      p.active = false;
    });
    setScore(0);
    setLives(MAX_LIVES);
    setStreak(0);
    setRoundIdx(0);
    setFeedback('');
    setPhase('playing');
    playAudio.playTap();
    canvasRef.current?.focus();
  }, []);

  const togglePause = useCallback(() => {
    setPhase((prev) => {
      if (prev === 'playing') return 'paused';
      if (prev === 'paused') return 'playing';
      return prev;
    });
  }, []);

  // Keyboard bindings
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (['ArrowLeft', 'ArrowRight', 'a', 'd', 'A', 'D'].includes(e.key)) {
        simRef.current.keys.add(e.key.toLowerCase());
        simRef.current.pointerTargetX = null;
      }
      if (phaseRef.current === 'title' && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
        startGame();
      } else if (phaseRef.current === 'playing' && (e.key === 'p' || e.key === 'P' || e.key === 'Escape')) {
        e.preventDefault();
        togglePause();
      } else if (phaseRef.current === 'paused' && (e.key === 'p' || e.key === 'P' || e.key === 'Escape')) {
        e.preventDefault();
        togglePause();
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      simRef.current.keys.delete(e.key.toLowerCase());
    };
    const clearKeys = () => {
      simRef.current.keys.clear();
      simRef.current.pointerTargetX = null;
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', clearKeys);
    document.addEventListener('visibilitychange', clearKeys);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', clearKeys);
      document.removeEventListener('visibilitychange', clearKeys);
    };
  }, [startGame, togglePause]);

  // Canvas resize + main 60fps loop
  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const resize = () => {
      const rect = container.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.max(300, Math.round(rect.width));
      const h = Math.max(360, Math.round(rect.height));
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      const ctx = canvas.getContext('2d');
      ctx?.setTransform(dpr, 0, 0, dpr, 0, 0);
      simRef.current.width = w;
      simRef.current.height = h;
      simRef.current.basketX = clamp(simRef.current.basketX, 60, w - 60);
    };

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(container);

    const ctx = canvas.getContext('2d');
    if (!ctx) return () => ro.disconnect();

    let rafId = 0;
    let lastTime = performance.now();

    const drawStarShape = (cx: number, cy: number, outerR: number, innerR: number, fill: string, stroke: string) => {
      ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const angle = -Math.PI / 2 + (i * Math.PI) / 5;
        const r = i % 2 === 0 ? outerR : innerR;
        const x = cx + Math.cos(angle) * r;
        const y = cy + Math.sin(angle) * r;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.closePath();
      ctx.fillStyle = fill;
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = stroke;
      ctx.stroke();
    };

    const drawFrame = (now: number) => {
      const rawDt = (now - lastTime) / 1000;
      lastTime = now;
      const dt = Math.min(Math.max(rawDt, 0), 0.05);
      const sim = simRef.current;
      const isActive = phaseRef.current === 'playing';

      if (isActive) {
        if (sim.hitstop > 0) {
          sim.hitstop = Math.max(0, sim.hitstop - dt);
        } else {
          sim.elapsed += dt;
          const speed = 380;
          if (sim.keys.has('arrowleft') || sim.keys.has('a')) {
            sim.basketX -= speed * dt;
          }
          if (sim.keys.has('arrowright') || sim.keys.has('d')) {
            sim.basketX += speed * dt;
          }
          if (sim.pointerTargetX !== null) {
            const diff = sim.pointerTargetX - sim.basketX;
            sim.basketX += diff * Math.min(1, dt * 14);
          }
          sim.basketX = clamp(sim.basketX, sim.basketWidth * 0.5 + 8, sim.width - sim.basketWidth * 0.5 - 8);

          // Spawn items
          sim.spawnTimer -= dt;
          if (sim.spawnTimer <= 0) {
            const round = getStarCatcherRound(level, sim.roundIdx);
            const item = spawnFallingItem(sim.nextId++, sim.width, round, sim.elapsed);
            sim.items.push(item);
            sim.spawnTimer = Math.max(0.75, 1.35 - Math.min(sim.elapsed / 90, 0.45));
          }

          const basketY = sim.height - 54;
          const nextItems: FallingItem[] = [];
          for (const item of sim.items) {
            item.y += item.speed * dt;
            item.rotation += item.rotSpeed * dt;

            if (
              checkBasketCatch(item, {
                x: sim.basketX,
                y: basketY,
                width: sim.basketWidth,
                height: sim.basketHeight,
              })
            ) {
              if (item.kind === 'number' && item.matchesTarget) {
                const res = calculateStarCatcherScore(sim.score, sim.streak, true);
                sim.score = res.score;
                sim.streak = res.streak;
                sim.catchesThisRound += 1;
                sim.basketSquash = 0.24;
                sim.hitstop = 0.03;
                spawnBurst(item.x, item.y, item.color, 12);
                playAudio.playStarCatch();
                setScore(sim.score);
                setStreak(sim.streak);
                setFeedback(res.streak >= 3 ? `+${res.delta} Streak!` : `+${res.delta}`);

                if (sim.catchesThisRound >= 5) {
                  sim.catchesThisRound = 0;
                  sim.roundIdx += 1;
                  setRoundIdx(sim.roundIdx);
                  playAudio.playSuccess();
                  const nextR = getStarCatcherRound(level, sim.roundIdx);
                  setFeedback(`New goal: ${nextR.targetLabel}!`);
                }
              } else {
                const res = calculateStarCatcherScore(sim.score, sim.streak, false);
                sim.streak = res.streak;
                sim.lives -= 1;
                sim.shake = 1;
                sim.hitstop = 0.045;
                spawnBurst(item.x, item.y, '#64748B', 10);
                playAudio.playGentleOops();
                setStreak(0);
                setLives(sim.lives);
                setFeedback(item.kind === 'cloud' ? 'Watch out for clouds!' : `Oops! Not ${item.value}`);

                if (sim.lives <= 0) {
                  setFinalScore(sim.score);
                  setBestSnapshot((prev) => Math.max(prev, sim.score));
                  onFinishRef.current(sim.score);
                  setPhase('gameover');
                }
              }
              continue;
            }

            if (item.y < sim.height + 50) {
              nextItems.push(item);
            }
          }
          sim.items = nextItems;
        }
      }

      // Decay juice
      sim.basketSquash = Math.max(0, sim.basketSquash - dt * 1.4);
      sim.shake = Math.max(0, sim.shake - dt * 3.5);

      // Update pooled particles
      for (const p of sim.particles) {
        if (!p.active) continue;
        p.life -= dt;
        if (p.life <= 0) {
          p.active = false;
          continue;
        }
        p.vy += 260 * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
      }

      // Draw sky backdrop
      ctx.save();
      if (sim.shake > 0) {
        const mag = sim.shake * sim.shake * 7;
        ctx.translate((Math.random() - 0.5) * mag, (Math.random() - 0.5) * mag);
      }

      const skyGrad = ctx.createLinearGradient(0, 0, 0, sim.height);
      skyGrad.addColorStop(0, '#BAE6FD');
      skyGrad.addColorStop(0.68, '#E0F2FE');
      skyGrad.addColorStop(1, '#FEF9C3');
      ctx.fillStyle = skyGrad;
      ctx.fillRect(0, 0, sim.width, sim.height);

      // Fluffy ambient clouds
      const drift = (now * 0.012) % (sim.width + 180);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
      const drawCloud = (cx: number, cy: number, scale: number) => {
        ctx.beginPath();
        ctx.arc(cx, cy, 24 * scale, 0, Math.PI * 2);
        ctx.arc(cx + 22 * scale, cy - 10 * scale, 20 * scale, 0, Math.PI * 2);
        ctx.arc(cx + 46 * scale, cy, 22 * scale, 0, Math.PI * 2);
        ctx.fill();
      };
      drawCloud((drift - 90 + sim.width) % (sim.width + 180) - 90, 62, 0.9);
      drawCloud(((drift * 0.65) + 260) % (sim.width + 180) - 90, 118, 0.72);

      // Rolling meadow hills
      ctx.fillStyle = '#86EFAC';
      ctx.beginPath();
      ctx.moveTo(0, sim.height - 62);
      ctx.quadraticCurveTo(sim.width * 0.28, sim.height - 96, sim.width * 0.56, sim.height - 64);
      ctx.quadraticCurveTo(sim.width * 0.82, sim.height - 38, sim.width, sim.height - 72);
      ctx.lineTo(sim.width, sim.height);
      ctx.lineTo(0, sim.height);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#22C55E';
      ctx.fillRect(0, sim.height - 36, sim.width, 36);

      // Falling items
      for (const item of sim.items) {
        ctx.save();
        ctx.translate(item.x, item.y);
        ctx.rotate(item.rotation);
        if (item.kind === 'cloud') {
          ctx.fillStyle = '#64748B';
          ctx.strokeStyle = '#334155';
          ctx.lineWidth = 6;
          const puffs: [number, number, number][] = [
            [-10, 4, 15],
            [8, -4, 17],
            [20, 6, 13],
          ];
          puffs.forEach(([px, py, pr]) => {
            ctx.beginPath();
            ctx.arc(px, py, pr, 0, Math.PI * 2);
            ctx.stroke();
          });
          puffs.forEach(([px, py, pr]) => {
            ctx.beginPath();
            ctx.arc(px, py, pr, 0, Math.PI * 2);
            ctx.fill();
          });
          // Sleepy eyes
          ctx.strokeStyle = '#F8FAFC';
          ctx.lineWidth = 2.5;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(-4, 2);
          ctx.lineTo(2, 2);
          ctx.moveTo(10, 2);
          ctx.lineTo(16, 2);
          ctx.stroke();
          ctx.lineCap = 'butt';
        } else {
          drawStarShape(0, 0, item.radius + 3, item.radius * 0.58, item.color, '#78350F');
          ctx.rotate(-item.rotation);
          ctx.font = '700 22px Fredoka, sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillStyle = '#FFFFFF';
          ctx.strokeStyle = 'rgba(30,41,59,0.55)';
          ctx.lineWidth = 4;
          ctx.strokeText(String(item.value), 0, 1);
          ctx.fillText(String(item.value), 0, 1);
        }
        ctx.restore();
      }

      // Basket
      const by = sim.height - 54;
      const sx = 1 + sim.basketSquash * 0.8;
      const sy = 1 - sim.basketSquash * 0.6;
      ctx.save();
      ctx.translate(sim.basketX, by);
      ctx.scale(sx, sy);
      // Handle
      ctx.strokeStyle = '#92400E';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.arc(0, -10, 34, Math.PI, 0, false);
      ctx.stroke();
      // Woven basket body
      ctx.fillStyle = '#F59E0B';
      ctx.strokeStyle = '#78350F';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(-sim.basketWidth / 2, -12);
      ctx.lineTo(sim.basketWidth / 2, -12);
      ctx.lineTo(sim.basketWidth / 2 - 14, 24);
      ctx.lineTo(-sim.basketWidth / 2 + 14, 24);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Weave stripes
      ctx.strokeStyle = '#B45309';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(-44, 0);
      ctx.lineTo(44, 0);
      ctx.moveTo(-38, 12);
      ctx.lineTo(38, 12);
      ctx.stroke();
      ctx.restore();

      // Particles
      for (const p of sim.particles) {
        if (!p.active) continue;
        const alpha = clamp(p.life / p.maxLife, 0, 1);
        ctx.globalAlpha = alpha;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * alpha, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      ctx.restore();

      rafId = window.requestAnimationFrame(drawFrame);
    };

    rafId = window.requestAnimationFrame(drawFrame);
    return () => {
      window.cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, [level, spawnBurst]);

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (phase !== 'playing') return;
    const rect = e.currentTarget.getBoundingClientRect();
    simRef.current.pointerTargetX = e.clientX - rect.left;
  };

  const currentRound = getStarCatcherRound(level, roundIdx);

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-5 sm:py-6">
      {/* Return bar & utility */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white border-2 border-[#E5DCCB] text-[#1E293B] font-bold text-sm btn-tactile cursor-pointer whitespace-nowrap"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Garden
        </button>

        <div className="flex items-center gap-2">
          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onToggleMute();
            }}
            aria-label={isMuted ? 'Unmute sound' : 'Mute sound'}
            className="w-10 h-10 rounded-xl bg-white border-2 border-[#E5DCCB] flex items-center justify-center text-[#1E293B] cursor-pointer"
          >
            {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>
          {(phase === 'playing' || phase === 'paused') && (
            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.currentTarget.blur();
                togglePause();
              }}
              aria-label={phase === 'paused' ? 'Resume game' : 'Pause game'}
              className="w-10 h-10 rounded-xl bg-white border-2 border-[#E5DCCB] flex items-center justify-center text-[#1E293B] cursor-pointer"
            >
              {phase === 'paused' ? <Play className="w-4 h-4" /> : <Pause className="w-4 h-4" />}
            </button>
          )}
        </div>
      </div>

      {/* Goal banner */}
      <div className="mb-3 px-5 py-3 rounded-2xl bg-white border-2 border-[#E5DCCB] flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="text-xs font-bold text-[#0284C7]">Current Goal</div>
          <div className="font-display text-xl sm:text-2xl font-bold text-[#1E293B]">
            {currentRound.prompt}
          </div>
          <div className="text-xs font-semibold text-[#526072]">
            Catch {currentRound.hint} · Dodge grey clouds
          </div>
        </div>

        <div className="flex items-center gap-5 shrink-0">
          <div className="text-center">
            <div className="text-[11px] font-bold text-[#526072]">SCORE</div>
            <div className="font-display text-2xl font-bold text-[#1E293B] tabular-nums" data-testid="star-catcher-score">
              {score}
            </div>
          </div>
          <div className="text-center">
            <div className="text-[11px] font-bold text-[#526072]">HEARTS</div>
            <div className="flex items-center gap-1 mt-1" aria-label={`${lives} hearts remaining`}>
              {Array.from({ length: MAX_LIVES }).map((_, idx) => (
                <svg key={idx} viewBox="0 0 24 24" className="w-6 h-6" aria-hidden="true">
                  <path
                    d="M12 20.5l-1.45-1.32C5.4 14.36 2 11.28 2 7.5 2 4.42 4.42 2 7.5 2c1.74 0 3.41.81 4.5 2.09C13.09 2.81 14.76 2 16.5 2 19.58 2 22 4.42 22 7.5c0 3.78-3.4 6.86-8.55 11.68L12 20.5z"
                    fill={idx < lives ? '#E11D48' : '#E5DCCB'}
                    stroke={idx < lives ? '#9F1239' : '#CBD5E1'}
                    strokeWidth="1.5"
                  />
                </svg>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Live Canvas Stage */}
      <div
        ref={containerRef}
        className="relative w-full h-[420px] sm:h-[460px] rounded-3xl border-4 border-[#E5DCCB] overflow-hidden shadow-md bg-[#E0F2FE] touch-none"
      >
        <canvas
          ref={canvasRef}
          data-testid="star-catcher-canvas"
          tabIndex={0}
          onPointerMove={handlePointerMove}
          onPointerDown={handlePointerMove}
          className="block w-full h-full focus:outline-none"
          aria-label="Star Catcher number game canvas"
        />

        {/* Subtle live feedback toast */}
        {phase === 'playing' && feedback && (
          <div className="pointer-events-none absolute top-3 left-1/2 -translate-x-1/2 px-4 py-1.5 rounded-full bg-white/95 border border-[#E5DCCB] text-sm font-display font-bold text-[#1E293B] shadow-sm">
            {feedback}
          </div>
        )}

        {/* Title Overlay */}
        {phase === 'title' && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#FAF7F0]/88 p-6 text-center">
            <StarIcon className="w-16 h-16 mb-3 animate-bounce-hop" />
            <h1 className="font-display text-4xl font-bold text-[#1E293B]">Star Catcher</h1>
            <p className="mt-2 max-w-md text-base font-semibold text-[#526072]">
              Slide the woven basket to catch the right numbered stars and avoid sleepy clouds!
            </p>
            <button
              type="button"
              data-start="true"
              onClick={startGame}
              className="mt-6 px-8 py-3.5 rounded-2xl bg-[#0284C7] hover:bg-[#0369A1] text-white font-display text-xl font-semibold btn-tactile btn-tactile-sky cursor-pointer whitespace-nowrap"
            >
              Start Game
            </button>
            <p className="mt-4 text-xs font-bold text-[#526072]">
              Arrow Keys or Mouse Move · P to Pause
            </p>
          </div>
        )}

        {/* Pause Overlay */}
        {phase === 'paused' && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#1E293B]/45 p-6">
            <div className="bg-[#FAF7F0] rounded-3xl border-4 border-[#E5DCCB] p-7 max-w-xs w-full text-center shadow-xl">
              <h2 className="font-display text-3xl font-bold text-[#1E293B]">Paused</h2>
              <p className="mt-1 text-sm font-semibold text-[#526072] tabular-nums">
                Score: {score} · Best: {bestSnapshot}
              </p>
              <div className="mt-5 space-y-2.5">
                <button
                  type="button"
                  onClick={togglePause}
                  className="w-full py-3 rounded-xl bg-[#15803D] text-white font-display text-lg font-semibold btn-tactile btn-tactile-green cursor-pointer"
                >
                  Resume
                </button>
                <button
                  type="button"
                  onClick={startGame}
                  className="w-full py-2.5 rounded-xl bg-white border-2 border-[#E5DCCB] text-[#1E293B] font-bold text-sm btn-tactile cursor-pointer"
                >
                  Restart
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Game Over Overlay */}
        {phase === 'gameover' && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#1E293B]/45 p-6">
            <div className="bg-[#FAF7F0] rounded-3xl border-4 border-[#E5DCCB] p-7 max-w-sm w-full text-center shadow-xl animate-pop-in">
              <StarIcon className="w-12 h-12 mx-auto mb-2" />
              <h2 className="font-display text-3xl font-bold text-[#1E293B]">Great Catching!</h2>
              <div className="mt-4 grid grid-cols-2 gap-3">
                <div className="bg-white rounded-2xl border border-[#E5DCCB] p-3">
                  <div className="text-xs font-bold text-[#526072]">Score</div>
                  <div className="font-display text-2xl font-bold text-[#0284C7] tabular-nums">{finalScore}</div>
                </div>
                <div className="bg-white rounded-2xl border border-[#E5DCCB] p-3">
                  <div className="text-xs font-bold text-[#526072]">Best</div>
                  <div className="font-display text-2xl font-bold text-[#D97706] tabular-nums">{bestSnapshot}</div>
                </div>
              </div>
              <p className="mt-3 text-sm font-bold text-[#15803D]">
                {finalScore >= 20 ? `You earned ${Math.min(3, Math.floor(finalScore / 20))} star(s)!` : 'Catch 2 stars next time for a bonus star!'}
              </p>
              <button
                type="button"
                data-start="true"
                onClick={startGame}
                className="mt-5 w-full inline-flex items-center justify-center gap-2 py-3 rounded-2xl bg-[#0284C7] hover:bg-[#0369A1] text-white font-display text-lg font-semibold btn-tactile btn-tactile-sky cursor-pointer"
              >
                <RotateCcw className="w-5 h-5" />
                Play Again
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Touch arrows for easy mobile/mouse play */}
      <div className="mt-3 flex items-center justify-center gap-4 sm:hidden">
        <button
          type="button"
          onPointerDown={() => simRef.current.keys.add('arrowleft')}
          onPointerUp={() => simRef.current.keys.delete('arrowleft')}
          onPointerLeave={() => simRef.current.keys.delete('arrowleft')}
          className="flex-1 h-12 rounded-2xl bg-white border-2 border-[#E5DCCB] font-display font-bold text-[#1E293B]"
        >
          Move Left
        </button>
        <button
          type="button"
          onPointerDown={() => simRef.current.keys.add('arrowright')}
          onPointerUp={() => simRef.current.keys.delete('arrowright')}
          onPointerLeave={() => simRef.current.keys.delete('arrowright')}
          className="flex-1 h-12 rounded-2xl bg-white border-2 border-[#E5DCCB] font-display font-bold text-[#1E293B]"
        >
          Move Right
        </button>
      </div>
    </div>
  );
}
