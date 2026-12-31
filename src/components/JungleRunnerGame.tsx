import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowLeft, Pause, Play, RotateCcw, Zap } from 'lucide-react';
import { playAudio } from '../utils/audio';
import { rectsOverlap } from '../utils/arcadeLogic';
import { calculateGameStars, getRunnerSpeed } from '../utils/extraGamesLogic';
import { StarIcon } from './StoryIcons';

interface JungleRunnerGameProps {
  bestScore: number;
  onBack: () => void;
  onFinishRun: (score: number) => void;
}

type GamePhase = 'title' | 'playing' | 'paused' | 'gameover';

interface Obstacle {
  id: number;
  kind: 'log' | 'hurdle' | 'branch' | 'spring';
  x: number;
  w: number;
  h: number;
  yOffset: number;
  passed: boolean;
}

interface Collectible {
  id: number;
  x: number;
  y: number;
  collected: boolean;
  kind: 'star' | 'apple';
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
const GROUND_MARGIN = 62;
const GRAVITY = 1760;
const JUMP_VY = -640;
const DOUBLE_JUMP_VY = -575;
const SPRING_VY = -820;
const PARTICLE_POOL = 42;

export function JungleRunnerGame({ bestScore, onBack, onFinishRun }: JungleRunnerGameProps) {
  const [phase, setPhase] = useState<GamePhase>('title');
  const [score, setScore] = useState(0);
  const [distance, setDistance] = useState(0);
  const [gems, setGems] = useState(0);
  const [lives, setLives] = useState(MAX_LIVES);
  const [dashPct, setDashPct] = useState(0);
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
    x: 142,
    y: 0,
    vy: 0,
    jumpsUsed: 0,
    coyoteTimer: 0,
    jumpBuffer: 0,
    sliding: false,
    invulnTimer: 0,
    stridePhase: 0,
    elapsed: 0,
    distance: 0,
    gemCount: 0,
    bonusScore: 0,
    dashCharge: 0,
    dashTimer: 0,
    lives: MAX_LIVES,
    obstacles: [] as Obstacle[],
    items: [] as Collectible[],
    nextId: 1,
    spawnTimer: 0.9,
    itemTimer: 0.6,
    scroll: 0,
    hitstop: 0,
    shake: 0,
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

  const spawnBurst = useCallback((x: number, y: number, color: string, count: number) => {
    const pool = simRef.current.particles;
    let made = 0;
    for (let i = 0; i < pool.length && made < count; i++) {
      if (!pool[i].active) {
        const angle = -Math.PI * 0.15 - Math.random() * Math.PI * 0.7;
        const speed = 70 + Math.random() * 190;
        pool[i].active = true;
        pool[i].x = x;
        pool[i].y = y;
        pool[i].vx = Math.cos(angle) * speed;
        pool[i].vy = Math.sin(angle) * speed;
        pool[i].life = 0;
        pool[i].maxLife = 0.28 + Math.random() * 0.25;
        pool[i].size = 3 + Math.random() * 4;
        pool[i].color = color;
        made++;
      }
    }
  }, []);

  const triggerJump = useCallback(() => {
    const s = simRef.current;
    if (phaseRef.current !== 'playing') return;
    s.jumpBuffer = 0.14;
  }, []);

  const triggerDash = useCallback(() => {
    const s = simRef.current;
    if (phaseRef.current !== 'playing') return;
    if (s.dashCharge >= 100 && s.dashTimer <= 0) {
      s.dashCharge = 0;
      s.dashTimer = 3.2;
      setDashPct(0);
      playAudio.playFanfare();
      spawnBurst(s.x, s.h - GROUND_MARGIN + s.y - 34, '#0284C7', 14);
    }
  }, [spawnBurst]);

  const startGame = useCallback(() => {
    const s = simRef.current;
    s.y = 0;
    s.vy = 0;
    s.jumpsUsed = 0;
    s.coyoteTimer = 0;
    s.jumpBuffer = 0;
    s.sliding = false;
    s.invulnTimer = 0;
    s.stridePhase = 0;
    s.elapsed = 0;
    s.distance = 0;
    s.gemCount = 0;
    s.bonusScore = 0;
    s.dashCharge = 0;
    s.dashTimer = 0;
    s.lives = MAX_LIVES;
    s.obstacles = [];
    s.items = [];
    s.spawnTimer = 0.85;
    s.itemTimer = 0.45;
    s.hitstop = 0;
    s.shake = 0;
    for (const p of s.particles) p.active = false;

    setScore(0);
    setDistance(0);
    setGems(0);
    setLives(MAX_LIVES);
    setDashPct(0);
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
      if (e.key === 'ArrowUp' || e.key === ' ' || e.key === 'w' || e.key === 'W') {
        e.preventDefault();
        if (phaseRef.current === 'title' || phaseRef.current === 'gameover') {
          startGame();
        } else {
          triggerJump();
        }
      } else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') {
        e.preventDefault();
        simRef.current.sliding = true;
      } else if (e.key === 'Shift' || e.key === 'e' || e.key === 'E' || e.key === 'ArrowRight') {
        if (phaseRef.current === 'playing') {
          e.preventDefault();
          triggerDash();
        }
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') {
        simRef.current.sliding = false;
      }
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [startGame, togglePause, triggerDash, triggerJump]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const wrap = wrapRef.current;
    if (!canvas || !wrap) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const resize = () => {
      const rect = wrap.getBoundingClientRect();
      const w = Math.max(320, Math.round(rect.width));
      const h = Math.max(300, Math.round(Math.min(440, Math.max(340, rect.width * 0.48))));
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      simRef.current.w = w;
      simRef.current.h = h;
      simRef.current.x = w < 500 ? 84 : 142;
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(wrap);

    let rafId = 0;
    let last = performance.now();
    let hudTimer = 0;

    const drawRunner = (x: number, groundY: number, elev: number, stride: number, sliding: boolean, dashing: boolean, invuln: number) => {
      ctx.save();
      if (invuln > 0 && Math.floor(invuln * 14) % 2 === 0) ctx.globalAlpha = 0.5;
      const footY = groundY + elev;

      // Ground contact shadow
      const shadowScale = Math.max(0.35, 1 + elev / 200);
      ctx.fillStyle = 'rgba(15, 23, 42, 0.24)';
      ctx.beginPath();
      ctx.ellipse(x, groundY + 4, 24 * shadowScale, 6 * shadowScale, 0, 0, Math.PI * 2);
      ctx.fill();

      // Dash wind trail
      if (dashing) {
        ctx.fillStyle = 'rgba(56, 189, 248, 0.36)';
        ctx.beginPath();
        ctx.ellipse(x - 16, footY - 30, 32, 18, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      if (sliding) {
        // Sliding pose under low branches
        ctx.fillStyle = '#0F766E';
        ctx.beginPath();
        ctx.roundRect(x - 28, footY - 22, 46, 16, 8);
        ctx.fill();
        // Legs stretched forward
        ctx.fillStyle = '#1E293B';
        ctx.fillRect(x + 8, footY - 12, 22, 8);
        // Sneakers
        ctx.fillStyle = '#E11D48';
        ctx.beginPath();
        ctx.roundRect(x + 24, footY - 14, 14, 11, 4);
        ctx.fill();
        // Head + headband
        ctx.fillStyle = '#FDBA74';
        ctx.beginPath();
        ctx.arc(x - 20, footY - 22, 11, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#1E293B';
        ctx.beginPath();
        ctx.arc(x - 23, footY - 24, 10, Math.PI * 0.8, Math.PI * 2.1);
        ctx.fill();
        ctx.fillStyle = '#E11D48';
        ctx.fillRect(x - 31, footY - 26, 20, 4);
        ctx.restore();
        return;
      }

      const swing = elev < -2 ? 0.55 : Math.sin(stride) * 0.85;
      const bob = elev < -2 ? 0 : Math.abs(Math.sin(stride)) * 3.5;
      const hipY = footY - 26 - bob;
      const shoulderY = hipY - 22;

      // Back leg
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 7.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(x - 2, hipY);
      ctx.lineTo(x - 2 - Math.sin(swing) * 18, footY - 6);
      ctx.stroke();
      ctx.fillStyle = '#BE123C';
      ctx.beginPath();
      ctx.roundRect(x - 8 - Math.sin(swing) * 18, footY - 9, 14, 8, 3);
      ctx.fill();

      // Back arm
      ctx.strokeStyle = '#0D9488';
      ctx.lineWidth = 6.5;
      ctx.beginPath();
      ctx.moveTo(x, shoulderY + 3);
      ctx.lineTo(x + Math.sin(swing) * 15, shoulderY + 17);
      ctx.stroke();

      // Torso (teal hoodie)
      ctx.fillStyle = dashing ? '#0284C7' : '#0F766E';
      ctx.strokeStyle = '#115E59';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.roundRect(x - 11, shoulderY, 22, 27, 8);
      ctx.fill();
      ctx.stroke();

      // Front leg
      ctx.strokeStyle = '#1E293B';
      ctx.lineWidth = 7.5;
      ctx.beginPath();
      ctx.moveTo(x + 2, hipY);
      ctx.lineTo(x + 2 + Math.sin(swing) * 20, footY - 6);
      ctx.stroke();
      ctx.fillStyle = '#E11D48';
      ctx.beginPath();
      ctx.roundRect(x - 3 + Math.sin(swing) * 20, footY - 9, 15, 8, 3);
      ctx.fill();

      // Front arm
      ctx.strokeStyle = '#14B8A6';
      ctx.lineWidth = 6.5;
      ctx.beginPath();
      ctx.moveTo(x + 2, shoulderY + 4);
      ctx.lineTo(x + 2 - Math.sin(swing) * 16, shoulderY + 18);
      ctx.stroke();

      // Head
      ctx.fillStyle = '#FDBA74';
      ctx.beginPath();
      ctx.arc(x + 2, shoulderY - 12, 12, 0, Math.PI * 2);
      ctx.fill();
      // Hair
      ctx.fillStyle = '#1E293B';
      ctx.beginPath();
      ctx.arc(x - 1, shoulderY - 15, 11.5, Math.PI * 0.85, Math.PI * 2.08);
      ctx.fill();
      // Eye
      ctx.fillStyle = '#1E293B';
      ctx.beginPath();
      ctx.arc(x + 8, shoulderY - 12, 2, 0, Math.PI * 2);
      ctx.fill();
      // Fluttering red headband
      ctx.fillStyle = '#E11D48';
      ctx.fillRect(x - 10, shoulderY - 18, 24, 5);
      ctx.strokeStyle = '#E11D48';
      ctx.lineWidth = 4;
      const tailWave = Math.sin(stride * 1.4) * 5;
      ctx.beginPath();
      ctx.moveTo(x - 10, shoulderY - 16);
      ctx.quadraticCurveTo(x - 22, shoulderY - 19 + tailWave, x - 33, shoulderY - 11 - tailWave * 0.5);
      ctx.stroke();

      ctx.restore();
    };

    const draw = () => {
      const s = simRef.current;
      const { w, h } = s;
      const groundY = h - GROUND_MARGIN;

      ctx.save();
      if (s.shake > 0) {
        ctx.translate((Math.random() - 0.5) * s.shake * 8, (Math.random() - 0.5) * s.shake * 6);
      }

      // Warm sunny sky
      const sky = ctx.createLinearGradient(0, 0, 0, groundY);
      sky.addColorStop(0, '#7DD3FC');
      sky.addColorStop(0.58, '#E0F2FE');
      sky.addColorStop(1, '#FEF9C3');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, w, groundY);

      // Sun
      ctx.fillStyle = '#FDE047';
      ctx.beginPath();
      ctx.arc(w - 86, 68, 30, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(253, 224, 71, 0.25)';
      ctx.beginPath();
      ctx.arc(w - 86, 68, 44, 0, Math.PI * 2);
      ctx.fill();

      // Soft clouds
      ctx.fillStyle = 'rgba(255,255,255,0.88)';
      for (let i = 0; i < 4; i++) {
        const cx = ((i * 290 - s.scroll * 0.1) % (w + 220) + (w + 220)) % (w + 220) - 90;
        const cy = 54 + (i % 2) * 34;
        ctx.beginPath();
        ctx.arc(cx, cy, 18, 0, Math.PI * 2);
        ctx.arc(cx + 18, cy - 6, 22, 0, Math.PI * 2);
        ctx.arc(cx + 38, cy, 16, 0, Math.PI * 2);
        ctx.fill();
      }

      // Far emerald jungle canopy
      ctx.fillStyle = '#6EE7B7';
      ctx.beginPath();
      ctx.moveTo(0, groundY);
      const hillStep = 140;
      const hillOff = (s.scroll * 0.18) % hillStep;
      for (let x = -hillStep; x <= w + hillStep; x += hillStep) {
        const px = x - hillOff;
        ctx.quadraticCurveTo(px + hillStep * 0.5, groundY - 125, px + hillStep, groundY - 58);
      }
      ctx.lineTo(w, groundY);
      ctx.closePath();
      ctx.fill();

      // Pine trees
      const treeGap = 150;
      const treeOff = (s.scroll * 0.42) % treeGap;
      for (let x = -treeGap; x <= w + treeGap; x += treeGap) {
        const tx = x - treeOff;
        ctx.fillStyle = '#78350F';
        ctx.fillRect(tx - 6, groundY - 46, 12, 46);
        ctx.fillStyle = '#15803D';
        ctx.beginPath();
        ctx.moveTo(tx, groundY - 118);
        ctx.lineTo(tx - 28, groundY - 54);
        ctx.lineTo(tx + 28, groundY - 54);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#16A34A';
        ctx.beginPath();
        ctx.moveTo(tx, groundY - 134);
        ctx.lineTo(tx - 22, groundY - 82);
        ctx.lineTo(tx + 22, groundY - 82);
        ctx.closePath();
        ctx.fill();
      }

      // Lush grassy shoulder + dirt running trail
      ctx.fillStyle = '#22C55E';
      ctx.fillRect(0, groundY - 8, w, 14);
      ctx.fillStyle = '#D97706';
      ctx.fillRect(0, groundY + 4, w, GROUND_MARGIN - 4);
      ctx.fillStyle = '#B45309';
      const pebbleGap = 72;
      const pebbleOff = s.scroll % pebbleGap;
      for (let x = -pebbleGap; x <= w + pebbleGap; x += pebbleGap) {
        ctx.beginPath();
        ctx.roundRect(x - pebbleOff, groundY + 18, 22, 6, 3);
        ctx.fill();
        ctx.beginPath();
        ctx.roundRect(x - pebbleOff + 36, groundY + 34, 14, 5, 2.5);
        ctx.fill();
      }

      // Obstacles
      for (const ob of s.obstacles) {
        if (ob.kind === 'log') {
          ctx.fillStyle = '#78350F';
          ctx.strokeStyle = '#451A03';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.roundRect(ob.x, groundY - ob.h, ob.w, ob.h, 8);
          ctx.fill();
          ctx.stroke();
          // Moss cap
          ctx.fillStyle = '#16A34A';
          ctx.beginPath();
          ctx.roundRect(ob.x + 6, groundY - ob.h - 2, ob.w - 14, 9, 4);
          ctx.fill();
        } else if (ob.kind === 'hurdle') {
          ctx.fillStyle = '#475569';
          ctx.fillRect(ob.x + 4, groundY - ob.h, 6, ob.h);
          ctx.fillRect(ob.x + ob.w - 10, groundY - ob.h, 6, ob.h);
          ctx.fillStyle = '#E11D48';
          ctx.beginPath();
          ctx.roundRect(ob.x, groundY - ob.h, ob.w, 13, 4);
          ctx.fill();
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(ob.x + 8, groundY - ob.h + 2, 10, 9);
          ctx.fillRect(ob.x + 28, groundY - ob.h + 2, 10, 9);
        } else if (ob.kind === 'spring') {
          // Bouncy mushroom jump pad
          ctx.fillStyle = '#FEF3C7';
          ctx.fillRect(ob.x + ob.w * 0.3, groundY - 16, ob.w * 0.4, 16);
          ctx.fillStyle = '#F59E0B';
          ctx.strokeStyle = '#B45309';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.ellipse(ob.x + ob.w * 0.5, groundY - 16, ob.w * 0.55, 11, 0, Math.PI, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#FFFFFF';
          ctx.beginPath();
          ctx.arc(ob.x + ob.w * 0.38, groundY - 21, 3.2, 0, Math.PI * 2);
          ctx.arc(ob.x + ob.w * 0.62, groundY - 21, 3.2, 0, Math.PI * 2);
          ctx.fill();
        } else {
          // Overhead low vine/branch (slide under!)
          const topY = groundY - ob.yOffset - ob.h;
          ctx.fillStyle = '#92400E';
          ctx.fillRect(ob.x, topY, ob.w, ob.h);
          ctx.fillStyle = '#15803D';
          for (let lx = 0; lx < ob.w; lx += 16) {
            ctx.beginPath();
            ctx.arc(ob.x + lx + 8, topY + ob.h, 11, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.fillStyle = '#FEF08A';
          ctx.font = 'bold 11px Nunito, sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('SLIDE', ob.x + ob.w / 2, topY + 13);
        }
      }

      // Collectibles
      for (const item of s.items) {
        if (item.collected) continue;
        if (item.kind === 'apple') {
          ctx.fillStyle = '#E11D48';
          ctx.strokeStyle = '#881337';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(item.x, item.y, 11, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#22C55E';
          ctx.beginPath();
          ctx.ellipse(item.x + 5, item.y - 12, 5, 3, -0.4, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.fillStyle = '#F59E0B';
          ctx.strokeStyle = '#B45309';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(item.x, item.y, 12, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#FEF08A';
          ctx.beginPath();
          ctx.arc(item.x - 2, item.y - 2, 4.5, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      drawRunner(s.x, groundY, s.y, s.stridePhase, s.sliding, s.dashTimer > 0, s.invulnTimer);

      // Pooled particles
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
      const rawDt = Math.min(0.05, Math.max(0, (now - last) / 1000));
      last = now;
      const s = simRef.current;

      if (phaseRef.current === 'playing') {
        if (s.hitstop > 0) {
          s.hitstop -= rawDt;
        } else {
          const dt = rawDt;
          s.elapsed += dt;
          const speed = getRunnerSpeed(s.elapsed, s.dashTimer > 0);
          s.scroll += speed * dt;
          s.distance += speed * dt * 0.042;
          s.stridePhase += dt * (s.dashTimer > 0 ? 18 : 13);

          if (s.dashTimer > 0) s.dashTimer = Math.max(0, s.dashTimer - dt);
          if (s.invulnTimer > 0) s.invulnTimer = Math.max(0, s.invulnTimer - dt);
          if (s.shake > 0) s.shake = Math.max(0, s.shake - dt * 4);

          if (s.y >= 0) {
            s.coyoteTimer = 0.1;
          } else {
            s.coyoteTimer = Math.max(0, s.coyoteTimer - dt);
          }

          if (s.jumpBuffer > 0) {
            s.jumpBuffer = Math.max(0, s.jumpBuffer - dt);
            if (s.coyoteTimer > 0) {
              s.vy = JUMP_VY;
              s.y = Math.min(s.y, -1);
              s.jumpsUsed = 1;
              s.coyoteTimer = 0;
              s.jumpBuffer = 0;
              s.sliding = false;
              playAudio.playTap();
              spawnBurst(s.x, s.h - GROUND_MARGIN, '#D97706', 6);
            } else if (s.jumpsUsed < 2) {
              s.vy = DOUBLE_JUMP_VY;
              s.jumpsUsed = 2;
              s.jumpBuffer = 0;
              playAudio.playTap();
              spawnBurst(s.x, s.h - GROUND_MARGIN + s.y, '#38BDF8', 7);
            }
          }

          s.vy += GRAVITY * dt;
          s.y += s.vy * dt;
          if (s.y >= 0) {
            s.y = 0;
            s.vy = 0;
            s.jumpsUsed = 0;
          }

          // Spawn obstacles
          s.spawnTimer -= dt;
          if (s.spawnTimer <= 0) {
            const roll = Math.random();
            if (roll < 0.34) {
              s.obstacles.push({ id: s.nextId++, kind: 'log', x: s.w + 40, w: 50, h: 32, yOffset: 0, passed: false });
            } else if (roll < 0.62) {
              s.obstacles.push({ id: s.nextId++, kind: 'hurdle', x: s.w + 40, w: 46, h: 42, yOffset: 0, passed: false });
            } else if (roll < 0.8) {
              s.obstacles.push({ id: s.nextId++, kind: 'spring', x: s.w + 40, w: 48, h: 24, yOffset: 0, passed: false });
            } else {
              s.obstacles.push({ id: s.nextId++, kind: 'branch', x: s.w + 40, w: 86, h: 24, yOffset: 38, passed: false });
            }
            s.spawnTimer = Math.max(0.75, 1.35 - s.elapsed * 0.012) + Math.random() * 0.45;
          }

          // Spawn star/apple arcs
          s.itemTimer -= dt;
          if (s.itemTimer <= 0) {
            const groundY = s.h - GROUND_MARGIN;
            const highArc = Math.random() < 0.5;
            const baseY = highArc ? groundY - 96 : groundY - 38;
            const kind = Math.random() < 0.3 ? 'apple' : 'star';
            for (let i = 0; i < 3; i++) {
              s.items.push({
                id: s.nextId++,
                x: s.w + 60 + i * 44,
                y: baseY - (i === 1 && highArc ? 26 : 0),
                collected: false,
                kind,
              });
            }
            s.itemTimer = 1.65 + Math.random() * 0.8;
          }

          const groundY = s.h - GROUND_MARGIN;
          const playerBox = s.sliding
            ? { x: s.x - 24, y: groundY + s.y - 24, w: 50, h: 22 }
            : { x: s.x - 13, y: groundY + s.y - 54, w: 26, h: 52 };

          // Move & collide obstacles
          for (const ob of s.obstacles) {
            ob.x -= speed * dt;
            const obBox =
              ob.kind === 'branch'
                ? { x: ob.x + 4, y: groundY - ob.yOffset - ob.h, w: ob.w - 8, h: ob.h + 4 }
                : { x: ob.x + 4, y: groundY - ob.h + 4, w: ob.w - 8, h: ob.h - 4 };

            if (rectsOverlap(playerBox, obBox)) {
              if (ob.kind === 'spring') {
                s.vy = SPRING_VY;
                s.y = Math.min(s.y, -4);
                s.jumpsUsed = 1;
                s.bonusScore += 10;
                playAudio.playSuccess();
                spawnBurst(ob.x + ob.w / 2, groundY - 18, '#F59E0B', 10);
                ob.passed = true;
              } else if (s.dashTimer > 0) {
                if (!ob.passed) {
                  ob.passed = true;
                  s.bonusScore += 15;
                  ob.x = -200;
                  playAudio.playSuccess();
                  spawnBurst(s.x + 28, groundY - 26, '#0284C7', 10);
                }
              } else if (s.invulnTimer <= 0 && !ob.passed) {
                ob.passed = true;
                s.lives -= 1;
                s.invulnTimer = 1.3;
                s.hitstop = 0.08;
                s.shake = 1.0;
                playAudio.playGentleOops();
                spawnBurst(s.x, groundY + s.y - 28, '#E11D48', 12);
                setLives(s.lives);
                if (s.lives <= 0) {
                  const total = Math.round(s.distance) + s.gemCount * 5 + s.bonusScore;
                  setFinalScore(total);
                  setBestSnapshot((prev) => Math.max(prev, total));
                  onFinishRef.current(total);
                  setPhase('gameover');
                }
              }
            }
          }
          s.obstacles = s.obstacles.filter((ob) => ob.x + ob.w > -80);

          // Move & collect items
          for (const item of s.items) {
            item.x -= speed * dt;
            if (!item.collected) {
              const box = { x: item.x - 12, y: item.y - 12, w: 24, h: 24 };
              if (rectsOverlap(playerBox, box)) {
                item.collected = true;
                s.gemCount += item.kind === 'apple' ? 2 : 1;
                s.dashCharge = Math.min(100, s.dashCharge + (item.kind === 'apple' ? 16 : 10));
                playAudio.playTap();
                spawnBurst(item.x, item.y, item.kind === 'apple' ? '#E11D48' : '#F59E0B', 6);
              }
            }
          }
          s.items = s.items.filter((i) => !i.collected && i.x > -40);

          // Update particles
          for (const p of s.particles) {
            if (!p.active) continue;
            p.life += dt;
            p.x += p.vx * dt;
            p.y += p.vy * dt;
            p.vy += 420 * dt;
            if (p.life >= p.maxLife) p.active = false;
          }

          hudTimer += dt;
          if (hudTimer >= 0.08) {
            hudTimer = 0;
            const total = Math.round(s.distance) + s.gemCount * 5 + s.bonusScore;
            setScore(total);
            setDistance(Math.round(s.distance));
            setGems(s.gemCount);
            setDashPct(Math.round(s.dashCharge));
          }
        }
      } else if (phaseRef.current === 'title') {
        s.scroll += 110 * rawDt;
        s.stridePhase += rawDt * 9;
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

  const earnedStars = calculateGameStars(finalScore, 40);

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

        <div className="flex items-center gap-2">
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
      </div>

      {/* Slim HUD bar */}
      <div className="mb-3 rounded-2xl bg-white border-2 border-[#E5DCCB] px-4 py-2.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-4 tabular-nums">
          <div>
            <div className="text-[11px] font-bold text-[#526072] uppercase">Score</div>
            <div className="font-display text-xl font-bold text-[#1E293B] leading-none">{score}</div>
          </div>
          <div>
            <div className="text-[11px] font-bold text-[#526072] uppercase">Dist</div>
            <div className="font-display text-xl font-bold text-[#15803D] leading-none">{distance}m</div>
          </div>
          <div>
            <div className="text-[11px] font-bold text-[#526072] uppercase">Stars</div>
            <div className="font-display text-xl font-bold text-[#D97706] leading-none">{gems}</div>
          </div>
        </div>

        <div className="flex items-center gap-4">
          <div className="w-24 sm:w-32">
            <div className="flex items-center justify-between text-[11px] font-bold text-[#526072]">
              <span>DASH</span>
              <span>{dashPct}%</span>
            </div>
            <div className="h-2.5 rounded-full bg-[#E5DCCB] overflow-hidden mt-0.5">
              <div
                className={`h-full transition-all ${dashPct >= 100 ? 'bg-[#0284C7]' : 'bg-[#F59E0B]'}`}
                style={{ width: `${dashPct}%` }}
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

      {/* Canvas stage */}
      <div
        ref={wrapRef}
        className="relative rounded-3xl border-4 border-[#E5DCCB] overflow-hidden shadow-sm bg-[#7DD3FC] select-none"
      >
        <canvas ref={canvasRef} className="block w-full touch-none" onPointerDown={() => phase === 'playing' && triggerJump()} />

        {phase === 'title' && (
          <div className="absolute inset-0 bg-[#1E293B]/45 flex items-center justify-center p-4">
            <div className="bg-[#FAF7F0] rounded-3xl border-4 border-[#E5DCCB] p-6 sm:p-7 max-w-sm w-full text-center shadow-xl">
              <h1 className="font-display text-3xl font-bold text-[#1E293B]">Jungle Dash</h1>
              <p className="mt-2 text-sm font-semibold text-[#526072]">
                Jump logs, bounce off golden mushrooms, slide under branches, and trigger Dash Boost!
              </p>
              <div className="mt-3 text-xs font-bold text-[#526072]">
                Space / Up: Jump (×2) · Down: Slide · Shift: Dash · Best: {bestSnapshot}
              </div>
              <button
                type="button"
                data-start="true"
                onClick={startGame}
                className="mt-5 w-full py-3 rounded-2xl bg-[#15803D] hover:bg-[#166534] text-white font-display text-xl font-semibold btn-tactile btn-tactile-green cursor-pointer"
              >
                Start Running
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
                className="mt-4 w-full py-2.5 rounded-xl bg-[#15803D] text-white font-display font-semibold btn-tactile btn-tactile-green inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <Play className="w-4 h-4" />
                Resume Run
              </button>
            </div>
          </div>
        )}

        {phase === 'gameover' && (
          <div className="absolute inset-0 bg-[#1E293B]/55 flex items-center justify-center p-4">
            <div className="bg-[#FAF7F0] rounded-3xl border-4 border-[#E5DCCB] p-6 max-w-xs w-full text-center shadow-xl">
              <h2 className="font-display text-3xl font-bold text-[#1E293B]">Great Run!</h2>
              <div className="mt-3 font-display text-4xl font-bold text-[#15803D] tabular-nums">{finalScore}</div>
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
                className="mt-5 w-full py-3 rounded-2xl bg-[#15803D] hover:bg-[#166534] text-white font-display text-lg font-semibold btn-tactile btn-tactile-green inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                Run Again
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Mobile / Touch Controls */}
      {phase === 'playing' && (
        <div className="mt-3 grid grid-cols-3 gap-2.5 sm:hidden">
          <button
            type="button"
            onPointerDown={() => (simRef.current.sliding = true)}
            onPointerUp={() => (simRef.current.sliding = false)}
            onPointerLeave={() => (simRef.current.sliding = false)}
            className="py-3.5 rounded-2xl bg-white border-2 border-[#E5DCCB] font-display font-bold text-[#1E293B] btn-tactile"
          >
            Slide
          </button>
          <button
            type="button"
            onPointerDown={triggerJump}
            className="py-3.5 rounded-2xl bg-[#15803D] text-white font-display font-bold btn-tactile btn-tactile-green"
          >
            Jump
          </button>
          <button
            type="button"
            disabled={dashPct < 100}
            onPointerDown={triggerDash}
            className={`py-3.5 rounded-2xl font-display font-bold inline-flex items-center justify-center gap-1 btn-tactile ${
              dashPct >= 100
                ? 'bg-[#0284C7] text-white btn-tactile-sky'
                : 'bg-[#F3EDE0] border-2 border-[#E5DCCB] text-[#94A3B8]'
            }`}
          >
            <Zap className="w-4 h-4" />
            Dash
          </button>
        </div>
      )}
    </div>
  );
}
