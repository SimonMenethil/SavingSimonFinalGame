import { InputState } from './types';

export function normalizeAngle(a: number): number {
  let res = a % (Math.PI * 2);
  if (res < 0) res += Math.PI * 2;
  return res;
}

export function shortestAngleDiff(a: number, b: number): number {
  let diff = normalizeAngle(a) - normalizeAngle(b);
  if (diff > Math.PI) diff -= Math.PI * 2;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return Math.abs(diff);
}

export function checkKnifeCollision(
  newAngle: number,
  stuckAngles: number[],
  minAngleDiffRad = 0.24
): boolean {
  for (let i = 0; i < stuckAngles.length; i++) {
    if (shortestAngleDiff(newAngle, stuckAngles[i]) < minAngleDiffRad) {
      return true;
    }
  }
  return false;
}

export function computeStackSlice(
  prevX: number,
  prevWidth: number,
  currX: number,
  currWidth: number,
  tolerance = 5
): { aligned: boolean; nextX: number; nextWidth: number; cutPiece?: { x: number; w: number } } {
  const delta = currX - prevX;
  if (Math.abs(delta) <= tolerance) {
    return {
      aligned: true,
      nextX: prevX,
      nextWidth: prevWidth,
    };
  }
  const left = Math.max(prevX, currX);
  const right = Math.min(prevX + prevWidth, currX + currWidth);
  const overlap = right - left;
  if (overlap <= 0) {
    return { aligned: false, nextX: currX, nextWidth: 0 };
  }
  const cutX = delta > 0 ? right : currX;
  const cutW = currWidth - overlap;
  return {
    aligned: false,
    nextX: left,
    nextWidth: overlap,
    cutPiece: { x: cutX, w: cutW },
  };
}

export function circleRectIntersect(
  cx: number,
  cy: number,
  cr: number,
  rx: number,
  ry: number,
  rw: number,
  rh: number
): boolean {
  const closestX = Math.max(rx, Math.min(cx, rx + rw));
  const closestY = Math.max(ry, Math.min(cy, ry + rh));
  const dx = cx - closestX;
  const dy = cy - closestY;
  return dx * dx + dy * dy <= cr * cr;
}

export function pointToSegmentDist(
  px: number,
  py: number,
  x1: number,
  y1: number,
  x2: number,
  y2: number
): number {
  const l2 = (x2 - x1) ** 2 + (y2 - y1) ** 2;
  if (l2 === 0) return Math.hypot(px - x1, py - y1);
  let t = ((px - x1) * (x2 - x1) + (py - y1) * (y2 - y1)) / l2;
  t = Math.max(0, Math.min(1, t));
  return Math.hypot(px - (x1 + t * (x2 - x1)), py - (y1 + t * (y2 - y1)));
}

/**
 * Liang-Barsky segment-AABB intersection. Returns smallest t in [0, 1] where
 * segment (x1,y1)->(x2,y2) enters rect [rx, rx+rw] x [ry, ry+rh], or null.
 */
export function rayRectIntersect(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  rx: number,
  ry: number,
  rw: number,
  rh: number
): number | null {
  const dx = x2 - x1;
  const dy = y2 - y1;
  let tMin = 0;
  let tMax = 1;

  const checks: [number, number][] = [
    [-dx, x1 - rx],
    [dx, rx + rw - x1],
    [-dy, y1 - ry],
    [dy, ry + rh - y1],
  ];

  for (let i = 0; i < 4; i++) {
    const p = checks[i][0];
    const q = checks[i][1];
    if (Math.abs(p) < 1e-8) {
      if (q < 0) return null;
    } else {
      const r = q / p;
      if (p < 0) {
        if (r > tMax) return null;
        if (r > tMin) tMin = r;
      } else {
        if (r < tMin) return null;
        if (r < tMax) tMax = r;
      }
    }
  }
  return tMin >= 0 && tMin <= 1 ? tMin : null;
}

export function resolveCircleRect(
  cx: number,
  cy: number,
  cr: number,
  rx: number,
  ry: number,
  rw: number,
  rh: number
): { x: number; y: number; collided: boolean } {
  const closestX = Math.max(rx, Math.min(cx, rx + rw));
  const closestY = Math.max(ry, Math.min(cy, ry + rh));
  const dx = cx - closestX;
  const dy = cy - closestY;
  const distSq = dx * dx + dy * dy;
  if (distSq >= cr * cr) {
    return { x: cx, y: cy, collided: false };
  }
  const dist = Math.sqrt(distSq);
  if (dist > 1e-5) {
    const push = cr - dist;
    return {
      x: cx + (dx / dist) * push,
      y: cy + (dy / dist) * push,
      collided: true,
    };
  }
  // Center is inside rect: push along shallowest axis
  const leftPen = cx - rx;
  const rightPen = rx + rw - cx;
  const topPen = cy - ry;
  const bottomPen = ry + rh - cy;
  const minPen = Math.min(leftPen, rightPen, topPen, bottomPen);
  if (minPen === topPen) return { x: cx, y: ry - cr, collided: true };
  if (minPen === bottomPen) return { x: cx, y: ry + rh + cr, collided: true };
  if (minPen === leftPen) return { x: rx - cr, y: cy, collided: true };
  return { x: rx + rw + cr, y: cy, collided: true };
}

export function isActionPressed(input: InputState): boolean {
  return (
    input.pointerJustPressed ||
    input.actionButtonJustPressed ||
    input.justPressedKeys.has('Space') ||
    input.justPressedKeys.has('Enter') ||
    input.justPressedKeys.has('ArrowUp') ||
    input.justPressedKeys.has('KeyW')
  );
}

export function isActionHeld(input: InputState): boolean {
  return (
    input.pointerDown ||
    input.actionButtonHeld ||
    input.heldKeys.has('Space') ||
    input.heldKeys.has('ArrowUp') ||
    input.heldKeys.has('KeyW')
  );
}

export function isShieldPressed(input: InputState): boolean {
  return (
    input.shieldButtonJustPressed ||
    input.justPressedKeys.has('KeyE') ||
    input.justPressedKeys.has('KeyQ') ||
    input.justPressedKeys.has('ShiftLeft') ||
    input.justPressedKeys.has('ShiftRight')
  );
}

export function getMoveAxis(input: InputState): { x: number; y: number } {
  let x = input.virtualMoveX;
  let y = input.virtualMoveY;
  if (input.heldKeys.has('ArrowLeft') || input.heldKeys.has('KeyA')) x -= 1;
  if (input.heldKeys.has('ArrowRight') || input.heldKeys.has('KeyD')) x += 1;
  if (input.heldKeys.has('ArrowUp') || input.heldKeys.has('KeyW')) y -= 1;
  if (input.heldKeys.has('ArrowDown') || input.heldKeys.has('KeyS')) y += 1;
  const len = Math.hypot(x, y);
  if (len > 1) {
    x /= len;
    y /= len;
  }
  return { x, y };
}

export function getArenaDimensions(
  viewportWidth: number,
  viewportHeight?: number
): {
  width: number;
  height: number;
  isWide: boolean;
} {
  if (
    viewportHeight !== undefined &&
    viewportWidth > viewportHeight &&
    viewportHeight <= 560
  ) {
    return { width: 920, height: 520, isWide: true };
  }
  if (viewportWidth >= 768) {
    return { width: 900, height: 580, isWide: true };
  }
  return { width: 420, height: 620, isWide: false };
}

export interface CameraState {
  x: number;
  y: number;
  worldW: number;
  worldH: number;
  viewW: number;
  viewH: number;
}

export function createCamera(
  worldW: number,
  worldH: number,
  viewW: number,
  viewH: number,
  initX = (worldW - viewW) * 0.5,
  initY = (worldH - viewH) * 0.5
): CameraState {
  const minX = worldW < viewW ? (worldW - viewW) * 0.5 : 0;
  const maxX = worldW < viewW ? minX : worldW - viewW;
  const minY = worldH < viewH ? (worldH - viewH) * 0.5 : 0;
  const maxY = worldH < viewH ? minY : worldH - viewH;
  return {
    x: Math.max(minX, Math.min(maxX, initX)),
    y: Math.max(minY, Math.min(maxY, initY)),
    worldW,
    worldH,
    viewW,
    viewH,
  };
}

export function updateCamera(
  cam: CameraState,
  targetX: number,
  targetY: number,
  dt: number,
  smooth = 9
): void {
  const minX = cam.worldW < cam.viewW ? (cam.worldW - cam.viewW) * 0.5 : 0;
  const maxX = cam.worldW < cam.viewW ? minX : cam.worldW - cam.viewW;
  const minY = cam.worldH < cam.viewH ? (cam.worldH - cam.viewH) * 0.5 : 0;
  const maxY = cam.worldH < cam.viewH ? minY : cam.worldH - cam.viewH;
  const desiredX = Math.max(minX, Math.min(maxX, targetX - cam.viewW * 0.5));
  const desiredY = Math.max(minY, Math.min(maxY, targetY - cam.viewH * 0.5));
  const alpha = 1 - Math.exp(-smooth * Math.max(0, dt));
  cam.x += (desiredX - cam.x) * alpha;
  cam.y += (desiredY - cam.y) * alpha;
}

export function toWorldCoords(
  cam: Pick<CameraState, 'x' | 'y'>,
  screenX: number,
  screenY: number
): { x: number; y: number } {
  return { x: screenX + cam.x, y: screenY + cam.y };
}

export type SpiderMoveType =
  | 'web_shot'
  | 'venom_spiral'
  | 'web_tether'
  | 'cocoon'
  | 'pounce'
  | 'flank_rush'
  | 'silk_prison'
  | 'leg_slam'
  | 'acid_rain'
  | 'brood_swarm';

export const SPIDER_BOSS_CONFIG = {
  maxHp: 200,
  phase2Threshold: 100,
  phase1Moves: [
    'web_shot',
    'venom_spiral',
    'cocoon',
    'web_tether',
    'pounce',
    'silk_prison',
    'leg_slam',
    'acid_rain',
    'flank_rush',
    'brood_swarm',
  ] as readonly SpiderMoveType[],
  phase2Moves: [
    'venom_spiral',
    'leg_slam',
    'web_tether',
    'pounce',
    'acid_rain',
    'brood_swarm',
    'silk_prison',
    'flank_rush',
    'cocoon',
    'web_shot',
  ] as readonly SpiderMoveType[],
} as const;

export function getNextSpiderMove(cycleStep: number, phase: 1 | 2): SpiderMoveType {
  const list = phase === 2 ? SPIDER_BOSS_CONFIG.phase2Moves : SPIDER_BOSS_CONFIG.phase1Moves;
  const idx = Math.abs(Math.floor(cycleStep)) % list.length;
  return list[idx];
}

export const BOSS_COMBAT_LEVEL_IDS = new Set<number>([10, 15, 20]);

export function isBossCombatLevel(levelId: number): boolean {
  return BOSS_COMBAT_LEVEL_IDS.has(levelId);
}

export const POP_LOCK_CONFIG = {
  targetLocks: 8,
  baseRadiusRatio: 0.175,
  minSpeed: 2.2,
  speedStep: 0.25,
  maxSpeed: 3.95,
  shrinkPerUnlock: 0.055,
} as const;

export function getPopLockRingRadius(baseRadius: number, unlocked: number): number {
  const clamped = Math.max(0, unlocked);
  return Math.max(baseRadius * 0.48, baseRadius * (1 - clamped * POP_LOCK_CONFIG.shrinkPerUnlock));
}

export const LEVEL_TARGETS = {
  wallKickersMeters: 4000,
  rainbowFlightMeters: 4500,
  riverRapidsMeters: 5000,
  coliseumWaves: 8,
  coliseumHearts: 5,
  spaceGalagaFighters: 30,
  spaceGalagaWaveCounts: [6, 7, 8, 9] as readonly number[],
  spaceGalagaMiniBosses: 3,
  muzhlanBossMaxHp: 400,
  finalBossMaxHp: 800,
  finalBossInvulnSec: 5.0,
} as const;

export type MuzhlanMoveType =
  | 'staff_slam'
  | 'toss_ball'
  | 'ring_nova'
  | 'perfume_wave'
  | 'throw_razor'
  | 'pillow_barrage'
  | 'cross_laser'
  | 'summon';

export const MUZHLAN_BOSS_MOVES: readonly MuzhlanMoveType[] = [
  'staff_slam',
  'toss_ball',
  'ring_nova',
  'perfume_wave',
  'throw_razor',
  'pillow_barrage',
  'cross_laser',
  'summon',
] as const;

export function getNextMuzhlanMove(cycleStep: number): MuzhlanMoveType {
  const idx = Math.abs(Math.floor(cycleStep)) % MUZHLAN_BOSS_MOVES.length;
  return MUZHLAN_BOSS_MOVES[idx];
}

export const BOSS_SHIELD_CONFIG = {
  duration: 1.15,
  parryWindow: 0.3,
  cooldown: 3.4,
} as const;

export type BossAttackCategory =
  | 'projectile'
  | 'orb'
  | 'needle'
  | 'web_orb'
  | 'ball'
  | 'razor'
  | 'brawl_card'
  | 'food'
  | 'minion_orb'
  | 'laser'
  | 'shockwave'
  | 'sky_drop'
  | 'pounce'
  | 'web_tether'
  | 'web_puddle'
  | 'belly_charge'
  | 'melee_minion';

const BLOCKABLE_BOSS_ATTACKS = new Set<BossAttackCategory>([
  'projectile',
  'orb',
  'needle',
  'web_orb',
  'ball',
  'razor',
  'brawl_card',
  'food',
  'minion_orb',
  'shockwave',
]);

export interface BossShieldState {
  activeTimer: number;
  activeAge: number;
  cooldownTimer: number;
  blockedCount: number;
}

export function createBossShieldState(): BossShieldState {
  return {
    activeTimer: 0,
    activeAge: 0,
    cooldownTimer: 0,
    blockedCount: 0,
  };
}

export function triggerBossShield(state: BossShieldState): boolean {
  if (state.activeTimer > 0 || state.cooldownTimer > 0) return false;
  state.activeTimer = BOSS_SHIELD_CONFIG.duration;
  state.activeAge = 0;
  state.cooldownTimer = BOSS_SHIELD_CONFIG.cooldown;
  state.blockedCount = 0;
  return true;
}

export function updateBossShield(state: BossShieldState, dt: number): void {
  if (state.activeTimer > 0) {
    state.activeTimer = Math.max(0, state.activeTimer - dt);
    state.activeAge += dt;
  } else {
    state.activeAge = 0;
  }
  if (state.cooldownTimer > 0) {
    state.cooldownTimer = Math.max(0, state.cooldownTimer - dt);
  }
}

export function canBossShieldBlock(
  state: BossShieldState,
  category: BossAttackCategory
): boolean {
  return state.activeTimer > 0 && BLOCKABLE_BOSS_ATTACKS.has(category);
}

export function isBossShieldParryWindow(state: BossShieldState): boolean {
  return state.activeTimer > 0 && state.activeAge <= BOSS_SHIELD_CONFIG.parryWindow;
}

export function getBossShieldCooldownRatio(state: BossShieldState): number {
  return Math.max(0, Math.min(1, state.cooldownTimer / BOSS_SHIELD_CONFIG.cooldown));
}

export interface RoadVehicleLayoutItem {
  x: number;
  w: number;
}

export function buildNonOverlappingRoadLane<T extends { w: number }>(
  specs: readonly T[],
  arenaWidth: number,
  minGap = 112
): { items: (T & { x: number })[]; trackLen: number; minX: number } {
  const maxW = specs.reduce((m, s) => Math.max(m, s.w), 80);
  const minX = -maxW - 40;
  const sumW = specs.reduce((s, item) => s + item.w, 0);
  const trackLen = Math.max(
    arenaWidth + maxW + 100,
    sumW + specs.length * minGap
  );
  const gapPerCar = (trackLen - sumW) / Math.max(1, specs.length);
  let cursor = 18;
  const items = specs.map((spec) => {
    const placed = { ...spec, x: cursor };
    cursor += spec.w + gapPerCar;
    return placed;
  });
  return { items, trackLen, minX };
}

export function stepRoadVehicles(
  items: RoadVehicleLayoutItem[],
  speed: number,
  dt: number,
  trackLen: number,
  minX: number
): void {
  const maxX = minX + trackLen;
  for (const it of items) {
    it.x += speed * dt;
    if (speed > 0 && it.x >= maxX) {
      it.x -= trackLen;
    } else if (speed < 0 && it.x < minX) {
      it.x += trackLen;
    }
  }
}

export const WALL_KICKERS_PHYSICS = {
  gravityUp: 760,
  gravityDown: 820,
  maxFallVy: 460,
  wallSlideVy: 14,
  wallKickVy: -645,
  doubleJumpVy: -585,
  topHopVy: -540,
  bouncePadVy: -760,
  coyoteTime: 0.14,
  jumpBufferTime: 0.13,
  airSteerAccel: 380,
  pillarWidth: 34,
  playerRadius: 16,
  climbScale: 1.15,
} as const;

export type FloatingPillarContact =
  | { kind: 'top'; x: number; y: number }
  | { kind: 'latch'; side: -1 | 1; x: number; y: number };

export function resolveFloatingPillarContact(
  prevX: number,
  prevY: number,
  nextX: number,
  nextY: number,
  vx: number,
  vy: number,
  pillar: { x: number; y: number; w: number; h: number },
  playerRadius: number = WALL_KICKERS_PHYSICS.playerRadius
): FloatingPillarContact | null {
  const leftEdge = pillar.x - pillar.w * 0.5;
  const rightEdge = pillar.x + pillar.w * 0.5;

  // Forgiving top-edge hop when descending onto a pillar cap
  if (
    vy >= 0 &&
    prevY + playerRadius <= pillar.y + 12 &&
    nextY + playerRadius >= pillar.y &&
    nextX >= leftEdge - 10 &&
    nextX <= rightEdge + 10
  ) {
    return { kind: 'top', x: nextX, y: pillar.y - playerRadius };
  }

  // Side latch along pillar vertical span (swept OR overlapping AABB so fast hops never tunnel)
  if (nextY >= pillar.y - 6 && nextY <= pillar.y + pillar.h + 4) {
    const clampedY = Math.max(pillar.y + 4, Math.min(pillar.y + pillar.h - 4, nextY));
    const hitLeft =
      (prevX <= leftEdge && nextX + playerRadius >= leftEdge && nextX <= pillar.x + 4) ||
      (vx >= -40 &&
        nextX < pillar.x &&
        circleRectIntersect(nextX, nextY, playerRadius, leftEdge, pillar.y, pillar.w * 0.55, pillar.h));
    if (hitLeft) {
      return { kind: 'latch', side: -1, x: leftEdge - playerRadius, y: clampedY };
    }

    const hitRight =
      (prevX >= rightEdge && nextX - playerRadius <= rightEdge && nextX >= pillar.x - 4) ||
      (vx <= 40 &&
        nextX > pillar.x &&
        circleRectIntersect(
          nextX,
          nextY,
          playerRadius,
          pillar.x - pillar.w * 0.05,
          pillar.y,
          pillar.w * 0.55,
          pillar.h
        ));
    if (hitRight) {
      return { kind: 'latch', side: 1, x: rightEdge + playerRadius, y: clampedY };
    }
  }

  return null;
}

export type MinecartHazardKind = 'bombCart' | 'gap';

export interface MinecartWavePlan {
  gemLane: number | null;
  hazards: { lane: number; kind: MinecartHazardKind }[];
}

export function buildMinecartWave(
  rowIndex: number,
  gems: number,
  rand: () => number = Math.random
): MinecartWavePlan {
  const spawnGem = rowIndex % 3 !== 2;
  const safeLane = Math.floor(rand() * 3) % 3;
  const gemLane = spawnGem ? safeLane : null;

  const hazLane1 = (safeLane + 1 + (Math.floor(rand() * 2) % 2)) % 3;
  const kind1: MinecartHazardKind = rand() < 0.5 ? 'bombCart' : 'gap';
  const hazards: { lane: number; kind: MinecartHazardKind }[] = [
    { lane: hazLane1, kind: kind1 },
  ];

  // Never block the safe/gem lane; only occasionally add a 2nd hazard on the 3rd rail later on
  if (gems >= 9 && rand() < 0.28) {
    const thirdLane = 3 - safeLane - hazLane1;
    const kind2: MinecartHazardKind = kind1 === 'bombCart' ? 'gap' : 'bombCart';
    hazards.push({ lane: thirdLane, kind: kind2 });
  }

  return { gemLane, hazards };
}




