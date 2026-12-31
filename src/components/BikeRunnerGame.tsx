import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowLeft, Pause, Play, RotateCcw, Zap } from 'lucide-react';
import { playAudio } from '../utils/audio';
import { calculateBikeStars, getBikeSpeed, rectsOverlap } from '../utils/arcadeLogic';
import { StarIcon } from './StoryIcons';

interface BikeRunnerGameProps {
  bestScore: number;
  onBack: () => void;
  onFinishRun: (score: number) => void;
}

type GamePhase = 'title' | 'playing' | 'paused' | 'gameover';

interface Obstacle {
  id: number;
  kind: 'cone' | 'rock' | 'barrier' | 'ramp';
  x: number;
  w: number;
  h: number;
  yOffset: number; // distance above ground for overhead barrier
  passed: boolean;
}

interface Coin {
  id: number;
  x: number;
  y: number;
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
const GROUND_MARGIN = 64;
const GRAVITY = 1680;
const JUMP_VY = -620;
const DOUBLE_JUMP_VY = -560;
const PARTICLE_POOL = 48;

export function BikeRunnerGame({ bestScore, onBack, onFinishRun }: BikeRunnerGameProps) {
  const [phase, setPhase] = useState<GamePhase>('title');
  const [score, setScore] = useState(0);
  const [distance, setDistance] = useState(0);
  const [coins, setCoins] = useState(0);
  const [lives, setLives] = useState(MAX_LIVES);
  const [turboPct, setTurboPct] = useState(0);
  const [bestSnapshot, setBestSnapshot] = useState(bestScore);
  const [finalScore, setFinalScore] = useState(0);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const phaseRef = useRef<GamePhase>('title');
  const onFinishRef = useRef(onFinishRun);
  onFinishRef.current = onFinishRun;

  const simRef = useRef({
    w: 800,
    h: 420,
    bikeX: 145,
    bikeY: 0, // elevation above ground (0 = on road, negative = up in air)
    bikeVy: 0,
    jumpsUsed: 0,
    coyoteTimer: 0,
    jumpBuffer: 0,
    ducking: false,
    invulnTimer: 0,
    wheelAngle: 0,
    distance: 0,
    coinCount: 0,
    bonusScore: 0,
    turboCharge: 0, // 0..100
    turboTimer: 0,
    lives: MAX_LIVES,
    obstacles: [] as Obstacle[],
    coins: [] as Coin[],
    nextId: 1,
    spawnTimer: 1.0,
    coinTimer: 0.7,
    scroll: 0,
    hitstop: 0,
    shake: 0,
    keys: new Set<string>(),
    particles: Array.from({ length: PARTICLE_POOL }, (): Particle => ({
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

  const spawnDust = useCallback((x: number, y: number, color: string, count: number) => {
    const pool = simRef.current.particles;
    let n = 0;
    for (let i = 0; i < pool.length && n < count; i++) {
      const p = pool[i];
      if (!p.active) {
        p.active = true;
        p.x = x + (Math.random() - 0.5) * 14;
        p.y = y + (Math.random() - 0.5) * 8;
        p.vx = -90 - Math.random() * 140;
        p.vy = -40 - Math.random() * 110;
        p.maxLife = 0.28 + Math.random() * 0.25;
        p.life = p.maxLife;
        p.size = 4 + Math.random() * 4;
        p.color = color;
        n++;
      }
    }
  }, []);

  const triggerJump = useCallback(() => {
    if (phaseRef.current !== 'playing') return;
    simRef.current.jumpBuffer = 0.14;
  }, []);

  const triggerTurbo = useCallback(() => {
    const sim = simRef.current;
    if (phaseRef.current !== 'playing') return;
    if (sim.turboCharge >= 100 && sim.turboTimer <= 0) {
      sim.turboCharge = 0;
      sim.turboTimer = 3.2;
      setTurboPct(0);
      playAudio.playSuccess();
      spawnDust(sim.bikeX - 24, sim.h - GROUND_MARGIN - 20 + sim.bikeY, '#F59E0B', 14);
    }
  }, [spawnDust]);

  const startGame = useCallback(() => {
    const sim = simRef.current;
    sim.bikeY = 0;
    sim.bikeVy = 0;
    sim.jumpsUsed = 0;
    sim.coyoteTimer = 0;
    sim.jumpBuffer = 0;
    sim.ducking = false;
    sim.invulnTimer = 0;
    sim.distance = 0;
    sim.coinCount = 0;
    sim.bonusScore = 0;
    sim.turboCharge = 0;
    sim.turboTimer = 0;
    sim.lives = MAX_LIVES;
    sim.obstacles = [];
    sim.coins = [];
    sim.spawnTimer = 1.05;
    sim.coinTimer = 0.55;
    sim.hitstop = 0;
    sim.shake = 0;
    sim.keys.clear();
    sim.particles.forEach((p) => (p.active = false));
    setScore(0);
    setDistance(0);
    setCoins(0);
    setLives(MAX_LIVES);
    setTurboPct(0);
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
        return;
      }
      if ((e.key === 'p' || e.key === 'P' || e.key === 'Escape') && (phaseRef.current === 'playing' || phaseRef.current === 'paused')) {
        e.preventDefault();
        togglePause();
        return;
      }
      if (phaseRef.current === 'playing') {
        if (e.key === ' ' || e.key === 'ArrowUp' || k === 'w') {
          e.preventDefault();
          if (!e.repeat) triggerJump();
        }
        if (e.key === 'ArrowDown' || k === 's') {
          e.preventDefault();
          simRef.current.ducking = true;
        }
        if (e.key === 'Shift' || e.key === 'ArrowRight' || k === 'd') {
          triggerTurbo();
        }
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      simRef.current.keys.delete(k);
      if (e.key === 'ArrowDown' || k === 's') {
        simRef.current.ducking = false;
      }
      // Variable jump height cut when releasing jump early
      if ((e.key === ' ' || e.key === 'ArrowUp' || k === 'w') && simRef.current.bikeVy < -180) {
        simRef.current.bikeVy *= 0.55;
      }
    };
    const clearAll = () => {
      simRef.current.keys.clear();
      simRef.current.ducking = false;
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', clearAll);
    document.addEventListener('visibilitychange', clearAll);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', clearAll);
      document.removeEventListener('visibilitychange', clearAll);
    };
  }, [startGame, togglePause, triggerJump, triggerTurbo]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const wrap = wrapRef.current;
    if (!canvas || !wrap) return;

    const resize = () => {
      const rect = wrap.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.max(320, Math.round(rect.width));
      const h = Math.max(340, Math.round(rect.height));
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      const ctx = canvas.getContext('2d');
      ctx?.setTransform(dpr, 0, 0, dpr, 0, 0);
      simRef.current.w = w;
      simRef.current.h = h;
      simRef.current.bikeX = Math.max(84, Math.min(165, w * 0.2));
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(wrap);

    const ctx = canvas.getContext('2d');
    if (!ctx) return () => ro.disconnect();

    let rafId = 0;
    let lastTime = performance.now();
    let hudSyncAccum = 0;

    const drawFrame = (now: number) => {
      const rawDt = (now - lastTime) / 1000;
      lastTime = now;
      const dt = Math.min(Math.max(rawDt, 0), 0.05);
      const sim = simRef.current;
      const groundY = sim.h - GROUND_MARGIN;

      if (phaseRef.current === 'playing') {
        if (sim.hitstop > 0) {
          sim.hitstop = Math.max(0, sim.hitstop - dt);
        } else {
          const boosting = sim.turboTimer > 0;
          if (boosting) {
            sim.turboTimer = Math.max(0, sim.turboTimer - dt);
          }
          const speed = getBikeSpeed(sim.distance, boosting);
          sim.scroll += speed * dt;
          sim.wheelAngle += (speed / 22) * dt;
          sim.distance += (speed * dt) / 28;
          sim.invulnTimer = Math.max(0, sim.invulnTimer - dt);

          // Grounded coyote time + jump buffer
          if (sim.bikeY >= 0) {
            sim.coyoteTimer = 0.1;
            sim.jumpsUsed = 0;
          } else {
            sim.coyoteTimer = Math.max(0, sim.coyoteTimer - dt);
          }
          if (sim.jumpBuffer > 0) {
            sim.jumpBuffer = Math.max(0, sim.jumpBuffer - dt);
            if (sim.coyoteTimer > 0) {
              sim.bikeVy = JUMP_VY;
              sim.jumpsUsed = 1;
              sim.coyoteTimer = 0;
              sim.jumpBuffer = 0;
              playAudio.playTone(340, 0.11, 'triangle', 0.1);
              spawnDust(sim.bikeX - 18, groundY, '#E5DCCB', 7);
            } else if (sim.jumpsUsed < 2) {
              sim.bikeVy = DOUBLE_JUMP_VY;
              sim.jumpsUsed = 2;
              sim.jumpBuffer = 0;
              playAudio.playTone(490, 0.12, 'triangle', 0.1);
              spawnDust(sim.bikeX - 14, groundY + sim.bikeY, '#FEF3C7', 8);
            }
          }

          // Vertical physics
          sim.bikeVy += GRAVITY * dt;
          sim.bikeY += sim.bikeVy * dt;
          if (sim.bikeY > 0) {
            if (sim.bikeVy > 260) {
              spawnDust(sim.bikeX, groundY, '#D6CBB8', 6);
            }
            sim.bikeY = 0;
            sim.bikeVy = 0;
          }

          // Spawn obstacles
          sim.spawnTimer -= dt;
          if (sim.spawnTimer <= 0) {
            const roll = Math.random();
            let obs: Obstacle;
            if (roll < 0.22) {
              obs = { id: sim.nextId++, kind: 'ramp', x: sim.w + 40, w: 68, h: 32, yOffset: 0, passed: false };
            } else if (roll < 0.44 && sim.distance > 20) {
              obs = { id: sim.nextId++, kind: 'barrier', x: sim.w + 40, w: 54, h: 46, yOffset: 54, passed: false };
            } else if (roll < 0.72) {
              obs = { id: sim.nextId++, kind: 'cone', x: sim.w + 40, w: 34, h: 42, yOffset: 0, passed: false };
            } else {
              obs = { id: sim.nextId++, kind: 'rock', x: sim.w + 40, w: 46, h: 36, yOffset: 0, passed: false };
            }
            sim.obstacles.push(obs);
            const minGap = Math.max(0.88, 1.55 - sim.distance * 0.002);
            sim.spawnTimer = minGap + Math.random() * 0.55;
          }

          // Spawn gold coin arcs
          sim.coinTimer -= dt;
          if (sim.coinTimer <= 0) {
            const baseX = sim.w + 50;
            const high = Math.random() < 0.45;
            for (let i = 0; i < 3; i++) {
              sim.coins.push({
                id: sim.nextId++,
                x: baseX + i * 44,
                y: groundY - (high ? 105 + Math.sin((i / 2) * Math.PI) * 32 : 48),
                collected: false,
              });
            }
            sim.coinTimer = 1.6 + Math.random() * 0.9;
          }

          // Player hitbox
          const pH = sim.ducking && sim.bikeY === 0 ? 40 : 66;
          const pBox = {
            x: sim.bikeX - 20,
            y: groundY + sim.bikeY - pH,
            w: 44,
            h: pH - 4,
          };

          // Update obstacles & collisions
          const nextObs: Obstacle[] = [];
          for (const obs of sim.obstacles) {
            obs.x -= speed * dt;
            const oBox = {
              x: obs.x + 5,
              y: groundY - obs.yOffset - obs.h + 4,
              w: obs.w - 10,
              h: obs.h - 4,
            };

            if (rectsOverlap(pBox, oBox)) {
              if (obs.kind === 'ramp') {
                if (sim.bikeY >= -16) {
                  sim.bikeVy = -700;
                  sim.jumpsUsed = 1;
                  sim.bonusScore += 15;
                  playAudio.playStarCatch();
                  spawnDust(obs.x + obs.w * 0.5, groundY - 24, '#FDE047', 10);
                }
              } else if (boosting) {
                // Smash through obstacles during Turbo Boost!
                sim.bonusScore += 20;
                spawnDust(obs.x + obs.w * 0.5, oBox.y + 16, '#F59E0B', 12);
                playAudio.playStarCatch();
                continue;
              } else if (sim.invulnTimer <= 0) {
                sim.lives -= 1;
                sim.invulnTimer = 1.25;
                sim.hitstop = 0.06;
                sim.shake = 1;
                spawnDust(sim.bikeX, groundY + sim.bikeY - 30, '#E11D48', 14);
                playAudio.playGentleOops();
                setLives(sim.lives);
                if (sim.lives <= 0) {
                  const total = Math.floor(sim.distance) + sim.coinCount * 5 + sim.bonusScore;
                  setFinalScore(total);
                  setBestSnapshot((prev) => Math.max(prev, total));
                  onFinishRef.current(total);
                  setPhase('gameover');
                }
                continue;
              }
            } else if (!obs.passed && obs.x + obs.w < sim.bikeX - 24 && obs.kind !== 'ramp') {
              obs.passed = true;
              sim.bonusScore += 5;
            }
            if (obs.x + obs.w > -40) nextObs.push(obs);
          }
          sim.obstacles = nextObs;

          // Update coins
          const nextCoins: Coin[] = [];
          for (const c of sim.coins) {
            c.x -= speed * dt;
            if (!c.collected && rectsOverlap(pBox, { x: c.x - 14, y: c.y - 14, w: 28, h: 28 })) {
              c.collected = true;
              sim.coinCount += 1;
              sim.turboCharge = Math.min(100, sim.turboCharge + 14);
              playAudio.playTone(740 + Math.random() * 90, 0.08, 'triangle', 0.09);
              spawnDust(c.x, c.y, '#FACC15', 5);
              continue;
            }
            if (c.x > -30) nextCoins.push(c);
          }
          sim.coins = nextCoins;

          if (boosting && Math.random() < 0.55) {
            spawnDust(sim.bikeX - 30, groundY + sim.bikeY - 22, '#F59E0B', 2);
          }
        }
      } else {
        // Gentle idle roll on title screen
        sim.scroll += 110 * dt;
        sim.wheelAngle += 4.2 * dt;
      }

      sim.shake = Math.max(0, sim.shake - dt * 3.5);

      for (const p of sim.particles) {
        if (!p.active) continue;
        p.life -= dt;
        if (p.life <= 0) {
          p.active = false;
          continue;
        }
        p.vy += 420 * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
      }

      // Throttled React HUD sync (~10Hz)
      hudSyncAccum += dt;
      if (phaseRef.current === 'playing' && hudSyncAccum >= 0.1) {
        hudSyncAccum = 0;
        const total = Math.floor(sim.distance) + sim.coinCount * 5 + sim.bonusScore;
        setScore(total);
        setDistance(Math.floor(sim.distance));
        setCoins(sim.coinCount);
        setTurboPct(Math.round(sim.turboCharge));
      }

      // Render world
      ctx.save();
      if (sim.shake > 0) {
        const mag = sim.shake * sim.shake * 8;
        ctx.translate((Math.random() - 0.5) * mag, (Math.random() - 0.5) * mag);
      }

      // Sky gradient
      const sky = ctx.createLinearGradient(0, 0, 0, groundY);
      sky.addColorStop(0, '#7DD3FC');
      sky.addColorStop(0.65, '#E0F2FE');
      sky.addColorStop(1, '#FEF3C7');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, sim.w, sim.h);

      // Sun
      ctx.fillStyle = '#FDE047';
      ctx.beginPath();
      ctx.arc(sim.w - 92, 74, 34, 0, Math.PI * 2);
      ctx.fill();

      // Parallax distant mountains
      ctx.fillStyle = '#93C5FD';
      ctx.beginPath();
      ctx.moveTo(0, groundY);
      const mOffset = -(sim.scroll * 0.12) % 240;
      for (let x = mOffset - 240; x < sim.w + 260; x += 240) {
        ctx.lineTo(x + 120, groundY - 125);
        ctx.lineTo(x + 240, groundY - 26);
      }
      ctx.lineTo(sim.w, groundY);
      ctx.closePath();
      ctx.fill();

      // Rolling green hills + pines
      ctx.fillStyle = '#4ADE80';
      ctx.beginPath();
      ctx.moveTo(0, groundY);
      const hOffset = -(sim.scroll * 0.28) % 200;
      for (let x = hOffset - 200; x < sim.w + 220; x += 200) {
        ctx.quadraticCurveTo(x + 100, groundY - 72, x + 200, groundY - 14);
      }
      ctx.lineTo(sim.w, groundY);
      ctx.closePath();
      ctx.fill();

      // Roadside pine trees
      const treeOffset = -(sim.scroll * 0.55) % 170;
      for (let x = treeOffset - 170; x < sim.w + 180; x += 170) {
        ctx.fillStyle = '#78350F';
        ctx.fillRect(x + 36, groundY - 40, 8, 40);
        ctx.fillStyle = '#15803D';
        ctx.beginPath();
        ctx.moveTo(x + 40, groundY - 88);
        ctx.lineTo(x + 18, groundY - 34);
        ctx.lineTo(x + 62, groundY - 34);
        ctx.closePath();
        ctx.fill();
      }

      // Road surface
      ctx.fillStyle = '#334155';
      ctx.fillRect(0, groundY, sim.w, GROUND_MARGIN);
      ctx.fillStyle = '#16A34A';
      ctx.fillRect(0, groundY - 4, sim.w, 6);

      // Scrolling road dashes
      ctx.fillStyle = '#F8FAFC';
      const dashOff = -(sim.scroll % 84);
      for (let x = dashOff; x < sim.w + 84; x += 84) {
        ctx.fillRect(x, groundY + 26, 42, 6);
      }

      // Coins
      for (const c of sim.coins) {
        if (c.collected) continue;
        const bob = Math.sin(now * 0.008 + c.id) * 3;
        ctx.fillStyle = '#FACC15';
        ctx.strokeStyle = '#B45309';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(c.x, c.y + bob, 12, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#FEF9C3';
        ctx.beginPath();
        ctx.arc(c.x - 3, c.y + bob - 3, 3.5, 0, Math.PI * 2);
        ctx.fill();
      }

      // Obstacles
      for (const obs of sim.obstacles) {
        const oy = groundY - obs.yOffset;
        if (obs.kind === 'cone') {
          ctx.fillStyle = '#F97316';
          ctx.strokeStyle = '#9A3412';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.moveTo(obs.x + obs.w / 2, oy - obs.h);
          ctx.lineTo(obs.x + 2, oy);
          ctx.lineTo(obs.x + obs.w - 2, oy);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(obs.x + 9, oy - 22, obs.w - 18, 6);
        } else if (obs.kind === 'rock') {
          ctx.fillStyle = '#64748B';
          ctx.strokeStyle = '#334155';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.moveTo(obs.x, oy);
          ctx.lineTo(obs.x + 8, oy - obs.h + 6);
          ctx.lineTo(obs.x + obs.w * 0.65, oy - obs.h);
          ctx.lineTo(obs.x + obs.w, oy - obs.h * 0.4);
          ctx.lineTo(obs.x + obs.w, oy);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        } else if (obs.kind === 'ramp') {
          ctx.fillStyle = '#D97706';
          ctx.strokeStyle = '#78350F';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.moveTo(obs.x, oy);
          ctx.lineTo(obs.x + obs.w, oy - obs.h);
          ctx.lineTo(obs.x + obs.w, oy);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        } else {
          // Overhead barrier to duck under!
          ctx.fillStyle = '#78350F';
          ctx.fillRect(obs.x + 6, oy - obs.h - 24, 6, obs.yOffset + obs.h + 24);
          ctx.fillStyle = '#E11D48';
          ctx.strokeStyle = '#881337';
          ctx.lineWidth = 3;
          ctx.fillRect(obs.x, oy - obs.h, obs.w, obs.h);
          ctx.strokeRect(obs.x, oy - obs.h, obs.w, obs.h);
          ctx.fillStyle = '#FDE047';
          ctx.fillRect(obs.x + 8, oy - obs.h + 14, obs.w - 16, 12);
        }
      }

      // Cyclist & Bicycle
      const blinking = sim.invulnTimer > 0 && Math.floor(now * 0.02) % 2 === 0;
      if (!blinking) {
        ctx.save();
        ctx.translate(sim.bikeX, groundY + sim.bikeY);
        const tilt = sim.bikeY < 0 ? Math.max(-0.22, Math.min(0.24, sim.bikeVy * 0.00032)) : sim.turboTimer > 0 ? -0.1 : 0;
        ctx.rotate(tilt);

        const drawWheel = (wx: number, wy: number) => {
          ctx.strokeStyle = '#0F172A';
          ctx.lineWidth = 5;
          ctx.beginPath();
          ctx.arc(wx, wy, 15, 0, Math.PI * 2);
          ctx.stroke();
          ctx.strokeStyle = '#CBD5E1';
          ctx.lineWidth = 1.6;
          for (let i = 0; i < 4; i++) {
            const a = sim.wheelAngle + (i * Math.PI) / 4;
            ctx.beginPath();
            ctx.moveTo(wx - Math.cos(a) * 12, wy - Math.sin(a) * 12);
            ctx.lineTo(wx + Math.cos(a) * 12, wy + Math.sin(a) * 12);
            ctx.stroke();
          }
        };

        drawWheel(-18, -16);
        drawWheel(22, -16);

        // Bike frame (blue)
        ctx.strokeStyle = sim.turboTimer > 0 ? '#F59E0B' : '#0284C7';
        ctx.lineWidth = 4.5;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.beginPath();
        ctx.moveTo(-18, -16);
        ctx.lineTo(2, -16);
        ctx.lineTo(14, -34);
        ctx.lineTo(-8, -34);
        ctx.closePath();
        ctx.moveTo(22, -16);
        ctx.lineTo(14, -38);
        ctx.lineTo(20, -40);
        ctx.stroke();

        // Rider body (duck lowers torso!)
        const duckOffset = sim.ducking && sim.bikeY === 0 ? 18 : 0;
        // Fluttering red scarf
        ctx.strokeStyle = '#E11D48';
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.moveTo(-4, -52 + duckOffset);
        ctx.quadraticCurveTo(-22, -56 + duckOffset + Math.sin(now * 0.018) * 6, -34, -46 + duckOffset);
        ctx.stroke();

        // Torso
        ctx.fillStyle = '#FACC15';
        ctx.strokeStyle = '#78350F';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.roundRect(-10, -52 + duckOffset, 18, 22 - duckOffset * 0.3, 6);
        ctx.fill();
        ctx.stroke();

        // Head + red helmet
        ctx.fillStyle = '#FED7AA';
        ctx.beginPath();
        ctx.arc(2, -62 + duckOffset, 10, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#E11D48';
        ctx.beginPath();
        ctx.arc(1, -65 + duckOffset, 11, Math.PI, 0, false);
        ctx.fill();
        ctx.fillRect(-10, -65 + duckOffset, 24, 4);

        ctx.restore();
      }

      // Particles
      for (const p of sim.particles) {
        if (!p.active) continue;
        const alpha = Math.max(0, p.life / p.maxLife);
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
  }, [spawnDust]);

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-5 sm:py-6">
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

      {/* Live HUD strip */}
      <div className="mb-3 px-5 py-3 rounded-2xl bg-white border-2 border-[#E5DCCB] flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-6">
          <div>
            <div className="text-[11px] font-bold text-[#526072]">SCORE</div>
            <div className="font-display text-2xl font-bold text-[#1E293B] tabular-nums" data-testid="bike-score">{score}</div>
          </div>
          <div>
            <div className="text-[11px] font-bold text-[#526072]">DIST</div>
            <div className="font-display text-2xl font-bold text-[#0284C7] tabular-nums">{distance}m</div>
          </div>
          <div>
            <div className="text-[11px] font-bold text-[#526072]">COINS</div>
            <div className="font-display text-2xl font-bold text-[#D97706] tabular-nums">{coins}</div>
          </div>
        </div>

        <div className="flex items-center gap-5">
          <div className="w-28 sm:w-36">
            <div className="flex items-center justify-between text-[11px] font-bold text-[#526072] mb-1">
              <span>TURBO</span>
              <span className="tabular-nums">{turboPct}%</span>
            </div>
            <div className="h-3 rounded-full bg-[#E5DCCB] overflow-hidden">
              <div
                className={`h-full rounded-full transition-[width] duration-150 ${turboPct >= 100 ? 'bg-[#F59E0B]' : 'bg-[#0284C7]'}`}
                style={{ width: `${turboPct}%` }}
              />
            </div>
          </div>

          <div className="flex items-center gap-1" aria-label={`${lives} hearts left`}>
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
      </div>

      {/* Canvas Stage */}
      <div
        ref={wrapRef}
        className="relative w-full h-[380px] sm:h-[430px] rounded-3xl border-4 border-[#E5DCCB] overflow-hidden shadow-md bg-[#E0F2FE] touch-none"
      >
        <canvas
          ref={canvasRef}
          tabIndex={0}
          data-testid="bike-runner-canvas"
          onPointerDown={triggerJump}
          className="block w-full h-full focus:outline-none"
          aria-label="Turbo Bike Runner game canvas"
        />

        {phase === 'title' && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#FAF7F0]/86 p-6 text-center">
            <h1 className="font-display text-4xl sm:text-5xl font-bold text-[#1E293B]">
              Turbo Bike Runner
            </h1>
            <p className="mt-2 max-w-md text-base font-semibold text-[#526072]">
              Jump over cones, ride wooden stunt ramps, duck under overhead signs, and charge your Turbo Boost!
            </p>
            <button
              type="button"
              data-start="true"
              onClick={startGame}
              className="mt-6 px-8 py-3.5 rounded-2xl bg-[#0284C7] hover:bg-[#0369A1] text-white font-display text-xl font-semibold btn-tactile btn-tactile-sky cursor-pointer"
            >
              Start Ride
            </button>
            <p className="mt-4 text-xs font-bold text-[#526072]">
              Space / Up: Jump (Double Jump!) · Down: Duck · Shift: Turbo · P: Pause
            </p>
          </div>
        )}

        {phase === 'paused' && (
          <div className="absolute inset-0 flex items-center justify-center bg-[#1E293B]/45 p-6">
            <div className="bg-[#FAF7F0] rounded-3xl border-4 border-[#E5DCCB] p-7 max-w-xs w-full text-center shadow-xl">
              <h2 className="font-display text-3xl font-bold text-[#1E293B]">Paused</h2>
              <p className="mt-1 text-sm font-semibold text-[#526072] tabular-nums">Score: {score}</p>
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
              <h2 className="font-display text-3xl font-bold text-[#1E293B]">Awesome Ride!</h2>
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
                {calculateBikeStars(finalScore) > 0
                  ? `You earned ${calculateBikeStars(finalScore)} star(s)!`
                  : 'Reach 60 points to earn your first racing star!'}
              </p>
              <button
                type="button"
                data-start="true"
                onClick={startGame}
                className="mt-5 w-full inline-flex items-center justify-center gap-2 py-3 rounded-2xl bg-[#0284C7] hover:bg-[#0369A1] text-white font-display text-lg font-semibold btn-tactile btn-tactile-sky cursor-pointer"
              >
                <RotateCcw className="w-5 h-5" />
                Ride Again
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Touch Controls */}
      <div className="mt-3 grid grid-cols-3 gap-3 sm:hidden">
        <button
          type="button"
          onPointerDown={() => (simRef.current.ducking = true)}
          onPointerUp={() => (simRef.current.ducking = false)}
          onPointerLeave={() => (simRef.current.ducking = false)}
          className="h-12 rounded-2xl bg-white border-2 border-[#E5DCCB] font-display font-bold text-[#1E293B]"
        >
          Duck
        </button>
        <button
          type="button"
          onPointerDown={triggerJump}
          className="h-12 rounded-2xl bg-[#0284C7] text-white font-display font-bold"
        >
          Jump
        </button>
        <button
          type="button"
          onPointerDown={triggerTurbo}
          className="h-12 rounded-2xl bg-[#F59E0B] text-white font-display font-bold inline-flex items-center justify-center gap-1"
        >
          <Zap className="w-4 h-4" /> Turbo
        </button>
      </div>
    </div>
  );
}
