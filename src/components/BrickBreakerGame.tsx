import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowLeft, Pause, Play, RotateCcw } from 'lucide-react';
import { playAudio } from '../utils/audio';
import {
  BrickItem,
  buildBrickGrid,
  calculateArcadeStars,
  circleIntersectsRect,
  computePaddleBounceVelocity,
} from '../utils/arcadeLogic';
import { StarIcon } from './StoryIcons';

interface BrickBreakerGameProps {
  bestScore: number;
  onBack: () => void;
  onFinishRun: (score: number) => void;
}

type GamePhase = 'title' | 'playing' | 'paused' | 'gameover';

interface Ball {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
}

interface Shard {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: string;
}

const MAX_LIVES = 3;

export function BrickBreakerGame({ bestScore, onBack, onFinishRun }: BrickBreakerGameProps) {
  const [phase, setPhase] = useState<GamePhase>('title');
  const [score, setScore] = useState(0);
  const [stage, setStage] = useState(1);
  const [lives, setLives] = useState(MAX_LIVES);
  const [bestSnapshot, setBestSnapshot] = useState(bestScore);
  const [finalScore, setFinalScore] = useState(0);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const phaseRef = useRef<GamePhase>('title');
  const onFinishRef = useRef(onFinishRun);
  onFinishRef.current = onFinishRun;

  const simRef = useRef({
    w: 760,
    h: 450,
    paddleX: 380,
    paddleW: 118,
    pointerX: null as number | null,
    keys: new Set<string>(),
    bricks: [] as BrickItem[],
    balls: [] as Ball[],
    score: 0,
    stage: 1,
    lives: MAX_LIVES,
    combo: 0,
    shards: Array.from({ length: 48 }, (): Shard => ({
      active: false,
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      life: 0,
      maxLife: 0.4,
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

  const spawnShards = useCallback((x: number, y: number, color: string) => {
    const pool = simRef.current.shards;
    let n = 0;
    for (let i = 0; i < pool.length && n < 8; i++) {
      const s = pool[i];
      if (!s.active) {
        const a = Math.random() * Math.PI * 2;
        const sp = 75 + Math.random() * 145;
        s.active = true;
        s.x = x;
        s.y = y;
        s.vx = Math.cos(a) * sp;
        s.vy = Math.sin(a) * sp;
        s.maxLife = 0.35 + Math.random() * 0.2;
        s.life = s.maxLife;
        s.color = color;
        n++;
      }
    }
  }, []);

  const resetBall = useCallback(() => {
    const sim = simRef.current;
    const speed = 340 + Math.min(120, (sim.stage - 1) * 35);
    sim.balls = [
      {
        x: sim.paddleX,
        y: sim.h - 62,
        vx: (Math.random() < 0.5 ? -1 : 1) * speed * 0.52,
        vy: -speed * 0.85,
        r: 9,
      },
    ];
  }, []);

  const startGame = useCallback(() => {
    const sim = simRef.current;
    sim.score = 0;
    sim.stage = 1;
    sim.lives = MAX_LIVES;
    sim.combo = 0;
    sim.paddleX = sim.w / 2;
    sim.pointerX = null;
    sim.keys.clear();
    sim.bricks = buildBrickGrid(sim.w, 1);
    resetBall();
    setScore(0);
    setStage(1);
    setLives(MAX_LIVES);
    setPhase('playing');
    playAudio.playTap();
    canvasRef.current?.focus();
  }, [resetBall]);

  const togglePause = useCallback(() => {
    setPhase((prev) => (prev === 'playing' ? 'paused' : prev === 'paused' ? 'playing' : prev));
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      simRef.current.keys.add(e.key.toLowerCase());
      if (phaseRef.current === 'title' && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
        startGame();
      } else if ((e.key === 'p' || e.key === 'P' || e.key === 'Escape') && (phaseRef.current === 'playing' || phaseRef.current === 'paused')) {
        e.preventDefault();
        togglePause();
      }
    };
    const onKeyUp = (e: KeyboardEvent) => simRef.current.keys.delete(e.key.toLowerCase());
    const clear = () => {
      simRef.current.keys.clear();
      simRef.current.pointerX = null;
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', clear);
    document.addEventListener('visibilitychange', clear);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', clear);
      document.removeEventListener('visibilitychange', clear);
    };
  }, [startGame, togglePause]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const wrap = wrapRef.current;
    if (!canvas || !wrap) return;

    const resize = () => {
      const rect = wrap.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.max(320, Math.round(rect.width));
      const h = Math.max(380, Math.round(rect.height));
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      const ctx = canvas.getContext('2d');
      ctx?.setTransform(dpr, 0, 0, dpr, 0, 0);
      simRef.current.w = w;
      simRef.current.h = h;
      simRef.current.paddleW = Math.max(92, Math.min(126, w * 0.16));
      simRef.current.paddleX = Math.max(simRef.current.paddleW / 2, Math.min(w - simRef.current.paddleW / 2, simRef.current.paddleX));
      if (simRef.current.bricks.length === 0) {
        simRef.current.bricks = buildBrickGrid(w, simRef.current.stage);
      }
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(wrap);
    const ctx = canvas.getContext('2d');
    if (!ctx) return () => ro.disconnect();

    let rafId = 0;
    let lastTime = performance.now();

    const loop = (now: number) => {
      const rawDt = (now - lastTime) / 1000;
      lastTime = now;
      const dt = Math.min(Math.max(rawDt, 0), 0.05);
      const sim = simRef.current;
      const paddleY = sim.h - 42;

      if (phaseRef.current === 'playing') {
        const pSpeed = 480;
        if (sim.keys.has('arrowleft') || sim.keys.has('a')) {
          sim.paddleX -= pSpeed * dt;
          sim.pointerX = null;
        }
        if (sim.keys.has('arrowright') || sim.keys.has('d')) {
          sim.paddleX += pSpeed * dt;
          sim.pointerX = null;
        }
        if (sim.pointerX !== null) {
          sim.paddleX += (sim.pointerX - sim.paddleX) * Math.min(1, dt * 18);
        }
        sim.paddleX = Math.max(sim.paddleW / 2 + 8, Math.min(sim.w - sim.paddleW / 2 - 8, sim.paddleX));

        const nextBalls: Ball[] = [];
        for (const ball of sim.balls) {
          ball.x += ball.vx * dt;
          ball.y += ball.vy * dt;

          // Wall bounce
          if (ball.x - ball.r < 0) {
            ball.x = ball.r;
            ball.vx = Math.abs(ball.vx);
            playAudio.playTone(380, 0.04, 'sine', 0.05);
          } else if (ball.x + ball.r > sim.w) {
            ball.x = sim.w - ball.r;
            ball.vx = -Math.abs(ball.vx);
            playAudio.playTone(380, 0.04, 'sine', 0.05);
          }
          if (ball.y - ball.r < 0) {
            ball.y = ball.r;
            ball.vy = Math.abs(ball.vy);
            playAudio.playTone(420, 0.04, 'sine', 0.05);
          }

          // Paddle bounce
          const paddleRect = { x: sim.paddleX - sim.paddleW / 2, y: paddleY, w: sim.paddleW, h: 16 };
          if (ball.vy > 0 && circleIntersectsRect(ball.x, ball.y, ball.r, paddleRect)) {
            const speed = Math.hypot(ball.vx, ball.vy);
            const bounced = computePaddleBounceVelocity(ball.x, sim.paddleX, sim.paddleW, speed);
            ball.vx = bounced.vx;
            ball.vy = bounced.vy;
            ball.y = paddleY - ball.r - 1;
            sim.combo = 0;
            playAudio.playTone(480, 0.06, 'triangle', 0.08);
          }

          // Brick bounce
          for (let i = sim.bricks.length - 1; i >= 0; i--) {
            const b = sim.bricks[i];
            if (circleIntersectsRect(ball.x, ball.y, ball.r, b)) {
              const overlapLeft = ball.x + ball.r - b.x;
              const overlapRight = b.x + b.w - (ball.x - ball.r);
              const overlapTop = ball.y + ball.r - b.y;
              const overlapBottom = b.y + b.h - (ball.y - ball.r);
              const minOverlap = Math.min(overlapLeft, overlapRight, overlapTop, overlapBottom);
              if (minOverlap === overlapLeft || minOverlap === overlapRight) ball.vx *= -1;
              else ball.vy *= -1;

              b.hp -= 1;
              sim.combo += 1;
              spawnShards(b.x + b.w / 2, b.y + b.h / 2, b.color);
              playAudio.playTone(520 + Math.min(8, sim.combo) * 45, 0.075, 'triangle', 0.09);

              if (b.hp <= 0) {
                sim.score += b.points + Math.min(10, sim.combo);
                setScore(sim.score);
                sim.bricks.splice(i, 1);
              }
              break;
            }
          }

          if (ball.y - ball.r <= sim.h) {
            nextBalls.push(ball);
          }
        }

        sim.balls = nextBalls;

        // Check ball lost
        if (sim.balls.length === 0) {
          sim.lives -= 1;
          sim.combo = 0;
          setLives(sim.lives);
          playAudio.playGentleOops();
          if (sim.lives <= 0) {
            setFinalScore(sim.score);
            setBestSnapshot((prev) => Math.max(prev, sim.score));
            onFinishRef.current(sim.score);
            setPhase('gameover');
          } else {
            resetBall();
          }
        }

        // Check stage clear
        if (sim.bricks.length === 0 && phaseRef.current === 'playing') {
          sim.stage += 1;
          sim.score += 50;
          setStage(sim.stage);
          setScore(sim.score);
          sim.bricks = buildBrickGrid(sim.w, sim.stage);
          resetBall();
          playAudio.playFanfare();
        }
      }

      for (const s of sim.shards) {
        if (!s.active) continue;
        s.life -= dt;
        if (s.life <= 0) {
          s.active = false;
          continue;
        }
        s.vy += 360 * dt;
        s.x += s.vx * dt;
        s.y += s.vy * dt;
      }

      // Draw courtyard backdrop
      const bg = ctx.createLinearGradient(0, 0, 0, sim.h);
      bg.addColorStop(0, '#E0F2FE');
      bg.addColorStop(1, '#FAF7F0');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, sim.w, sim.h);

      // Bricks
      for (const b of sim.bricks) {
        ctx.fillStyle = b.color;
        ctx.strokeStyle = b.hp > 1 ? '#FEF3C7' : 'rgba(30,41,59,0.22)';
        ctx.lineWidth = b.hp > 1 ? 3 : 2;
        ctx.beginPath();
        ctx.roundRect(b.x, b.y, b.w, b.h, 7);
        ctx.fill();
        ctx.stroke();
        // subtle top gloss
        ctx.fillStyle = 'rgba(255,255,255,0.28)';
        ctx.fillRect(b.x + 6, b.y + 4, b.w - 12, 5);
      }

      // Paddle
      ctx.fillStyle = '#15803D';
      ctx.strokeStyle = '#0F5C2C';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(sim.paddleX - sim.paddleW / 2, paddleY, sim.paddleW, 16, 8);
      ctx.fill();
      ctx.stroke();

      // Balls
      for (const ball of sim.balls) {
        ctx.fillStyle = '#F59E0B';
        ctx.strokeStyle = '#92400E';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(ball.x, ball.y, ball.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }

      // Shards
      for (const s of sim.shards) {
        if (!s.active) continue;
        ctx.globalAlpha = Math.max(0, s.life / s.maxLife);
        ctx.fillStyle = s.color;
        ctx.fillRect(s.x - 4, s.y - 4, 8, 8);
      }
      ctx.globalAlpha = 1;

      rafId = window.requestAnimationFrame(loop);
    };

    rafId = window.requestAnimationFrame(loop);
    return () => {
      window.cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, [resetBall, spawnShards]);

  const handlePointer = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (phase !== 'playing') return;
    const rect = e.currentTarget.getBoundingClientRect();
    simRef.current.pointerX = e.clientX - rect.left;
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-5 sm:py-6">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white border-2 border-[#E5DCCB] text-[#1E293B] font-bold text-sm btn-tactile cursor-pointer whitespace-nowrap"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Garden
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

      <div className="mb-3 px-5 py-3 rounded-2xl bg-white border-2 border-[#E5DCCB] flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-6">
          <div>
            <div className="text-[11px] font-bold text-[#526072]">SCORE</div>
            <div className="font-display text-2xl font-bold text-[#1E293B] tabular-nums">{score}</div>
          </div>
          <div>
            <div className="text-[11px] font-bold text-[#526072]">STAGE</div>
            <div className="font-display text-2xl font-bold text-[#15803D] tabular-nums">{stage}</div>
          </div>
        </div>
        <div className="flex items-center gap-1" aria-label={`${lives} balls remaining`}>
          {Array.from({ length: MAX_LIVES }).map((_, idx) => (
            <svg key={idx} viewBox="0 0 24 24" className="w-6 h-6" aria-hidden="true">
              <circle cx="12" cy="12" r="8" fill={idx < lives ? '#F59E0B' : '#E5DCCB'} stroke={idx < lives ? '#92400E' : '#CBD5E1'} strokeWidth="2" />
            </svg>
          ))}
        </div>
      </div>

      <div
        ref={wrapRef}
        className="relative w-full h-[420px] sm:h-[460px] rounded-3xl border-4 border-[#E5DCCB] overflow-hidden shadow-md bg-[#E0F2FE] touch-none"
      >
        <canvas
          ref={canvasRef}
          tabIndex={0}
          onPointerMove={handlePointer}
          onPointerDown={handlePointer}
          className="block w-full h-full focus:outline-none"
          aria-label="Brick Breaker Blitz arcade canvas"
        />

        {phase === 'title' && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#FAF7F0]/88 p-6 text-center">
            <h1 className="font-display text-4xl sm:text-5xl font-bold text-[#1E293B]">Brick Breaker Blitz</h1>
            <p className="mt-2 max-w-md text-base font-semibold text-[#526072]">
              Bounce the golden comet off your paddle, smash colorful brick walls, and chain combos across stages!
            </p>
            <button
              type="button"
              data-start="true"
              onClick={startGame}
              className="mt-6 px-8 py-3.5 rounded-2xl bg-[#15803D] hover:bg-[#166534] text-white font-display text-xl font-semibold btn-tactile btn-tactile-green cursor-pointer"
            >
              Break Bricks
            </button>
            <p className="mt-4 text-xs font-bold text-[#526072]">
              Mouse / Touch or Arrow Keys · P to Pause
            </p>
          </div>
        )}

        {phase === 'paused' && (
          <div className="absolute inset-0 flex items-center justify-center bg-[#1E293B]/45 p-6">
            <div className="bg-[#FAF7F0] rounded-3xl border-4 border-[#E5DCCB] p-7 max-w-xs w-full text-center shadow-xl">
              <h2 className="font-display text-3xl font-bold text-[#1E293B]">Paused</h2>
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

        {phase === 'gameover' && (
          <div className="absolute inset-0 flex items-center justify-center bg-[#1E293B]/45 p-6">
            <div className="bg-[#FAF7F0] rounded-3xl border-4 border-[#E5DCCB] p-7 max-w-sm w-full text-center shadow-xl animate-pop-in">
              <StarIcon className="w-12 h-12 mx-auto mb-2" />
              <h2 className="font-display text-3xl font-bold text-[#1E293B]">Walls Smashed!</h2>
              <div className="mt-4 grid grid-cols-2 gap-3">
                <div className="bg-white rounded-2xl border border-[#E5DCCB] p-3">
                  <div className="text-xs font-bold text-[#526072]">Score</div>
                  <div className="font-display text-2xl font-bold text-[#15803D] tabular-nums">{finalScore}</div>
                </div>
                <div className="bg-white rounded-2xl border border-[#E5DCCB] p-3">
                  <div className="text-xs font-bold text-[#526072]">Best</div>
                  <div className="font-display text-2xl font-bold text-[#D97706] tabular-nums">{bestSnapshot}</div>
                </div>
              </div>
              <p className="mt-3 text-sm font-bold text-[#15803D]">
                {calculateArcadeStars(finalScore) > 0
                  ? `You earned ${calculateArcadeStars(finalScore)} star(s)!`
                  : 'Score 60+ to earn an arcade star!'}
              </p>
              <button
                type="button"
                data-start="true"
                onClick={startGame}
                className="mt-5 w-full inline-flex items-center justify-center gap-2 py-3 rounded-2xl bg-[#15803D] hover:bg-[#166534] text-white font-display text-lg font-semibold btn-tactile btn-tactile-green cursor-pointer"
              >
                <RotateCcw className="w-5 h-5" />
                Play Again
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
