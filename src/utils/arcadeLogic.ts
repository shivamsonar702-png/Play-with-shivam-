// Pure decoupled physics & rule helpers for Bike Runner, Meteor Blaster, and Brick Breaker

export interface RectBox {
  x: number;
  y: number;
  w: number;
  h: number;
}

export function rectsOverlap(a: RectBox, b: RectBox): boolean {
  return (
    a.x < b.x + b.w &&
    a.x + a.w > b.x &&
    a.y < b.y + b.h &&
    a.y + a.h > b.y
  );
}

export function circleIntersectsRect(
  cx: number,
  cy: number,
  r: number,
  rect: RectBox
): boolean {
  const closestX = Math.max(rect.x, Math.min(cx, rect.x + rect.w));
  const closestY = Math.max(rect.y, Math.min(cy, rect.y + rect.h));
  const dx = cx - closestX;
  const dy = cy - closestY;
  return dx * dx + dy * dy <= r * r;
}

// Bike Runner speed curve & scoring
export function getBikeSpeed(distanceMeters: number, boosting: boolean): number {
  const base = 310 + Math.min(260, distanceMeters * 0.45);
  return boosting ? base * 1.48 : base;
}

export function calculateBikeStars(score: number): number {
  if (score >= 300) return 3;
  if (score >= 150) return 2;
  if (score >= 60) return 1;
  return 0;
}

export function calculateArcadeStars(score: number): number {
  if (score >= 350) return 3;
  if (score >= 160) return 2;
  if (score >= 60) return 1;
  return 0;
}

// Brick Breaker paddle deflection angle (-60° to +60°)
export function computePaddleBounceVelocity(
  ballX: number,
  paddleCenterX: number,
  paddleWidth: number,
  speed: number
): { vx: number; vy: number } {
  const normalized = Math.max(-1, Math.min(1, (ballX - paddleCenterX) / (paddleWidth / 2)));
  const maxAngle = Math.PI * 0.36; // ~65 deg
  const angle = normalized * maxAngle;
  return {
    vx: Math.sin(angle) * speed,
    vy: -Math.abs(Math.cos(angle) * speed),
  };
}

export interface BrickItem {
  id: number;
  x: number;
  y: number;
  w: number;
  h: number;
  hp: number;
  maxHp: number;
  color: string;
  points: number;
}

export function buildBrickGrid(
  canvasWidth: number,
  stage: number
): BrickItem[] {
  const cols = canvasWidth < 520 ? 6 : 9;
  const rows = Math.min(6, 3 + stage);
  const paddingX = 24;
  const gap = 8;
  const brickW = Math.floor((canvasWidth - paddingX * 2 - gap * (cols - 1)) / cols);
  const brickH = 26;
  const startY = 58;
  const palette = ['#E11D48', '#D97706', '#0284C7', '#15803D', '#7C3AED', '#EA580C'];

  const bricks: BrickItem[] = [];
  let id = 1;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const sturdy = stage >= 2 && r === 0 && c % 2 === 0;
      const maxHp = sturdy ? 2 : 1;
      bricks.push({
        id: id++,
        x: paddingX + c * (brickW + gap),
        y: startY + r * (brickH + gap),
        w: brickW,
        h: brickH,
        hp: maxHp,
        maxHp,
        color: sturdy ? '#B45309' : palette[r % palette.length],
        points: sturdy ? 25 : 10 + (rows - r) * 2,
      });
    }
  }
  return bricks;
}
