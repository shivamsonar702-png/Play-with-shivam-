import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowLeft, ChevronLeft, ChevronRight, Pause, Play, RotateCcw, Zap } from 'lucide-react';
import { playAudio } from '../utils/audio';
import { rectsOverlap } from '../utils/arcadeLogic';
import { calculateGameStars, getCarTrafficSpeed, getLaneCenterX } from '../utils/extraGamesLogic';
import { StarIcon } from './StoryIcons';

interface CarRacerGameProps {
  bestScore: number;
  onBack: () => void;
  onFinishRun: (score: number) => void;
}

type GamePhase = 'title' | 'playing' | 'paused' | 'gameover';

interface TrafficCar {
  id: number;
  lane: number;
  y: number;
  w: number;
  h: number;
  color: string;
  trim: string;
  speedFactor: number;
  kind: 'sedan' | 'taxi' | 'truck';
  passed: boolean;
}

interface RoadPickup {
  id: number;
  lane: number;
  y: number;
  kind: 'coin' | 'nitro';
  collected: boolean;
}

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

const MAX_LIVES = 3;
const PARTICLE_POOL = 36;

export function CarRacerGame({ bestScore, onBack, onFinishRun }: CarRacerGameProps) {
  const [phase, setPhase] = useState<GamePhase>('title');
  const [score, setScore] = useState(0);
  const [speedKmh, setSpeedKmh] = useState(80);
  const [coins, setCoins] = useState(0);
  const [lives, setLives] = useState(MAX_LIVES);
  const [nitroPct, setNitroPct] = useState(0);
  const [bestSnapshot, setBestSnapshot] = useState(bestScore);
  const [finalScore, setFinalScore] = useState(0);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const phaseRef = useRef<GamePhase>('title');
  const onFinishRef = useRef(onFinishRun);
  onFinishRef.current = onFinishRun;

  const simRef = useRef({
    w: 800,
    h: 440,
    targetLane: 1, // 0 = left, 1 = mid, 2 = right
    carX: 400,
    tilt: 0,
    elapsed: 0,
    scroll: 0,
    distance: 0,
    coinCount: 0,
    bonusScore: 0,
    nitroCharge: 40,
    nitroTimer: 0,
    invulnTimer: 0,
    lives: MAX_LIVES,
    traffic: [] as TrafficCar[],
    pickups: [] as RoadPickup[],
    nextId: 1,
    spawnTimer: 0.7,
    pickupTimer: 1.1,
    shake: 0,
    particles: Array.from({ length: PARTICLE_POOL }, (): Particle => ({
      active: false,
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      life: 0,
      maxLife: 0.35,
      size: 4,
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
    let made = 0;
    for (let i = 0; i < pool.length && made < count; i++) {
      if (!pool[i].active) {
        const angle = Math.random() * Math.PI * 2;
        const speed = 50 + Math.random() * 170;
        pool[i].active = true;
        pool[i].x = x;
        pool[i].y = y;
        pool[i].vx = Math.cos(angle) * speed;
        pool[i].vy = Math.sin(angle) * speed;
        pool[i].life = 0;
        pool[i].maxLife = 0.25 + Math.random() * 0.22;
        pool[i].size = 3 + Math.random() * 4;
        pool[i].color = color;
        made++;
      }
    }
  }, []);

  const shiftLane = useCallback((delta: number) => {
    if (phaseRef.current !== 'playing') return;
    simRef.current.targetLane = Math.max(0, Math.min(2, simRef.current.targetLane + delta));
    playAudio.playTap();
  }, []);

  const triggerNitro = useCallback(() => {
    const s = simRef.current;
    if (phaseRef.current !== 'playing') return;
    if (s.nitroCharge >= 100 && s.nitroTimer <= 0) {
      s.nitroCharge = 0;
      s.nitroTimer = 3.2;
      setNitroPct(0);
      playAudio.playFanfare();
      spawnBurst(s.carX, s.h - 56, '#38BDF8', 14);
    }
  }, [spawnBurst]);

  const startGame = useCallback(() => {
    const s = simRef.current;
    const roadW = Math.min(390, s.w * 0.62);
    const roadLeft = (s.w - roadW) / 2;
    s.targetLane = 1;
    s.carX = getLaneCenterX(1, roadLeft, roadW);
    s.tilt = 0;
    s.elapsed = 0;
    s.scroll = 0;
    s.distance = 0;
    s.coinCount = 0;
    s.bonusScore = 0;
    s.nitroCharge = 40;
    s.nitroTimer = 0;
    s.invulnTimer = 0;
    s.lives = MAX_LIVES;
    s.traffic = [
      { id: s.nextId++, lane: 0, y: 80, w: 46, h: 78, color: '#0284C7', trim: '#075985', speedFactor: 0.56, kind: 'sedan', passed: false },
    ];
    s.pickups = [];
    s.spawnTimer = 1.05;
    s.pickupTimer = 0.85;
    s.shake = 0;
    for (const p of s.particles) p.active = false;

    setScore(0);
    setSpeedKmh(80);
    setCoins(0);
    setLives(MAX_LIVES);
    setNitroPct(40);
    setFinalScore(0);
    setPhase('playing');
    playAudio.playTap();
  }, []);

  const togglePause = useCallback(() => {
    if (phaseRef.current === 'playing') setPhase('paused');
    else if (phaseRef.current === 'paused') setPhase('playing');
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'p' || e.key === 'P' || e.key === 'Escape') {
        if (phaseRef.current === 'playing' || phaseRef.current === 'paused') {
          e.preventDefault();
          togglePause();
        }
        return;
      }
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        e.preventDefault();
        shiftLane(-1);
      } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        e.preventDefault();
        shiftLane(1);
      } else if (e.key === ' ' || e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
        e.preventDefault();
        if (phaseRef.current === 'title' || phaseRef.current === 'gameover') {
          startGame();
        } else {
          triggerNitro();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [shiftLane, startGame, togglePause, triggerNitro]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const wrap = wrapRef.current;
    if (!canvas || !wrap) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const resize = () => {
      const rect = wrap.getBoundingClientRect();
      const w = Math.max(320, Math.round(rect.width));
      const h = Math.max(360, Math.round(Math.min(460, Math.max(390, rect.width * 0.52))));
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      simRef.current.w = w;
      simRef.current.h = h;
      const roadW = Math.min(390, w * 0.62);
      const roadLeft = (w - roadW) / 2;
      simRef.current.carX = getLaneCenterX(simRef.current.targetLane, roadLeft, roadW);
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(wrap);

    let rafId = 0;
    let last = performance.now();
    let hudTimer = 0;

    const drawCarSprite = (
      x: number,
      y: number,
      w: number,
      h: number,
      body: string,
      trim: string,
      isPlayer: boolean,
      tilt = 0,
      nitro = false
    ) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(tilt);

      // Soft ground shadow
      ctx.fillStyle = 'rgba(15, 23, 42, 0.32)';
      ctx.beginPath();
      ctx.roundRect(-w / 2 + 4, -h / 2 + 5, w, h, 11);
      ctx.fill();

      // Tires
      ctx.fillStyle = '#0F172A';
      ctx.fillRect(-w / 2 - 3, -h * 0.34, 6, h * 0.22);
      ctx.fillRect(w / 2 - 3, -h * 0.34, 6, h * 0.22);
      ctx.fillRect(-w / 2 - 3, h * 0.14, 6, h * 0.22);
      ctx.fillRect(w / 2 - 3, h * 0.14, 6, h * 0.22);

      // Nitro exhaust flames
      if (nitro) {
        ctx.fillStyle = '#38BDF8';
        ctx.beginPath();
        ctx.moveTo(-11, h / 2 - 2);
        ctx.lineTo(-6, h / 2 + 22 + Math.random() * 8);
        ctx.lineTo(-1, h / 2 - 2);
        ctx.moveTo(1, h / 2 - 2);
        ctx.lineTo(6, h / 2 + 22 + Math.random() * 8);
        ctx.lineTo(11, h / 2 - 2);
        ctx.fill();
      }

      // Chassis
      ctx.fillStyle = body;
      ctx.strokeStyle = trim;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.roundRect(-w / 2, -h / 2, w, h, isPlayer ? 13 : 10);
      ctx.fill();
      ctx.stroke();

      // Racing stripe for player
      if (isPlayer) {
        ctx.fillStyle = 'rgba(255,255,255,0.85)';
        ctx.fillRect(-4, -h / 2 + 4, 8, h - 8);
      }

      // Windshield & rear window
      ctx.fillStyle = isPlayer ? '#BAE6FD' : '#334155';
      ctx.beginPath();
      ctx.roundRect(-w * 0.34, -h * 0.26, w * 0.68, h * 0.24, 5);
      ctx.fill();
      ctx.beginPath();
      ctx.roundRect(-w * 0.32, h * 0.14, w * 0.64, h * 0.16, 4);
      ctx.fill();

      // Headlights
      ctx.fillStyle = '#FEF08A';
      if (isPlayer) {
        ctx.beginPath();
        ctx.roundRect(-w * 0.38, -h / 2 + 2, 10, 5, 2);
        ctx.roundRect(w * 0.38 - 10, -h / 2 + 2, 10, 5, 2);
        ctx.fill();
        // Brake lights
        ctx.fillStyle = '#991B1B';
        ctx.fillRect(-w * 0.38, h / 2 - 5, 10, 4);
        ctx.fillRect(w * 0.38 - 10, h / 2 - 5, 10, 4);
      } else {
        ctx.fillRect(-w * 0.36, h / 2 - 6, 9, 4);
        ctx.fillRect(w * 0.36 - 9, h / 2 - 6, 9, 4);
      }

      ctx.restore();
    };

    const draw = () => {
      const s = simRef.current;
      const { w, h } = s;
      const roadW = Math.min(390, Math.max(246, w * 0.62));
      const roadLeft = (w - roadW) / 2;
      const laneW = roadW / 3;

      ctx.save();
      if (s.shake > 0) {
        ctx.translate((Math.random() - 0.5) * s.shake * 8, (Math.random() - 0.5) * s.shake * 6);
      }

      // Coastal grass left & ocean right for sunny highway vibe
      ctx.fillStyle = '#4ADE80';
      ctx.fillRect(0, 0, roadLeft, h);
      ctx.fillStyle = '#22C55E';
      ctx.fillRect(roadLeft + roadW, 0, w - (roadLeft + roadW), h);
      if (w - (roadLeft + roadW) > 100) {
        ctx.fillStyle = '#38BDF8';
        ctx.fillRect(roadLeft + roadW + 52, 0, w, h);
        // Gentle sea sparkles
        ctx.fillStyle = 'rgba(255,255,255,0.45)';
        const waveOff = (s.scroll * 0.5) % 90;
        for (let wy = -90; wy < h + 90; wy += 90) {
          ctx.beginPath();
          ctx.roundRect(roadLeft + roadW + 76, wy + waveOff, 32, 5, 3);
          ctx.fill();
        }
      }

      // Scrolling roadside trees on left shoulder
      const treeGap = 110;
      const treeOff = s.scroll % treeGap;
      for (let ty = -treeGap; ty < h + treeGap; ty += treeGap) {
        const yPos = ty + treeOff;
        if (roadLeft > 42) {
          ctx.fillStyle = '#15803D';
          ctx.beginPath();
          ctx.arc(roadLeft - 32, yPos, 20, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#16A34A';
          ctx.beginPath();
          ctx.arc(roadLeft - 36, yPos - 4, 12, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Highway asphalt
      ctx.fillStyle = '#334155';
      ctx.fillRect(roadLeft, 0, roadW, h);

      // Red/white rumble curbs
      const curbSeg = 36;
      const curbOff = s.scroll % (curbSeg * 2);
      for (let cy = -curbSeg * 2; cy < h + curbSeg * 2; cy += curbSeg) {
        const isRed = Math.floor((cy + curbSeg * 2) / curbSeg) % 2 === 0;
        ctx.fillStyle = isRed ? '#E11D48' : '#F8FAFC';
        ctx.fillRect(roadLeft - 8, cy + curbOff, 8, curbSeg);
        ctx.fillRect(roadLeft + roadW, cy + curbOff, 8, curbSeg);
      }

      // White dashed lane dividers
      ctx.fillStyle = 'rgba(248, 250, 252, 0.85)';
      const dashGap = 64;
      const dashOff = s.scroll % dashGap;
      for (let dy = -dashGap; dy < h + dashGap; dy += dashGap) {
        ctx.beginPath();
        ctx.roundRect(roadLeft + laneW - 3, dy + dashOff, 6, 30, 3);
        ctx.roundRect(roadLeft + laneW * 2 - 3, dy + dashOff, 6, 30, 3);
        ctx.fill();
      }

      // Pickups
      for (const pk of s.pickups) {
        if (pk.collected) continue;
        const px = getLaneCenterX(pk.lane, roadLeft, roadW);
        if (pk.kind === 'coin') {
          ctx.fillStyle = '#F59E0B';
          ctx.strokeStyle = '#B45309';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.arc(px, pk.y, 13, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#FEF08A';
          ctx.beginPath();
          ctx.arc(px - 2, pk.y - 2, 5, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.fillStyle = '#0284C7';
          ctx.strokeStyle = '#075985';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.roundRect(px - 12, pk.y - 14, 24, 28, 6);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#FFFFFF';
          ctx.font = 'bold 12px Fredoka, sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('N', px, pk.y + 1);
        }
      }

      // Traffic cars
      for (const tc of s.traffic) {
        const tx = getLaneCenterX(tc.lane, roadLeft, roadW);
        drawCarSprite(tx, tc.y, tc.w, tc.h, tc.color, tc.trim, false);
      }

      // Player car
      if (s.invulnTimer <= 0 || Math.floor(s.invulnTimer * 14) % 2 === 0) {
        drawCarSprite(s.carX, h - 78, 48, 82, '#E11D48', '#881337', true, s.tilt, s.nitroTimer > 0);
      }

      // Particles
      for (const p of s.particles) {
        if (!p.active) continue;
        ctx.globalAlpha = Math.max(0, 1 - p.life / p.maxLife);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      ctx.restore();
    };

    const step = (now: number) => {
      const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
      last = now;
      const s = simRef.current;
      const roadW = Math.min(390, Math.max(246, s.w * 0.62));
      const roadLeft = (s.w - roadW) / 2;

      if (phaseRef.current === 'playing') {
        s.elapsed += dt;
        const speed = getCarTrafficSpeed(s.elapsed, s.nitroTimer > 0);
        s.scroll += speed * dt;
        s.distance += speed * dt * 0.045;

        if (s.nitroTimer > 0) s.nitroTimer = Math.max(0, s.nitroTimer - dt);
        if (s.invulnTimer > 0) s.invulnTimer = Math.max(0, s.invulnTimer - dt);
        if (s.shake > 0) s.shake = Math.max(0, s.shake - dt * 4);

        const targetX = getLaneCenterX(s.targetLane, roadLeft, roadW);
        const dx = targetX - s.carX;
        s.carX += dx * Math.min(1, dt * 13);
        s.tilt = Math.max(-0.22, Math.min(0.22, dx * 0.004));

        // Spawn traffic safely (always keep at least 1 open lane)
        s.spawnTimer -= dt;
        if (s.spawnTimer <= 0) {
          const lane = Math.floor(Math.random() * 3);
          const blockedNearby = s.traffic.some((t) => t.lane === lane && t.y < 140);
          if (!blockedNearby) {
            const roll = Math.random();
            if (roll < 0.45) {
              s.traffic.push({ id: s.nextId++, lane, y: -90, w: 46, h: 78, color: '#0284C7', trim: '#075985', speedFactor: 0.52, kind: 'sedan', passed: false });
            } else if (roll < 0.78) {
              s.traffic.push({ id: s.nextId++, lane, y: -90, w: 46, h: 78, color: '#F59E0B', trim: '#B45309', speedFactor: 0.48, kind: 'taxi', passed: false });
            } else {
              s.traffic.push({ id: s.nextId++, lane, y: -115, w: 52, h: 108, color: '#15803D', trim: '#14532D', speedFactor: 0.42, kind: 'truck', passed: false });
            }
          }
          s.spawnTimer = Math.max(0.58, 1.15 - s.elapsed * 0.01) + Math.random() * 0.3;
        }

        // Spawn coins & nitro cans
        s.pickupTimer -= dt;
        if (s.pickupTimer <= 0) {
          const lane = Math.floor(Math.random() * 3);
          s.pickups.push({
            id: s.nextId++,
            lane,
            y: -40,
            kind: Math.random() < 0.25 ? 'nitro' : 'coin',
            collected: false,
          });
          s.pickupTimer = 1.2 + Math.random() * 0.7;
        }

        const pBox = { x: s.carX - 20, y: s.h - 114, w: 40, h: 72 };

        for (const tc of s.traffic) {
          tc.y += speed * tc.speedFactor * dt;
          const tx = getLaneCenterX(tc.lane, roadLeft, roadW);
          const tBox = { x: tx - tc.w * 0.42, y: tc.y - tc.h * 0.44, w: tc.w * 0.84, h: tc.h * 0.88 };
          if (rectsOverlap(pBox, tBox)) {
            if (s.nitroTimer > 0) {
              if (!tc.passed) {
                tc.passed = true;
                s.bonusScore += 25;
                tc.y = s.h + 200;
                playAudio.playSuccess();
                spawnBurst(tx, s.h - 90, '#38BDF8', 12);
              }
            } else if (s.invulnTimer <= 0 && !tc.passed) {
              tc.passed = true;
              s.lives -= 1;
              s.invulnTimer = 1.4;
              s.shake = 1.0;
              playAudio.playGentleOops();
              spawnBurst(s.carX, s.h - 86, '#E11D48', 12);
              setLives(s.lives);
              if (s.lives <= 0) {
                const total = Math.round(s.distance) + s.coinCount * 8 + s.bonusScore;
                setFinalScore(total);
                setBestSnapshot((prev) => Math.max(prev, total));
                onFinishRef.current(total);
                setPhase('gameover');
              }
            }
          }
        }
        s.traffic = s.traffic.filter((tc) => tc.y < s.h + 140);

        for (const pk of s.pickups) {
          pk.y += speed * 0.72 * dt;
          if (!pk.collected) {
            const px = getLaneCenterX(pk.lane, roadLeft, roadW);
            const pkBox = { x: px - 14, y: pk.y - 14, w: 28, h: 28 };
            if (rectsOverlap(pBox, pkBox)) {
              pk.collected = true;
              if (pk.kind === 'nitro') {
                s.nitroCharge = Math.min(100, s.nitroCharge + 35);
                playAudio.playSuccess();
                spawnBurst(px, pk.y, '#0284C7', 10);
              } else {
                s.coinCount += 1;
                s.nitroCharge = Math.min(100, s.nitroCharge + 10);
                playAudio.playTap();
                spawnBurst(px, pk.y, '#F59E0B', 7);
              }
            }
          }
        }
        s.pickups = s.pickups.filter((pk) => !pk.collected && pk.y < s.h + 60);

        for (const p of s.particles) {
          if (!p.active) continue;
          p.life += dt;
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          if (p.life >= p.maxLife) p.active = false;
        }

        hudTimer += dt;
        if (hudTimer >= 0.08) {
          hudTimer = 0;
          const total = Math.round(s.distance) + s.coinCount * 8 + s.bonusScore;
          setScore(total);
          setSpeedKmh(Math.round(speed * 0.34));
          setCoins(s.coinCount);
          setNitroPct(Math.round(s.nitroCharge));
        }
      } else if (phaseRef.current === 'title') {
        s.scroll += 120 * dt;
      }

      draw();
      rafId = window.requestAnimationFrame(step);
    };

    rafId = window.requestAnimationFrame(step);
    return () => {
      window.cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, [spawnBurst]);

  const earnedStars = calculateGameStars(finalScore, 50);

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

        {phase === 'playing' && (
          <button
            type="button"
            onClick={togglePause}
            aria-label="Pause game"
            className="w-10 h-10 rounded-xl bg-white border-2 border-[#E5DCCB] flex items-center justify-center text-[#1E293B] btn-tactile cursor-pointer"
          >
            <Pause className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* HUD */}
      <div className="mb-3 rounded-2xl bg-white border-2 border-[#E5DCCB] px-4 py-2.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-4 tabular-nums">
          <div>
            <div className="text-[11px] font-bold text-[#526072] uppercase">Score</div>
            <div className="font-display text-xl font-bold text-[#1E293B] leading-none">{score}</div>
          </div>
          <div>
            <div className="text-[11px] font-bold text-[#526072] uppercase">Speed</div>
            <div className="font-display text-xl font-bold text-[#E11D48] leading-none">{speedKmh} km/h</div>
          </div>
          <div>
            <div className="text-[11px] font-bold text-[#526072] uppercase">Coins</div>
            <div className="font-display text-xl font-bold text-[#D97706] leading-none">{coins}</div>
          </div>
        </div>

        <div className="flex items-center gap-4">
          <div className="w-24 sm:w-32">
            <div className="flex items-center justify-between text-[11px] font-bold text-[#526072]">
              <span>NITRO</span>
              <span>{nitroPct}%</span>
            </div>
            <div className="h-2.5 rounded-full bg-[#E5DCCB] overflow-hidden mt-0.5">
              <div
                className={`h-full transition-all ${nitroPct >= 100 ? 'bg-[#0284C7]' : 'bg-[#E11D48]'}`}
                style={{ width: `${nitroPct}%` }}
              />
            </div>
          </div>
          <div className="flex items-center gap-1" aria-label={`${lives} lives left`}>
            {[0, 1, 2].map((i) => (
              <span
                key={i}
                className={`inline-block w-4 h-4 rounded-full border-2 ${
                  i < lives ? 'bg-[#E11D48] border-[#9F1239]' : 'bg-[#F1F5F9] border-[#CBD5E1]'
                }`}
              />
            ))}
          </div>
        </div>
      </div>

      {/* Canvas */}
      <div
        ref={wrapRef}
        className="relative rounded-3xl border-4 border-[#E5DCCB] overflow-hidden shadow-sm bg-[#4ADE80] select-none"
      >
        <canvas ref={canvasRef} className="block w-full touch-none" />

        {phase === 'title' && (
          <div className="absolute inset-0 bg-[#1E293B]/45 flex items-center justify-center p-4">
            <div className="bg-[#FAF7F0] rounded-3xl border-4 border-[#E5DCCB] p-6 sm:p-7 max-w-sm w-full text-center shadow-xl">
              <h1 className="font-display text-3xl font-bold text-[#1E293B]">Highway Turbo</h1>
              <p className="mt-2 text-sm font-semibold text-[#526072]">
                Switch lanes past sedans, taxis, and cargo trucks. Collect gold coins and fire Nitro!
              </p>
              <div className="mt-3 text-xs font-bold text-[#526072]">
                Left / Right (A/D): Steer · Space: Nitro · Best: {bestSnapshot}
              </div>
              <button
                type="button"
                data-start="true"
                onClick={startGame}
                className="mt-5 w-full py-3 rounded-2xl bg-[#E11D48] hover:bg-[#BE123C] text-white font-display text-xl font-semibold btn-tactile cursor-pointer"
              >
                Start Driving
              </button>
            </div>
          </div>
        )}

        {phase === 'paused' && (
          <div className="absolute inset-0 bg-[#1E293B]/50 flex items-center justify-center p-4">
            <div className="bg-[#FAF7F0] rounded-3xl border-4 border-[#E5DCCB] p-6 max-w-xs w-full text-center shadow-xl">
              <h2 className="font-display text-2xl font-bold text-[#1E293B]">Paused</h2>
              <button
                type="button"
                onClick={togglePause}
                className="mt-4 w-full py-2.5 rounded-xl bg-[#E11D48] text-white font-display font-semibold btn-tactile inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <Play className="w-4 h-4" />
                Resume Race
              </button>
            </div>
          </div>
        )}

        {phase === 'gameover' && (
          <div className="absolute inset-0 bg-[#1E293B]/55 flex items-center justify-center p-4">
            <div className="bg-[#FAF7F0] rounded-3xl border-4 border-[#E5DCCB] p-6 max-w-xs w-full text-center shadow-xl">
              <h2 className="font-display text-3xl font-bold text-[#1E293B]">Finish Line!</h2>
              <div className="mt-3 font-display text-4xl font-bold text-[#E11D48] tabular-nums">{finalScore}</div>
              <div className="text-xs font-bold text-[#526072]">Best Score: {bestSnapshot}</div>
              {earnedStars > 0 && (
                <div className="mt-3 inline-flex items-center gap-1.5 text-sm font-bold text-[#B45309]">
                  <StarIcon className="w-5 h-5" />
                  +{earnedStars} {earnedStars === 1 ? 'star' : 'stars'} earned!
                </div>
              )}
              <button
                type="button"
                data-start="true"
                onClick={startGame}
                className="mt-5 w-full py-3 rounded-2xl bg-[#E11D48] hover:bg-[#BE123C] text-white font-display text-lg font-semibold btn-tactile inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                Race Again
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Touch controls */}
      {phase === 'playing' && (
        <div className="mt-3 grid grid-cols-3 gap-2.5 sm:hidden">
          <button
            type="button"
            onPointerDown={() => shiftLane(-1)}
            aria-label="Steer left"
            className="py-3.5 rounded-2xl bg-white border-2 border-[#E5DCCB] font-display font-bold text-[#1E293B] inline-flex items-center justify-center btn-tactile"
          >
            <ChevronLeft className="w-6 h-6" />
          </button>
          <button
            type="button"
            disabled={nitroPct < 100}
            onPointerDown={triggerNitro}
            className={`py-3.5 rounded-2xl font-display font-bold inline-flex items-center justify-center gap-1 btn-tactile ${
              nitroPct >= 100
                ? 'bg-[#0284C7] text-white btn-tactile-sky'
                : 'bg-[#F3EDE0] border-2 border-[#E5DCCB] text-[#94A3B8]'
            }`}
          >
            <Zap className="w-4 h-4" />
            Nitro
          </button>
          <button
            type="button"
            onPointerDown={() => shiftLane(1)}
            aria-label="Steer right"
            className="py-3.5 rounded-2xl bg-white border-2 border-[#E5DCCB] font-display font-bold text-[#1E293B] inline-flex items-center justify-center btn-tactile"
          >
            <ChevronRight className="w-6 h-6" />
          </button>
        </div>
      )}
    </div>
  );
}
