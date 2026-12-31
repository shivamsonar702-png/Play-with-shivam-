import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowLeft, Pause, Play, RotateCcw } from 'lucide-react';
import { playAudio } from '../utils/audio';
import { calculateArcadeStars } from '../utils/arcadeLogic';
import { StarIcon } from './StoryIcons';

interface MeteorArcadeGameProps {
  bestScore: number;
  onBack: () => void;
  onFinishRun: (score: number) => void;
}

type GamePhase = 'title' | 'playing' | 'paused' | 'gameover';

interface Bullet {
  x: number;
  y: number;
  vx: number;
  vy: number;
}

interface Meteor {
  id: number;
  kind: 'rock' | 'scout' | 'armored';
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  hp: number;
  maxHp: number;
  rot: number;
  rotSpeed: number;
}

interface PowerUp {
  x: number;
  y: number;
  kind: 'triple' | 'heal';
}

interface Spark {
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

const MAX_LIVES = 3;

export function MeteorArcadeGame({ bestScore, onBack, onFinishRun }: MeteorArcadeGameProps) {
  const [phase, setPhase] = useState<GamePhase>('title');
  const [score, setScore] = useState(0);
  const [wave, setWave] = useState(1);
  const [lives, setLives] = useState(MAX_LIVES);
  const [tripleActive, setTripleActive] = useState(false);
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
    shipX: 380,
    pointerX: null as number | null,
    keys: new Set<string>(),
    bullets: [] as Bullet[],
    meteors: [] as Meteor[],
    powerUps: [] as PowerUp[],
    stars: Array.from({ length: 42 }, () => ({
      x: Math.random(),
      y: Math.random(),
      r: 1 + Math.random() * 2,
      speed: 24 + Math.random() * 52,
    })),
    nextId: 1,
    fireCooldown: 0,
    spawnTimer: 0.7,
    tripleTimer: 0,
    score: 0,
    wave: 1,
    lives: MAX_LIVES,
    hitstop: 0,
    shake: 0,
    sparks: Array.from({ length: 56 }, (): Spark => ({
      active: false,
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      life: 0,
      maxLife: 0.4,
      size: 5,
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
    const pool = simRef.current.sparks;
    let n = 0;
    for (let i = 0; i < pool.length && n < count; i++) {
      const s = pool[i];
      if (!s.active) {
        const a = Math.random() * Math.PI * 2;
        const sp = 70 + Math.random() * 170;
        s.active = true;
        s.x = x;
        s.y = y;
        s.vx = Math.cos(a) * sp;
        s.vy = Math.sin(a) * sp;
        s.maxLife = 0.35 + Math.random() * 0.25;
        s.life = s.maxLife;
        s.size = 4 + Math.random() * 5;
        s.color = color;
        n++;
      }
    }
  }, []);

  const startGame = useCallback(() => {
    const sim = simRef.current;
    sim.shipX = sim.w / 2;
    sim.pointerX = null;
    sim.bullets = [];
    sim.meteors = [];
    sim.powerUps = [];
    sim.score = 0;
    sim.wave = 1;
    sim.lives = MAX_LIVES;
    sim.tripleTimer = 0;
    sim.spawnTimer = 0.4;
    sim.fireCooldown = 0;
    sim.hitstop = 0;
    sim.shake = 0;
    sim.keys.clear();
    sim.sparks.forEach((s) => (s.active = false));
    setScore(0);
    setWave(1);
    setLives(MAX_LIVES);
    setTripleActive(false);
    setPhase('playing');
    playAudio.playTap();
    canvasRef.current?.focus();
  }, []);

  const togglePause = useCallback(() => {
    setPhase((prev) => (prev === 'playing' ? 'paused' : prev === 'paused' ? 'playing' : prev));
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      simRef.current.keys.add(k);
      if (phaseRef.current === 'title' && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
        startGame();
      } else if ((e.key === 'p' || e.key === 'P' || e.key === 'Escape') && (phaseRef.current === 'playing' || phaseRef.current === 'paused')) {
        e.preventDefault();
        togglePause();
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      simRef.current.keys.delete(e.key.toLowerCase());
    };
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
      simRef.current.shipX = Math.max(30, Math.min(w - 30, simRef.current.shipX));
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

      // Ambient stars
      for (const st of sim.stars) {
        st.y += (st.speed * dt) / sim.h;
        if (st.y > 1) {
          st.y = 0;
          st.x = Math.random();
        }
      }

      if (phaseRef.current === 'playing') {
        if (sim.hitstop > 0) {
          sim.hitstop = Math.max(0, sim.hitstop - dt);
        } else {
          // Move rocket
          const shipSpeed = 420;
          if (sim.keys.has('arrowleft') || sim.keys.has('a')) {
            sim.shipX -= shipSpeed * dt;
            sim.pointerX = null;
          }
          if (sim.keys.has('arrowright') || sim.keys.has('d')) {
            sim.shipX += shipSpeed * dt;
            sim.pointerX = null;
          }
          if (sim.pointerX !== null) {
            sim.shipX += (sim.pointerX - sim.shipX) * Math.min(1, dt * 15);
          }
          sim.shipX = Math.max(32, Math.min(sim.w - 32, sim.shipX));

          // Auto-fire smooth arcade bolts!
          sim.fireCooldown -= dt;
          if (sim.fireCooldown <= 0) {
            const sy = sim.h - 68;
            if (sim.tripleTimer > 0) {
              sim.bullets.push(
                { x: sim.shipX, y: sy, vx: 0, vy: -520 },
                { x: sim.shipX - 10, y: sy + 6, vx: -95, vy: -500 },
                { x: sim.shipX + 10, y: sy + 6, vx: 95, vy: -500 }
              );
            } else {
              sim.bullets.push({ x: sim.shipX, y: sy, vx: 0, vy: -520 });
            }
            sim.fireCooldown = 0.24;
            playAudio.playTone(620, 0.045, 'triangle', 0.035);
          }

          if (sim.tripleTimer > 0) {
            sim.tripleTimer = Math.max(0, sim.tripleTimer - dt);
            if (sim.tripleTimer <= 0) setTripleActive(false);
          }

          // Spawn meteors
          sim.spawnTimer -= dt;
          if (sim.spawnTimer <= 0) {
            const roll = Math.random();
            const isArmored = roll < 0.2 + sim.wave * 0.04;
            const isScout = !isArmored && roll < 0.45;
            const r = isArmored ? 28 : isScout ? 17 : 22;
            const hp = isArmored ? 3 : 1;
            sim.meteors.push({
              id: sim.nextId++,
              kind: isArmored ? 'armored' : isScout ? 'scout' : 'rock',
              x: 34 + Math.random() * (sim.w - 68),
              y: -r - 8,
              vx: isScout ? (Math.random() < 0.5 ? -85 : 85) : (Math.random() - 0.5) * 35,
              vy: (isScout ? 165 : isArmored ? 88 : 118) + Math.min(80, sim.wave * 10),
              r,
              hp,
              maxHp: hp,
              rot: Math.random() * Math.PI,
              rotSpeed: (Math.random() - 0.5) * 2.2,
            });
            sim.spawnTimer = Math.max(0.45, 1.05 - sim.wave * 0.06);
          }

          // Update bullets
          sim.bullets = sim.bullets
            .map((b) => ({ ...b, x: b.x + b.vx * dt, y: b.y + b.vy * dt }))
            .filter((b) => b.y > -20 && b.x > -20 && b.x < sim.w + 20);

          // Update meteors + collisions
          const shipY = sim.h - 48;
          const nextMeteors: Meteor[] = [];
          for (const m of sim.meteors) {
            m.x += m.vx * dt;
            m.y += m.vy * dt;
            m.rot += m.rotSpeed * dt;
            if (m.x < m.r + 8 || m.x > sim.w - m.r - 8) m.vx *= -1;

            let destroyed = false;
            for (let bi = sim.bullets.length - 1; bi >= 0; bi--) {
              const b = sim.bullets[bi];
              const dx = b.x - m.x;
              const dy = b.y - m.y;
              if (dx * dx + dy * dy <= (m.r + 6) * (m.r + 6)) {
                sim.bullets.splice(bi, 1);
                m.hp -= 1;
                spawnBurst(b.x, b.y, '#FDE047', 4);
                if (m.hp <= 0) {
                  destroyed = true;
                  const pts = m.kind === 'armored' ? 30 : m.kind === 'scout' ? 20 : 10;
                  sim.score += pts;
                  const nextWave = 1 + Math.floor(sim.score / 150);
                  if (nextWave !== sim.wave) {
                    sim.wave = nextWave;
                    setWave(nextWave);
                    playAudio.playSuccess();
                  }
                  setScore(sim.score);
                  spawnBurst(m.x, m.y, m.kind === 'armored' ? '#F59E0B' : '#38BDF8', 14);
                  playAudio.playTone(220 + Math.random() * 140, 0.12, 'triangle', 0.08);
                  if (Math.random() < 0.14) {
                    sim.powerUps.push({
                      x: m.x,
                      y: m.y,
                      kind: sim.lives < MAX_LIVES && Math.random() < 0.4 ? 'heal' : 'triple',
                    });
                  }
                  break;
                }
              }
            }
            if (destroyed) continue;

            // Ship hit check
            const sdx = m.x - sim.shipX;
            const sdy = m.y - shipY;
            if (sdx * sdx + sdy * sdy <= (m.r + 18) * (m.r + 18) || m.y > sim.h + m.r) {
              sim.lives -= 1;
              sim.shake = 1;
              sim.hitstop = 0.05;
              spawnBurst(m.x, Math.min(sim.h - 20, m.y), '#E11D48', 14);
              playAudio.playGentleOops();
              setLives(sim.lives);
              if (sim.lives <= 0) {
                setFinalScore(sim.score);
                setBestSnapshot((prev) => Math.max(prev, sim.score));
                onFinishRef.current(sim.score);
                setPhase('gameover');
              }
              continue;
            }
            nextMeteors.push(m);
          }
          sim.meteors = nextMeteors;

          // Power-ups
          const nextPower: PowerUp[] = [];
          for (const pu of sim.powerUps) {
            pu.y += 110 * dt;
            if (Math.abs(pu.x - sim.shipX) < 32 && Math.abs(pu.y - shipY) < 32) {
              if (pu.kind === 'triple') {
                sim.tripleTimer = 7;
                setTripleActive(true);
              } else {
                sim.lives = Math.min(MAX_LIVES, sim.lives + 1);
                setLives(sim.lives);
              }
              playAudio.playStarCatch();
              spawnBurst(pu.x, pu.y, '#4ADE80', 10);
              continue;
            }
            if (pu.y < sim.h + 24) nextPower.push(pu);
          }
          sim.powerUps = nextPower;
        }
      }

      sim.shake = Math.max(0, sim.shake - dt * 3.5);
      for (const s of sim.sparks) {
        if (!s.active) continue;
        s.life -= dt;
        if (s.life <= 0) {
          s.active = false;
          continue;
        }
        s.x += s.vx * dt;
        s.y += s.vy * dt;
      }

      // Draw deep twilight space backdrop
      ctx.save();
      if (sim.shake > 0) {
        const mag = sim.shake * sim.shake * 7;
        ctx.translate((Math.random() - 0.5) * mag, (Math.random() - 0.5) * mag);
      }
      const bg = ctx.createLinearGradient(0, 0, 0, sim.h);
      bg.addColorStop(0, '#0F172A');
      bg.addColorStop(1, '#1E293B');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, sim.w, sim.h);

      // Twinkling stars
      ctx.fillStyle = '#FEF9C3';
      for (const st of sim.stars) {
        ctx.globalAlpha = 0.45 + 0.5 * Math.sin(now * 0.004 + st.x * 20);
        ctx.beginPath();
        ctx.arc(st.x * sim.w, st.y * sim.h, st.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      // Bullets
      ctx.fillStyle = '#38BDF8';
      for (const b of sim.bullets) {
        ctx.beginPath();
        ctx.roundRect(b.x - 3, b.y - 10, 6, 16, 3);
        ctx.fill();
      }

      // Power-ups
      for (const pu of sim.powerUps) {
        ctx.fillStyle = pu.kind === 'triple' ? '#F59E0B' : '#22C55E';
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(pu.x, pu.y, 13, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#FFFFFF';
        ctx.font = '700 13px Fredoka, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(pu.kind === 'triple' ? '3X' : '+', pu.x, pu.y + 1);
      }

      // Meteors
      for (const m of sim.meteors) {
        ctx.save();
        ctx.translate(m.x, m.y);
        ctx.rotate(m.rot);
        ctx.fillStyle = m.kind === 'armored' ? '#D97706' : m.kind === 'scout' ? '#E11D48' : '#64748B';
        ctx.strokeStyle = '#F8FAFC';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        for (let i = 0; i < 7; i++) {
          const a = (Math.PI * 2 * i) / 7;
          const rad = m.r * (i % 2 === 0 ? 1 : 0.84);
          if (i === 0) ctx.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
          else ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
        if (m.maxHp > 1) {
          ctx.fillStyle = '#FFFFFF';
          ctx.font = '700 13px Fredoka, sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(String(m.hp), m.x, m.y + 1);
        }
      }

      // Rocket ship
      const sy = sim.h - 48;
      ctx.save();
      ctx.translate(sim.shipX, sy);
      // Thruster flame
      ctx.fillStyle = '#F59E0B';
      ctx.beginPath();
      ctx.moveTo(-8, 16);
      ctx.lineTo(0, 28 + Math.random() * 8);
      ctx.lineTo(8, 16);
      ctx.closePath();
      ctx.fill();
      // Fins
      ctx.fillStyle = '#E11D48';
      ctx.beginPath();
      ctx.moveTo(-12, 4);
      ctx.lineTo(-24, 18);
      ctx.lineTo(-10, 16);
      ctx.moveTo(12, 4);
      ctx.lineTo(24, 18);
      ctx.lineTo(10, 16);
      ctx.fill();
      // Body
      ctx.fillStyle = '#F8FAFC';
      ctx.strokeStyle = '#9F1239';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(0, -24);
      ctx.quadraticCurveTo(14, -6, 12, 16);
      ctx.lineTo(-12, 16);
      ctx.quadraticCurveTo(-14, -6, 0, -24);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#38BDF8';
      ctx.beginPath();
      ctx.arc(0, -2, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Sparks
      for (const s of sim.sparks) {
        if (!s.active) continue;
        const alpha = Math.max(0, s.life / s.maxLife);
        ctx.globalAlpha = alpha;
        ctx.fillStyle = s.color;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.size * alpha, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      ctx.restore();

      rafId = window.requestAnimationFrame(loop);
    };

    rafId = window.requestAnimationFrame(loop);
    return () => {
      window.cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, [spawnBurst]);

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
            <div className="text-[11px] font-bold text-[#526072]">WAVE</div>
            <div className="font-display text-2xl font-bold text-[#E11D48] tabular-nums">{wave}</div>
          </div>
          {tripleActive && (
            <span className="text-xs font-bold text-[#B45309]">3× Blaster Active</span>
          )}
        </div>

        <div className="flex items-center gap-1" aria-label={`${lives} shields left`}>
          {Array.from({ length: MAX_LIVES }).map((_, idx) => (
            <svg key={idx} viewBox="0 0 24 24" className="w-6 h-6" aria-hidden="true">
              <path
                d="M12 20.5l-1.45-1.32C5.4 14.36 2 11.28 2 7.5 2 4.42 4.42 2 7.5 2c1.74 0 3.41.81 4.5 2.09C13.09 2.81 14.76 2 16.5 2 19.58 2 22 4.42 22 7.5c0 3.78-3.4 6.86-8.55 11.68L12 20.5z"
                fill={idx < lives ? '#E11D48' : '#E5DCCB'}
              />
            </svg>
          ))}
        </div>
      </div>

      <div
        ref={wrapRef}
        className="relative w-full h-[420px] sm:h-[460px] rounded-3xl border-4 border-[#E5DCCB] overflow-hidden shadow-md bg-[#0F172A] touch-none"
      >
        <canvas
          ref={canvasRef}
          tabIndex={0}
          onPointerMove={handlePointer}
          onPointerDown={handlePointer}
          className="block w-full h-full focus:outline-none"
          aria-label="Meteor Blaster arcade game canvas"
        />

        {phase === 'title' && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#0F172A]/82 p-6 text-center text-white">
            <h1 className="font-display text-4xl sm:text-5xl font-bold">Meteor Blaster</h1>
            <p className="mt-2 max-w-md text-base font-semibold text-slate-200">
              Steer your rocket, blast incoming meteors and fast scouts, and grab 3× Blaster power-ups!
            </p>
            <button
              type="button"
              data-start="true"
              onClick={startGame}
              className="mt-6 px-8 py-3.5 rounded-2xl bg-[#E11D48] hover:bg-[#BE123C] text-white font-display text-xl font-semibold btn-tactile cursor-pointer"
            >
              Launch Ship
            </button>
            <p className="mt-4 text-xs font-bold text-slate-300">
              Mouse / Touch or Arrow Keys · Auto-Blaster On · P to Pause
            </p>
          </div>
        )}

        {phase === 'paused' && (
          <div className="absolute inset-0 flex items-center justify-center bg-[#0F172A]/65 p-6">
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
          <div className="absolute inset-0 flex items-center justify-center bg-[#0F172A]/65 p-6">
            <div className="bg-[#FAF7F0] rounded-3xl border-4 border-[#E5DCCB] p-7 max-w-sm w-full text-center shadow-xl animate-pop-in">
              <StarIcon className="w-12 h-12 mx-auto mb-2" />
              <h2 className="font-display text-3xl font-bold text-[#1E293B]">Mission Complete!</h2>
              <div className="mt-4 grid grid-cols-2 gap-3">
                <div className="bg-white rounded-2xl border border-[#E5DCCB] p-3">
                  <div className="text-xs font-bold text-[#526072]">Score</div>
                  <div className="font-display text-2xl font-bold text-[#E11D48] tabular-nums">{finalScore}</div>
                </div>
                <div className="bg-white rounded-2xl border border-[#E5DCCB] p-3">
                  <div className="text-xs font-bold text-[#526072]">Best</div>
                  <div className="font-display text-2xl font-bold text-[#D97706] tabular-nums">{bestSnapshot}</div>
                </div>
              </div>
              <p className="mt-3 text-sm font-bold text-[#15803D]">
                {calculateArcadeStars(finalScore) > 0
                  ? `You earned ${calculateArcadeStars(finalScore)} star(s)!`
                  : 'Score 60+ to unlock an arcade star!'}
              </p>
              <button
                type="button"
                data-start="true"
                onClick={startGame}
                className="mt-5 w-full inline-flex items-center justify-center gap-2 py-3 rounded-2xl bg-[#E11D48] hover:bg-[#BE123C] text-white font-display text-lg font-semibold btn-tactile cursor-pointer"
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
