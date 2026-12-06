import { sfx } from '../../utils/audio';
import {
  drawCharacterAvatarOnCanvas,
  drawPlayerAvatarOnCanvas,
  getPlayerAvatarFrameColor,
} from '../../utils/avatarRenderer';
import {
  drawBrazier,
  drawCandyHeal,
  drawChitinScarab,
  drawCobblestoneFloor,
  drawCookieBoost,
  drawCrystalGem,
  drawDetailedKnife,
  drawEvilNyanClone,
  drawHumanoidAvatar,
  drawMilkGlass,
  drawNyanCatPlayer,
  drawSoccerBall,
  drawSpaceWorm,
  drawStarShape,
} from './art';
import {
  checkKnifeCollision,
  circleRectIntersect,
  getMoveAxis,
  isActionHeld,
  isActionPressed,
  LEVEL_TARGETS,
  normalizeAngle,
  resolveFloatingPillarContact,
  WALL_KICKERS_PHYSICS,
} from './helpers';
import { MiniGameContext, MiniGameInstance } from './types';

// 1. KNIFE HIT (7 Escalating Stages, large target sphere, elongated ornate knives, alternating throws & lively rhythm)
export function createKnifeHitGame(ctx: MiniGameContext): MiniGameInstance {
  const stageTargets = [5, 5, 6, 6, 7, 7, 8];
  const preStuckConfigs = [
    [0.9, 4.04],
    [0.55, 2.65, 4.75],
    [0.35, 1.92, 3.5, 5.05],
    [0.25, 1.5, 2.75, 4.0, 5.25],
    [0.2, 1.45, 2.7, 3.95, 5.2],
    [0.15, 1.2, 2.25, 3.3, 4.35, 5.4],
    [0.12, 1.02, 1.92, 2.82, 3.72, 4.62, 5.52],
  ];

  let stageIdx = 0;
  let targetKnives = stageTargets[0];
  let knivesThrown = 0;
  let coreAngle = 0;
  let coreSpeed = 1.08;
  let speedTimer = 0;
  let stuckAngles: number[] = [...preStuckConfigs[0]];
  let bonusAngles: { angle: number; collected: boolean }[] = [
    { angle: 2.35, collected: false },
    { angle: 5.15, collected: false },
  ];
  let stageBannerTimer = 0;

  // Knives alternate sides: bottom -> top -> bottom -> top
  let activeSide: 1 | -1 = 1;
  let launcherVisualY = ctx.height - 82;

  const flyingKnife: { y: number; dir: -1 | 1; active: boolean } = {
    y: ctx.height - 82,
    dir: -1,
    active: false,
  };
  let bouncedKnife: {
    x: number;
    y: number;
    vx: number;
    vy: number;
    rot: number;
    vrot: number;
    life: number;
  } | null = null;

  let coreHitFlash = 0;
  let coreScale = 1;
  let coreRecoilY = 0;
  let coreRecoilVy = 0;
  let lives = 3;
  let done = false;
  let bonusPoints = 0;
  const cx = ctx.width / 2;
  const cy = ctx.height * 0.48;
  const coreRadius = 86;

  function setupStage(nextStage: number) {
    stageIdx = nextStage;
    targetKnives = stageTargets[stageIdx];
    knivesThrown = 0;
    stuckAngles = [...preStuckConfigs[stageIdx]];
    bonusAngles = [
      { angle: 1.55 + stageIdx * 0.27, collected: false },
      { angle: 4.55 + stageIdx * 0.27, collected: false },
    ];
    activeSide = 1;
    flyingKnife.active = false;
    stageBannerTimer = 0.85;
  }

  return {
    update(dt, input, g) {
      if (done) return;
      speedTimer += dt;
      stageBannerTimer = Math.max(0, stageBannerTimer - dt);

      // Lively, readable rotational pattern across 7 stages
      const tier = stageIdx * 0.28;
      const freq = 0.72 + tier * 0.3;
      const wave = Math.sin(speedTimer * freq);
      const revThreshold = stageIdx <= 2 ? -0.66 : stageIdx <= 4 ? -0.35 : -0.14;
      const baseSpd =
        1.08 +
        tier * 0.28 +
        Math.abs(Math.cos(speedTimer * 0.65)) * (0.48 + tier * 0.18);
      const targetSpd = (wave > revThreshold ? 1 : -1) * baseSpd;

      coreSpeed += (targetSpd - coreSpeed) * Math.min(1, dt * (3.2 + stageIdx * 0.35));
      coreAngle = normalizeAngle(coreAngle + coreSpeed * dt);
      coreHitFlash = Math.max(0, coreHitFlash - dt);
      coreScale += (1 - coreScale) * Math.min(1, dt * 13);

      coreRecoilVy += (-coreRecoilY * 220 - coreRecoilVy * 16) * dt;
      coreRecoilY += coreRecoilVy * dt;

      const targetLauncherY = activeSide === 1 ? g.height - 82 : 82;
      launcherVisualY += (targetLauncherY - launcherVisualY) * Math.min(1, dt * 14);

      if (bouncedKnife) {
        bouncedKnife.vy += 900 * dt;
        bouncedKnife.x += bouncedKnife.vx * dt;
        bouncedKnife.y += bouncedKnife.vy * dt;
        bouncedKnife.rot += bouncedKnife.vrot * dt;
        bouncedKnife.life -= dt;
        if (bouncedKnife.life <= 0) bouncedKnife = null;
      }

      if (!flyingKnife.active && stageBannerTimer <= 0.15 && isActionPressed(input)) {
        flyingKnife.active = true;
        flyingKnife.y = activeSide === 1 ? g.height - 82 : 82;
        flyingKnife.dir = activeSide === 1 ? -1 : 1;
        sfx.throwKnife();
      }

      if (flyingKnife.active) {
        flyingKnife.y += flyingKnife.dir * 1380 * dt;
        const hitBottom =
          flyingKnife.dir < 0 && flyingKnife.y <= cy + coreRadius + 14;
        const hitTop =
          flyingKnife.dir > 0 && flyingKnife.y >= cy - coreRadius - 14;

        if (hitBottom || hitTop) {
          flyingKnife.active = false;
          const worldHitAngle = hitBottom ? Math.PI / 2 : -Math.PI / 2;
          const impactAngle = normalizeAngle(worldHitAngle - coreAngle);
          const impactY = cy + (hitBottom ? coreRadius : -coreRadius);

          for (const b of bonusAngles) {
            if (
              !b.collected &&
              Math.abs(normalizeAngle(impactAngle - b.angle)) < 0.36
            ) {
              b.collected = true;
              bonusPoints += 70;
              sfx.pickup();
              g.particles.burst(cx, impactY, '#fde047', 14);
            }
          }

          if (checkKnifeCollision(impactAngle, stuckAngles, 0.155)) {
            if (!g.tryAbsorbArmorHit?.()) {
              lives--;
              sfx.hit();
            }
            g.shake.add(0.5);
            g.hitstop(0.045);
            g.particles.burst(cx, impactY, '#fb7185', 16);
            bouncedKnife = {
              x: cx,
              y: impactY,
              vx: (Math.random() < 0.5 ? -1 : 1) * 180,
              vy: hitBottom ? 240 : -240,
              rot: 0,
              vrot: 11,
              life: 0.75,
            };
            if (lives <= 0) {
              done = true;
              const totalThrown =
                stageTargets.slice(0, stageIdx).reduce((a, b) => a + b, 0) + knivesThrown;
              g.callbacks.onLose(
                totalThrown * 90 + bonusPoints,
                `Клинок задел другой клинок на этапе ${stageIdx + 1}`
              );
              return;
            }
          } else {
            stuckAngles.push(impactAngle);
            knivesThrown++;
            coreHitFlash = 0.08;
            coreScale = 1.09;
            coreRecoilVy = hitBottom ? -170 : 170;
            sfx.knock();
            g.shake.add(0.2);
            g.particles.burst(cx, impactY, '#fbbf24', 12);

            if (knivesThrown >= targetKnives) {
              if (stageIdx < stageTargets.length - 1) {
                sfx.runeSuccess();
                g.particles.burst(cx, cy, '#fde047', 24);
                setupStage(stageIdx + 1);
              } else {
                done = true;
                g.callbacks.onWin(1650 + bonusPoints + lives * 120);
                return;
              }
            } else {
              activeSide = activeSide === 1 ? -1 : 1;
            }
          }
        }
      }

      g.callbacks.onHudUpdate({
        score: knivesThrown,
        target: targetKnives,
        progressLabel: `Этап ${stageIdx + 1}/${stageTargets.length} · ${knivesThrown}/${targetKnives}`,
        hp: lives,
        maxHp: 3,
      });
    },
    render(c, g) {
      const targetY = cy + coreRecoilY;

      // Tavern stone masonry backdrop + timber floor strip + warm sconce braziers
      drawCobblestoneFloor(c, g.width, g.height - 96, 0, {
        base: '#211517',
        tileA: 'rgba(253, 224, 166, 0.045)',
        tileB: 'rgba(0, 0, 0, 0.22)',
        seam: 'rgba(214, 163, 107, 0.08)',
        seedOffset: 3,
      });

      // Lower wooden floorboards strip
      c.fillStyle = '#331d16';
      c.fillRect(0, g.height - 96, g.width, 96);
      c.strokeStyle = 'rgba(214, 163, 107, 0.22)';
      c.lineWidth = 2;
      c.beginPath();
      c.moveTo(0, g.height - 96);
      c.lineTo(g.width, g.height - 96);
      c.stroke();
      for (let fx = 36; fx < g.width; fx += 72) {
        c.beginPath();
        c.moveTo(fx, g.height - 96);
        c.lineTo(fx, g.height);
        c.stroke();
      }

      // Flanking stone sconce braziers
      for (const [bx, by] of [
        [28, g.height * 0.42],
        [g.width - 28, g.height * 0.42],
      ]) {
        drawBrazier(c, bx, by, speedTimer, '#fbbf24', 'rgba(251, 191, 36, 0.28)');
      }

      const halo = c.createRadialGradient(cx, targetY, 28, cx, targetY, 205);
      halo.addColorStop(
        0,
        stageIdx >= 5 ? 'rgba(251, 113, 133, 0.22)' : 'rgba(251, 191, 36, 0.18)'
      );
      halo.addColorStop(1, 'transparent');
      c.fillStyle = halo;
      c.fillRect(0, 0, g.width, g.height);

      // Stage indicator badge at top-left inside arena
      c.fillStyle = 'rgba(255, 250, 242, 0.14)';
      c.strokeStyle = 'rgba(251, 191, 36, 0.4)';
      c.lineWidth = 1.4;
      c.beginPath();
      c.roundRect(14, 14, 110, 28, 10);
      c.fill();
      c.stroke();
      c.fillStyle = '#fde68a';
      c.font = '800 11px Manrope, sans-serif';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText(`ЭТАП ${stageIdx + 1} / ${stageTargets.length}`, 69, 28);

      // Subtle dashed trajectory guide from active side
      c.strokeStyle = 'rgba(253, 224, 71, 0.24)';
      c.lineWidth = 2;
      c.setLineDash([7, 7]);
      c.beginPath();
      if (activeSide === 1) {
        c.moveTo(cx, g.height - 120);
        c.lineTo(cx, targetY + coreRadius + 12);
      } else {
        c.moveTo(cx, 120);
        c.lineTo(cx, targetY - coreRadius - 12);
      }
      c.stroke();
      c.setLineDash([]);

      c.strokeStyle = 'rgba(253, 224, 71, 0.14)';
      c.lineWidth = 1.5;
      c.beginPath();
      c.arc(cx, targetY, coreRadius + 72, 0, Math.PI * 2);
      c.stroke();

      for (const ang of stuckAngles) {
        const worldAng = ang + coreAngle;
        c.save();
        c.translate(cx, targetY);
        c.rotate(worldAng - Math.PI / 2);
        drawDetailedKnife(c, 0, coreRadius + 40, 0, stageIdx);
        c.restore();
      }

      for (const b of bonusAngles) {
        if (b.collected) continue;
        const worldAng = b.angle + coreAngle;
        const bx = cx + Math.cos(worldAng) * (coreRadius + 20);
        const by = targetY + Math.sin(worldAng) * (coreRadius + 20);
        drawCrystalGem(c, bx, by, 9, speedTimer * 4);
      }

      c.save();
      c.translate(cx, targetY);
      c.scale(coreScale, coreScale);
      c.rotate(coreAngle);
      // Drop shadow
      c.fillStyle = 'rgba(0, 0, 0, 0.35)';
      c.beginPath();
      c.arc(3, 6, coreRadius + 3, 0, Math.PI * 2);
      c.fill();
      // Carved wood log / large target sphere
      c.fillStyle =
        coreHitFlash > 0
          ? '#fffbeb'
          : stageIdx >= 5
            ? '#581c2c'
            : stageIdx >= 2
              ? '#5c3322'
              : '#78350f';
      c.beginPath();
      c.arc(0, 0, coreRadius, 0, Math.PI * 2);
      c.fill();
      // Wood growth rings & carved glowing runes across large sphere
      c.strokeStyle = 'rgba(251, 191, 36, 0.28)';
      c.lineWidth = 2.2;
      for (const rr of [coreRadius - 10, coreRadius - 21, coreRadius - 32]) {
        c.beginPath();
        c.arc(0, 0, rr, 0, Math.PI * 2);
        c.stroke();
      }
      for (let rn = 0; rn < 12; rn++) {
        const ra = (rn * Math.PI) / 6;
        c.strokeStyle = stageIdx >= 5 ? 'rgba(251, 113, 133, 0.5)' : 'rgba(253, 224, 71, 0.44)';
        c.lineWidth = 2.2;
        c.beginPath();
        c.moveTo(Math.cos(ra) * (coreRadius - 18), Math.sin(ra) * (coreRadius - 18));
        c.lineTo(Math.cos(ra) * (coreRadius - 5), Math.sin(ra) * (coreRadius - 5));
        c.stroke();
      }
      c.lineWidth = 5.5;
      c.strokeStyle = stageIdx >= 5 ? '#fb7185' : '#fbbf24';
      c.beginPath();
      c.arc(0, 0, coreRadius, 0, Math.PI * 2);
      c.stroke();
      drawCharacterAvatarOnCanvas(c, 0, 0, coreRadius - 28, g.level.enemyId, {
        hitFlash: coreHitFlash > 0,
        angry: stageIdx >= 4,
      });
      c.restore();

      if (bouncedKnife) {
        drawDetailedKnife(c, bouncedKnife.x, bouncedKnife.y, bouncedKnife.rot, stageIdx);
      }

      const ky = flyingKnife.active ? flyingKnife.y : launcherVisualY;
      const pointDir = flyingKnife.active ? flyingKnife.dir : -activeSide;
      c.save();
      c.translate(cx, ky);
      drawDetailedKnife(c, 0, 0, pointDir > 0 ? Math.PI : 0, stageIdx);
      drawPlayerAvatarOnCanvas(
        c,
        0,
        activeSide === 1 ? 30 : -30,
        16,
        g.profile
      );
      c.restore();

      if (stageBannerTimer > 0) {
        c.save();
        c.globalAlpha = Math.min(1, stageBannerTimer * 2);
        c.fillStyle = 'rgba(43, 28, 24, 0.85)';
        c.strokeStyle = '#fbbf24';
        c.lineWidth = 2.5;
        c.beginPath();
        c.roundRect(cx - 104, targetY - 24, 208, 48, 16);
        c.fill();
        c.stroke();
        c.fillStyle = '#fde68a';
        c.font = '800 16px Manrope, sans-serif';
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        c.fillText(`ЭТАП ${stageIdx + 1} · ${targetKnives} КЛИНКОВ`, cx, targetY);
        c.restore();
      }
    },
  };
}

// 2. WALL KICKERS (4000m, Tuned Asymmetric Gravity, Jump Buffering, Coyote Grace, Non-Tunneling Pillar Latch & Forgiving Spacing)
export function createWallKickersGame(ctx: MiniGameContext): MiniGameInstance {
  const targetHeight = LEVEL_TARGETS.wallKickersMeters;
  const P = WALL_KICKERS_PHYSICS;
  // Calibrated horizontal kick velocity so one jump easily crosses neighboring floating pillars on both mobile & wide PC
  const kickVx = Math.round(Math.min(370, Math.max(245, ctx.width * 0.42)));

  interface FloatingWall {
    id: number;
    baseX: number;
    x: number;
    y: number;
    w: number;
    h: number;
    moveAmp: number;
    movePhase: number;
    spikeSide?: -1 | 1;
    bounceSide?: -1 | 1;
  }

  const walls: FloatingWall[] = [];
  let nextWallId = 1;
  const xAnchors = [0.32, 0.64, 0.38, 0.68, 0.28, 0.60, 0.40, 0.66];

  function createFloatingWall(y: number, index: number): FloatingWall {
    const anchor = xAnchors[index % xAnchors.length];
    const baseX = ctx.width * anchor;
    const h = 176 + (index % 3) * 24;
    const hasMove = index > 4 && index % 5 === 0;
    const hasBounce = index > 0 && index % 4 === 0;
    const hasSideSpike = index > 5 && index % 6 === 0 && !hasBounce;
    return {
      id: nextWallId++,
      baseX,
      x: baseX,
      y,
      w: P.pillarWidth,
      h,
      moveAmp: hasMove ? Math.min(32, ctx.width * 0.05) : 0,
      movePhase: index * 0.95,
      spikeSide: hasSideSpike ? (anchor < 0.5 ? -1 : 1) : undefined,
      bounceSide: hasBounce ? (anchor < 0.5 ? 1 : -1) : undefined,
    };
  }

  for (let i = 0; i < 18; i++) {
    const wy = ctx.height * 0.54 - i * 142;
    walls.push(createFloatingWall(wy, i));
  }

  const startWall = walls[0];
  let latchedWallId: number | null = startWall.id;
  let latchedSide: -1 | 1 = 1; // 1 = right face of pillar, -1 = left face
  let playerX = startWall.x + startWall.w * 0.5 + P.playerRadius;
  let playerY = startWall.y + startWall.h * 0.45;
  let vx = 0;
  let vy = 0;
  let lastSide: -1 | 1 = 1;
  let wallGrace = 0;
  let jumpBuffer = 0;
  let justLeftWallId: number | null = null;
  let reLatchIgnoreTimer = 0;
  let jumpsLeft = 2;
  let spin = 0;
  let squashX = 1;
  let squashY = 1;
  let wallSlideDustTimer = 0;
  let climbed = 0;
  let lives = 3;
  let invuln = 0;
  let done = false;
  let elapsed = 0;
  let bonusStars = 0;

  interface LatchRing {
    x: number;
    y: number;
    life: number;
  }
  const latchRings: LatchRing[] = [];

  interface Hazard {
    y: number;
    baseY: number;
    side: 'crumbleBlock' | 'slider' | 'crossSpinner' | 'laser' | 'pendulum';
    phase: number;
    x: number;
    w: number;
    laserActiveTimer: number;
    crumbleTimer: number;
    broken: boolean;
  }
  const hazards: Hazard[] = [];
  for (let i = 0; i < 14; i++) {
    const mod = i % 5;
    const side: Hazard['side'] =
      mod === 0
        ? 'crumbleBlock'
        : mod === 1
        ? 'slider'
        : mod === 2
        ? 'crossSpinner'
        : mod === 3
        ? 'pendulum'
        : 'laser';
    // Start hazards cleanly above the warm-up climb zone
    const y = -180 - i * 285;
    hazards.push({
      y,
      baseY: y,
      side,
      phase: i * 1.15,
      x: ctx.width * (mod === 0 ? (i % 2 === 0 ? 0.42 : 0.58) : 0.5),
      w: side === 'crumbleBlock' ? 84 : 26,
      laserActiveTimer: i * 0.85,
      crumbleTimer: 0,
      broken: false,
    });
  }

  interface SkyStar {
    x: number;
    y: number;
    collected: boolean;
  }
  const stars: SkyStar[] = [];
  for (let i = 0; i < 16; i++) {
    stars.push({
      x: ctx.width * (0.28 + ((i * 29) % 44) / 100),
      y: ctx.height * 0.28 - i * 185,
      collected: false,
    });
  }

  function triggerWallKick(dir: -1 | 1, g: Parameters<MiniGameInstance['update']>[2]) {
    vx = dir * kickVx;
    vy = P.wallKickVy;
    justLeftWallId = latchedWallId;
    reLatchIgnoreTimer = 0.11;
    latchedWallId = null;
    wallGrace = 0;
    jumpBuffer = 0;
    jumpsLeft = 2;
    squashX = 0.78;
    squashY = 1.26;
    sfx.jump();
    g.particles.burst(playerX, playerY, '#fde047', 8, 125, 3);
  }

  return {
    update(dt, input, g) {
      if (done) return;
      elapsed += dt;
      invuln = Math.max(0, invuln - dt);
      reLatchIgnoreTimer = Math.max(0, reLatchIgnoreTimer - dt);
      if (reLatchIgnoreTimer <= 0) justLeftWallId = null;

      wallGrace = latchedWallId !== null ? P.coyoteTime : Math.max(0, wallGrace - dt);
      jumpBuffer = isActionPressed(input) ? P.jumpBufferTime : Math.max(0, jumpBuffer - dt);

      // Spring squash & stretch smoothly back to 1
      squashX += (1 - squashX) * Math.min(1, dt * 14);
      squashY += (1 - squashY) * Math.min(1, dt * 14);

      for (let i = latchRings.length - 1; i >= 0; i--) {
        latchRings[i].life -= dt * 3.5;
        if (latchRings[i].life <= 0) latchRings.splice(i, 1);
      }

      // Move oscillating floating walls & carry latched player seamlessly
      for (const fw of walls) {
        if (fw.moveAmp > 0) {
          const prevX = fw.x;
          fw.x = fw.baseX + Math.sin(elapsed * 1.25 + fw.movePhase) * fw.moveAmp;
          if (fw.id === latchedWallId) {
            playerX += fw.x - prevX;
          }
        }
      }

      // Consume buffered or live jump input
      if (jumpBuffer > 0) {
        if (latchedWallId !== null || wallGrace > 0) {
          const dir = latchedWallId !== null ? latchedSide : lastSide;
          triggerWallKick(dir, g);
        } else if (jumpsLeft > 0) {
          // Smooth mid-air backflip reversing toward nearest reachable pillar
          const flipDir = Math.abs(vx) > 25 ? -Math.sign(vx) : -lastSide;
          vx = flipDir * kickVx * 0.94;
          vy = P.doubleJumpVy;
          jumpsLeft--;
          jumpBuffer = 0;
          spin = flipDir * Math.PI * 2;
          squashX = 0.82;
          squashY = 1.22;
          sfx.jump();
          g.particles.burst(playerX, playerY, '#fbbf24', 7, 120, 3);
        }
      }

      const prevX = playerX;
      const prevY = playerY;
      const latchedWall =
        latchedWallId !== null ? walls.find((w) => w.id === latchedWallId) : undefined;

      if (latchedWall) {
        vy = P.wallSlideVy;
        vx = 0;
        playerY += vy * dt;
        wallSlideDustTimer -= dt;
        if (wallSlideDustTimer <= 0) {
          wallSlideDustTimer = 0.14;
          g.particles.burst(playerX - latchedSide * 10, playerY + 8, '#fde68a', 2, 35, 2);
        }
        // Gentle edge detach with coyote grace intact
        if (playerY > latchedWall.y + latchedWall.h - 2) {
          latchedWallId = null;
          vy = 35;
        } else if (playerY < latchedWall.y - 6) {
          latchedWallId = null;
          vy = -90;
        }
      } else {
        // Optional subtle A/D / Left/Right mid-air steering while keeping 1-button play effortless
        const axis = getMoveAxis(input);
        if (Math.abs(axis.x) > 0.08) {
          vx += axis.x * P.airSteerAccel * dt;
          vx = Math.max(-kickVx * 1.12, Math.min(kickVx * 1.12, vx));
        }

        // Variable jump height cut + lighter asymmetric gravity for crisp apex hangtime
        const gravity = vy < 0 ? (isActionHeld(input) ? P.gravityUp * 0.9 : P.gravityUp * 1.05) : P.gravityDown;
        vy = Math.min(P.maxFallVy, vy + gravity * dt);
        playerX += vx * dt;
        playerY += vy * dt;
      }

      if (Math.abs(spin) > 0.05) {
        spin += (0 - spin) * Math.min(1, dt * 13);
      } else {
        spin = 0;
      }

      // Soft screen-edge deflection keeps player neatly inside playable sky lane
      const edgePad = 24;
      if (playerX < edgePad) {
        playerX = edgePad;
        vx = Math.max(Math.abs(vx) * 0.9, kickVx * 0.65);
        jumpsLeft = Math.max(1, jumpsLeft);
      } else if (playerX > g.width - edgePad) {
        playerX = g.width - edgePad;
        vx = -Math.max(Math.abs(vx) * 0.9, kickVx * 0.65);
        jumpsLeft = Math.max(1, jumpsLeft);
      }

      // Forgiving non-tunneling collision against all floating pillars
      if (latchedWallId === null) {
        for (const fw of walls) {
          // Wall-mounted bounce pad
          if (fw.bounceSide !== undefined) {
            const padX = fw.x + fw.bounceSide * (fw.w * 0.5 + 11);
            const padY = fw.y + fw.h * 0.45;
            if (Math.hypot(playerX - padX, playerY - padY) < 32) {
              vy = P.bouncePadVy;
              vx = fw.bounceSide * kickVx * 0.96;
              jumpsLeft = 2;
              squashX = 0.75;
              squashY = 1.3;
              sfx.runeSuccess();
              g.particles.burst(padX, padY, '#fde047', 12);
              break;
            }
          }

          if (fw.id === justLeftWallId && reLatchIgnoreTimer > 0) continue;

          const contact = resolveFloatingPillarContact(
            prevX,
            prevY,
            playerX,
            playerY,
            vx,
            vy,
            fw,
            P.playerRadius
          );
          if (!contact) continue;

          if (contact.kind === 'top') {
            playerY = contact.y;
            vy = P.topHopVy;
            jumpsLeft = 2;
            squashX = 1.24;
            squashY = 0.78;
            sfx.jump();
            g.particles.burst(playerX, fw.y, '#fde047', 6);
            break;
          } else {
            playerX = contact.x;
            playerY = contact.y;
            latchedWallId = fw.id;
            latchedSide = contact.side;
            lastSide = contact.side;
            vx = 0;
            vy = P.wallSlideVy;
            jumpsLeft = 2;
            spin = 0;
            squashX = 0.8;
            squashY = 1.22;
            latchRings.push({ x: playerX - contact.side * 8, y: playerY, life: 1 });
            sfx.knock();
            // Instant buffered wall kick on touch if player tapped just before landing
            if (jumpBuffer > 0) {
              triggerWallKick(contact.side, g);
            }
            break;
          }
        }
      }

      const targetScreenY = g.height * 0.58;
      if (playerY < targetScreenY) {
        const diff = targetScreenY - playerY;
        playerY = targetScreenY;
        climbed += diff * P.climbScale;
        for (const fw of walls) fw.y += diff;
        for (const h of hazards) {
          h.y += diff;
          h.baseY += diff;
        }
        for (const s of stars) s.y += diff;
        for (const lr of latchRings) lr.y += diff;
      }

      // Recycle floating pillars above camera
      let minWallY = walls.reduce((m, fw) => Math.min(m, fw.y), ctx.height);
      for (const fw of walls) {
        if (fw.y > g.height + 100) {
          minWallY -= 142;
          const idx = nextWallId++;
          const recycled = createFloatingWall(minWallY, idx);
          fw.baseX = recycled.baseX;
          fw.x = recycled.x;
          fw.y = minWallY;
          fw.w = recycled.w;
          fw.h = recycled.h;
          fw.moveAmp = recycled.moveAmp;
          fw.movePhase = recycled.movePhase;
          fw.spikeSide = recycled.spikeSide;
          fw.bounceSide = recycled.bounceSide;
        }

        // Small forgiving side spike hazard
        if (invuln <= 0 && fw.spikeSide !== undefined) {
          const spX = fw.x + fw.spikeSide * (fw.w * 0.5 + 9);
          const spY = fw.y + fw.h * 0.28;
          if (Math.hypot(playerX - spX, playerY - spY) < 17) {
            if (!g.tryAbsorbArmorHit?.()) {
              lives--;
              sfx.hit();
            }
            invuln = 1.5;
            latchedWallId = null;
            vy = -380;
            vx = fw.spikeSide * kickVx * 0.85;
            g.shake.add(0.35);
          }
        }
      }

      let topHazardY = hazards.reduce((m, h) => Math.min(m, h.y), -180);
      for (const h of hazards) {
        h.laserActiveTimer += dt;
        if (h.side === 'slider') {
          h.x = g.width / 2 + Math.sin(elapsed * 1.55 + h.phase) * (g.width * 0.28);
        }
        if (h.y > g.height + 80) {
          topHazardY -= 285;
          h.y = topHazardY;
          h.baseY = topHazardY;
          h.broken = false;
          h.crumbleTimer = 0;
        }

        if (h.side === 'crumbleBlock') {
          if (h.crumbleTimer > 0) {
            h.crumbleTimer -= dt;
            if (h.crumbleTimer <= 0) {
              h.broken = true;
              g.particles.burst(h.x, h.y, '#a8a29e', 10);
            }
          }
          if (!h.broken) {
            const bx = h.x - h.w / 2;
            const by = h.y - 12;
            if (circleRectIntersect(playerX, playerY, 18, bx, by, h.w, 24)) {
              if (vy >= 0 && playerY < h.y + 6) {
                playerY = by - 17;
                vy = -560;
                jumpsLeft = 2;
                squashX = 1.24;
                squashY = 0.78;
                if (h.crumbleTimer <= 0) h.crumbleTimer = 0.65;
                sfx.jump();
                g.particles.burst(playerX, by, '#fbbf24', 6);
              } else {
                vx = -vx;
                playerX += Math.sign(vx) * 6;
                sfx.knock();
              }
            }
          }
          continue;
        }

        // Warm-up grace: hazards stay harmless below 400 m
        if (climbed < 400 || invuln > 0) continue;

        const takeWallHazardHit = (bounceVy: number) => {
          if (!g.tryAbsorbArmorHit?.()) {
            lives--;
            sfx.hit();
          }
          invuln = 1.5;
          latchedWallId = null;
          vy = bounceVy;
          jumpsLeft = 2;
          g.shake.add(0.35);
        };

        if (h.side === 'slider' && Math.hypot(playerX - h.x, playerY - h.y) < 19) {
          takeWallHazardHit(-360);
        } else if (h.side === 'pendulum') {
          const swingAng = Math.sin(elapsed * 1.65 + h.phase) * 0.85;
          const ballX = h.x + Math.sin(swingAng) * 58;
          const ballY = h.y + Math.cos(swingAng) * 58;
          if (Math.hypot(playerX - ballX, playerY - ballY) < 19) {
            takeWallHazardHit(-360);
          }
        } else if (h.side === 'crossSpinner') {
          const ang = elapsed * 1.6 + h.phase;
          for (const offset of [0, Math.PI / 2, Math.PI, Math.PI * 1.5]) {
            const armX = h.x + Math.cos(ang + offset) * 32;
            const armY = h.y + Math.sin(ang + offset) * 32;
            if (
              Math.hypot(playerX - h.x, playerY - h.y) < 17 ||
              Math.hypot(playerX - armX, playerY - armY) < 13
            ) {
              takeWallHazardHit(-360);
              break;
            }
          }
        } else if (h.side === 'laser') {
          const isFiring = Math.sin(h.laserActiveTimer * 2.0) > 0.68;
          if (isFiring && Math.abs(playerY - h.y) < 10) {
            if (!g.tryAbsorbArmorHit?.()) {
              lives--;
              sfx.laser();
            }
            invuln = 1.5;
            latchedWallId = null;
            vy = -340;
            jumpsLeft = 2;
            g.shake.add(0.4);
          }
        }
      }

      for (const s of stars) {
        if (!s.collected && Math.hypot(playerX - s.x, playerY - s.y) < 32) {
          s.collected = true;
          bonusStars += 80;
          g.callbacks.onStarPickup?.(1);
          sfx.starCollect();
          g.particles.burst(s.x, s.y, '#fde047', 12);
        }
        if (s.y > g.height + 60) {
          s.y -= 2850;
          s.x = g.width * (0.28 + Math.random() * 0.44);
          s.collected = false;
        }
      }

      if (playerY > g.height + 32) {
        if (!g.tryAbsorbArmorHit?.()) {
          lives--;
        }
        if (lives > 0) {
          const visibleWall =
            walls.find((fw) => fw.y > 70 && fw.y + fw.h < g.height - 60) ?? walls[0];
          latchedWallId = visibleWall.id;
          latchedSide = visibleWall.x < g.width * 0.5 ? 1 : -1;
          lastSide = latchedSide;
          playerX = visibleWall.x + latchedSide * (visibleWall.w * 0.5 + P.playerRadius);
          playerY = Math.max(85, Math.min(g.height * 0.62, visibleWall.y + visibleWall.h * 0.45));
          vx = 0;
          vy = 0;
          jumpsLeft = 2;
          invuln = 1.6;
          squashX = 0.82;
          squashY = 1.2;
          sfx.hit();
        }
      }

      if (lives <= 0) {
        done = true;
        g.callbacks.onLose(
          Math.round(climbed) + bonusStars,
          `Подъём прерван на ${Math.round(climbed)} м`
        );
        return;
      }

      if (climbed >= targetHeight) {
        done = true;
        g.callbacks.onWin(targetHeight + bonusStars + lives * 120);
        return;
      }

      g.callbacks.onHudUpdate({
        score: Math.round(climbed),
        target: targetHeight,
        progressLabel: `${Math.round(climbed)}/${targetHeight} м`,
        hp: lives,
        maxHp: 3,
      });
    },
    render(c, g) {
      // Open sky atmosphere & drifting clouds behind suspended floating pillars
      c.fillStyle = 'rgba(253, 186, 116, 0.08)';
      for (let i = 0; i < 6; i++) {
        const cy = ((i * 145 + climbed * 0.4) % (g.height + 80)) - 40;
        const cx = ((i * 193) % (g.width - 120)) + 60;
        c.beginPath();
        c.ellipse(cx, cy, 74, 20, 0, 0, Math.PI * 2);
        c.fill();
      }

      // Distant castle sky arches
      const archYOffset = (climbed * 0.55) % 210;
      for (let ay = archYOffset - 210; ay < g.height + 210; ay += 210) {
        c.strokeStyle = 'rgba(251, 191, 36, 0.075)';
        c.lineWidth = 4;
        c.beginPath();
        c.arc(g.width / 2, ay + 95, 110, Math.PI, 0);
        c.stroke();
      }

      // Floating Mid-Air Wall-Kickers Pillars
      for (const fw of walls) {
        if (fw.y + fw.h < -30 || fw.y > g.height + 30) continue;
        const wx = fw.x - fw.w * 0.5;
        const isCurrent = fw.id === latchedWallId;

        c.fillStyle = 'rgba(0, 0, 0, 0.24)';
        c.beginPath();
        c.roundRect(wx + 4, fw.y + 4, fw.w, fw.h, 8);
        c.fill();

        const wallGrad = c.createLinearGradient(wx, fw.y, wx + fw.w, fw.y);
        wallGrad.addColorStop(0, '#5c3c36');
        wallGrad.addColorStop(0.5, isCurrent ? '#926052' : '#7c5349');
        wallGrad.addColorStop(1, '#472d29');
        c.fillStyle = wallGrad;
        c.strokeStyle = isCurrent ? '#fde047' : '#fbbf24';
        c.lineWidth = isCurrent ? 3 : 2.4;
        c.beginPath();
        c.roundRect(wx, fw.y, fw.w, fw.h, 8);
        c.fill();
        c.stroke();

        // Stone block seams along floating pillar
        c.strokeStyle = 'rgba(251, 191, 36, 0.28)';
        c.lineWidth = 1.4;
        for (let sy = fw.y + 26; sy < fw.y + fw.h - 10; sy += 26) {
          c.beginPath();
          c.moveTo(wx + 3, sy);
          c.lineTo(wx + fw.w - 3, sy);
          c.stroke();
        }

        // Top golden cap (safe bounce ledge)
        c.fillStyle = '#fde68a';
        c.fillRect(wx + 4, fw.y + 2, fw.w - 8, 5);

        // Side spike hazard
        if (fw.spikeSide !== undefined) {
          const sx = fw.x + fw.spikeSide * (fw.w * 0.5);
          const sy = fw.y + fw.h * 0.28;
          c.fillStyle = '#fb7185';
          c.beginPath();
          c.moveTo(sx, sy - 9);
          c.lineTo(sx + fw.spikeSide * 17, sy);
          c.lineTo(sx, sy + 9);
          c.closePath();
          c.fill();
        }

        // Side bounce pad mounted on wall
        if (fw.bounceSide !== undefined) {
          const pxPad = fw.x + fw.bounceSide * (fw.w * 0.5 + 11);
          const pyPad = fw.y + fw.h * 0.45;
          c.fillStyle = '#fde047';
          c.strokeStyle = '#d97706';
          c.lineWidth = 2.2;
          c.beginPath();
          c.arc(pxPad, pyPad, 13, 0, Math.PI * 2);
          c.fill();
          c.stroke();
          drawStarShape(c, pxPad, pyPad, 6, '#78350f');
        }
      }

      for (const s of stars) {
        if (!s.collected && s.y > -20 && s.y < g.height + 20) {
          drawStarShape(c, s.x, s.y, 11, '#fde047', '#f59e0b');
        }
      }

      for (const h of hazards) {
        if (h.y < -65 || h.y > g.height + 65) continue;
        if (h.side === 'crumbleBlock' && !h.broken) {
          const shakeX = h.crumbleTimer > 0 ? Math.sin(elapsed * 45) * 2.5 : 0;
          c.fillStyle = h.crumbleTimer > 0 ? '#9a3412' : '#78350f';
          c.strokeStyle = h.crumbleTimer > 0 ? '#fb7185' : '#fbbf24';
          c.lineWidth = 2;
          c.beginPath();
          c.roundRect(h.x - h.w / 2 + shakeX, h.y - 12, h.w, 24, 6);
          c.fill();
          c.stroke();
          c.fillStyle = '#fef3c7';
          c.fillRect(h.x - h.w / 2 + 6 + shakeX, h.y - 9, h.w - 12, 4);
        } else if (h.side === 'slider') {
          c.save();
          c.translate(h.x, h.y);
          c.rotate(elapsed * 4);
          c.fillStyle = '#fb7185';
          for (let sp = 0; sp < 8; sp++) {
            const ang = (sp * Math.PI) / 4;
            c.beginPath();
            c.moveTo(Math.cos(ang - 0.25) * 10, Math.sin(ang - 0.25) * 10);
            c.lineTo(Math.cos(ang) * 17, Math.sin(ang) * 17);
            c.lineTo(Math.cos(ang + 0.25) * 10, Math.sin(ang + 0.25) * 10);
            c.closePath();
            c.fill();
          }
          c.fillStyle = '#3b2322';
          c.beginPath();
          c.arc(0, 0, 10, 0, Math.PI * 2);
          c.fill();
          c.strokeStyle = '#fbbf24';
          c.lineWidth = 2;
          c.stroke();
          c.restore();
        } else if (h.side === 'crossSpinner') {
          c.save();
          c.translate(h.x, h.y);
          c.rotate(elapsed * 1.6 + h.phase);
          c.strokeStyle = '#d97706';
          c.lineWidth = 5;
          c.beginPath();
          c.moveTo(-36, 0);
          c.lineTo(36, 0);
          c.moveTo(0, -36);
          c.lineTo(0, 36);
          c.stroke();
          for (const [sx, sy] of [
            [-36, 0],
            [36, 0],
            [0, -36],
            [0, 36],
          ]) {
            c.fillStyle = '#fb7185';
            c.beginPath();
            c.arc(sx, sy, 7, 0, Math.PI * 2);
            c.fill();
          }
          c.fillStyle = '#47302d';
          c.beginPath();
          c.arc(0, 0, 10, 0, Math.PI * 2);
          c.fill();
          c.strokeStyle = '#fbbf24';
          c.lineWidth = 2;
          c.stroke();
          c.restore();
        } else if (h.side === 'pendulum') {
          const swingAng = Math.sin(elapsed * 1.65 + h.phase) * 0.85;
          const ballX = h.x + Math.sin(swingAng) * 58;
          const ballY = h.y + Math.cos(swingAng) * 58;
          c.strokeStyle = '#94a3b8';
          c.lineWidth = 3;
          c.beginPath();
          c.moveTo(h.x, h.y);
          c.lineTo(ballX, ballY);
          c.stroke();
          c.fillStyle = '#334155';
          c.beginPath();
          c.arc(h.x, h.y, 6, 0, Math.PI * 2);
          c.fill();
          c.fillStyle = '#fb7185';
          c.strokeStyle = '#fbbf24';
          c.lineWidth = 2.4;
          c.beginPath();
          c.arc(ballX, ballY, 13, 0, Math.PI * 2);
          c.fill();
          c.stroke();
        } else if (h.side === 'laser') {
          const cycle = Math.sin(h.laserActiveTimer * 2.0);
          if (cycle > 0.68) {
            c.fillStyle = 'rgba(251, 113, 133, 0.28)';
            c.fillRect(0, h.y - 7, g.width, 14);
            c.fillStyle = '#fb7185';
            c.fillRect(0, h.y - 2.5, g.width, 5);
          } else if (cycle > 0.1) {
            c.strokeStyle = 'rgba(251, 191, 36, 0.72)';
            c.setLineDash([6, 6]);
            c.beginPath();
            c.moveTo(0, h.y);
            c.lineTo(g.width, h.y);
            c.stroke();
            c.setLineDash([]);
          }
        }
      }

      // Impact ring pulses when latching onto pillars
      for (const lr of latchRings) {
        c.save();
        c.globalAlpha = Math.max(0, lr.life * 0.65);
        c.strokeStyle = '#fde047';
        c.lineWidth = 2.2;
        c.beginPath();
        c.arc(lr.x, lr.y, 10 + (1 - lr.life) * 20, 0, Math.PI * 2);
        c.stroke();
        c.restore();
      }

      c.fillStyle = `rgba(253, 224, 71, ${(0.08 + Math.sin(elapsed * 4) * 0.03).toFixed(2)})`;
      c.beginPath();
      c.arc(playerX, playerY, 26, 0, Math.PI * 2);
      c.fill();

      c.save();
      c.translate(playerX, playerY);
      c.rotate(spin);
      c.scale(squashX, squashY);
      drawHumanoidAvatar(c, 0, 0, 0.96, g.profile, {
        walkPhase: elapsed * 3.4,
        moving: latchedWallId === null,
        hitFlash: invuln > 0 && Math.floor(invuln * 14) % 2 === 0,
      });
      c.restore();
    },
  };
}

// 3. GEOMETRY DASH EXTENDED (10400px rhythm track, improved jump arc physics, wider obstacle spacing, 100% collectible stars)
export function createGeometryDashGame(ctx: MiniGameContext): MiniGameInstance {
  const groundY = ctx.height * 0.76;
  const ceilY = ctx.height * 0.14;
  const px = 104;
  const r = 18;
  let py = groundY - r;
  let vy = 0;
  let rot = 0;
  let grounded = true;
  let coyote = 0;
  let jumpBuffer = 0;
  let progress = 0;
  let elapsed = 0;
  const trackLength = 10400;
  const speed = 248;
  let lives = 3;
  let invuln = 0;
  let done = false;

  const trail: { x: number; y: number; alpha: number }[] = [];

  interface Obstacle {
    x: number;
    kind:
      | 'spike'
      | 'doubleSpike'
      | 'block'
      | 'platform'
      | 'ceilArch'
      | 'pad'
      | 'orb';
    w?: number;
    h?: number;
    y?: number;
    used?: boolean;
  }

  interface TrackStar {
    x: number;
    y: number;
    collected: boolean;
  }

  const obstacles: Obstacle[] = [];
  const stars: TrackStar[] = [];

  let cursor = 520;
  let idx = 0;
  while (cursor < trackLength - 420) {
    const pattern = idx % 7;
    if (pattern === 0) {
      // Wide-spaced rhythm spikes with crystals placed right at the lower jump apex
      obstacles.push({ x: cursor, kind: 'spike' });
      stars.push({ x: cursor, y: groundY - 76, collected: false });
      obstacles.push({ x: cursor + 265, kind: 'spike' });
      stars.push({ x: cursor + 265, y: groundY - 76, collected: false });
    } else if (pattern === 1) {
      // Solid walkable block + reachable crystal on top -> spaced spike after clean landing
      obstacles.push({ x: cursor, kind: 'block', y: groundY - 40, w: 100, h: 40 });
      stars.push({ x: cursor, y: groundY - 74, collected: false });
      obstacles.push({ x: cursor + 265, kind: 'spike' });
      stars.push({ x: cursor + 265, y: groundY - 76, collected: false });
    } else if (pattern === 2) {
      // Clean two-step staircase with guaranteed jump reach to every crystal
      obstacles.push({ x: cursor, kind: 'block', y: groundY - 38, w: 96, h: 38 });
      stars.push({ x: cursor, y: groundY - 72, collected: false });
      obstacles.push({ x: cursor + 195, kind: 'platform', y: groundY - 76, w: 112, h: 18 });
      stars.push({ x: cursor + 195, y: groundY - 108, collected: false });
    } else if (pattern === 3) {
      // Yellow jump pad launching cleanly onto elevated bridge with twin bridge crystals
      obstacles.push({ x: cursor, kind: 'pad' });
      obstacles.push({ x: cursor + 165, kind: 'platform', y: groundY - 102, w: 156, h: 18 });
      stars.push({ x: cursor + 138, y: groundY - 134, collected: false });
      stars.push({ x: cursor + 192, y: groundY - 134, collected: false });
    } else if (pattern === 4) {
      // Double spike + wide-spaced ceiling arch tunnel with floor-level crystal
      obstacles.push({ x: cursor, kind: 'doubleSpike' });
      stars.push({ x: cursor, y: groundY - 80, collected: false });
      obstacles.push({ x: cursor + 305, kind: 'ceilArch', w: 96, y: groundY - 110 });
      stars.push({ x: cursor + 305, y: groundY - 34, collected: false });
    } else if (pattern === 5) {
      // Jump orb smoothly guiding onto raised bridge platform
      obstacles.push({ x: cursor + 45, kind: 'orb', y: groundY - 72 });
      obstacles.push({ x: cursor + 195, kind: 'platform', y: groundY - 74, w: 124, h: 18 });
      stars.push({ x: cursor + 195, y: groundY - 106, collected: false });
    } else {
      // Walkable block + widely spaced double spike
      obstacles.push({ x: cursor, kind: 'block', y: groundY - 40, w: 84, h: 40 });
      stars.push({ x: cursor, y: groundY - 74, collected: false });
      obstacles.push({ x: cursor + 265, kind: 'doubleSpike' });
      stars.push({ x: cursor + 265, y: groundY - 80, collected: false });
    }
    cursor += 485;
    idx++;
  }

  return {
    update(dt, input, g) {
      if (done) return;
      elapsed += dt;
      invuln = Math.max(0, invuln - dt);
      progress += speed * dt;

      const pressed = isActionPressed(input) || input.pointerJustPressed;
      const held = isActionHeld(input) || input.pointerDown;

      if (pressed || held) {
        jumpBuffer = 0.13;
      } else {
        jumpBuffer = Math.max(0, jumpBuffer - dt);
      }
      coyote = grounded ? 0.11 : Math.max(0, coyote - dt);

      // Jump orb trigger in mid-air (generous 42px trigger radius)
      if (pressed || held) {
        for (const o of obstacles) {
          if (o.kind !== 'orb' || o.used) continue;
          const sx = px + (o.x - progress);
          const oy = o.y ?? groundY - 82;
          if (Math.hypot(sx - px, oy - py) < 42) {
            o.used = true;
            vy = -565;
            grounded = false;
            coyote = 0;
            jumpBuffer = 0;
            sfx.runeSuccess();
            g.particles.burst(px, py, '#fde047', 12, 150, 3);
            break;
          }
        }
      }

      if (jumpBuffer > 0 && coyote > 0) {
        vy = -575;
        grounded = false;
        coyote = 0;
        jumpBuffer = 0;
        sfx.jump();
        g.particles.burst(px - 8, py + r - 2, '#fdba74', 6, 110, 3);
      }

      const prevPy = py;
      vy += 1560 * dt;
      py += vy * dt;

      if (py - r < ceilY) {
        py = ceilY + r;
        if (vy < 0) vy = 40;
      }

      let landed = false;

      // Top landing on solid blocks & one-way platforms
      for (const o of obstacles) {
        if (o.kind !== 'platform' && o.kind !== 'block') continue;
        const sx = px + (o.x - progress);
        const bw = o.w ?? 96;
        const topY = o.y ?? groundY - 42;
        if (
          vy >= 0 &&
          prevPy + r <= topY + 14 &&
          py + r >= topY &&
          px + r * 0.75 >= sx - bw / 2 &&
          px - r * 0.75 <= sx + bw / 2
        ) {
          py = topY - r;
          vy = 0;
          landed = true;
          break;
        }
      }

      // Continuous solid floor (zero pointless pits!)
      if (!landed && py >= groundY - r) {
        py = groundY - r;
        vy = 0;
        landed = true;
      }

      if (landed) {
        grounded = true;
        const targetRot = Math.round(rot / (Math.PI / 2)) * (Math.PI / 2);
        rot += (targetRot - rot) * Math.min(1, dt * 22);
      } else {
        grounded = false;
        rot += dt * 4.25;
      }

      // Yellow jump pad boost
      for (const o of obstacles) {
        if (o.kind !== 'pad' || o.used) continue;
        const sx = px + (o.x - progress);
        if (Math.abs(sx - px) < 28 && Math.abs(py + r - groundY) < 20) {
          o.used = true;
          vy = -695;
          grounded = false;
          coyote = 0;
          sfx.runeSuccess();
          g.particles.burst(px, groundY - 6, '#fde047', 12, 160, 3);
        }
      }

      // Crystal pickups (generous 32px reach so jump-arc crystals always register)
      for (const s of stars) {
        if (s.collected) continue;
        const sx = px + (s.x - progress);
        if (Math.hypot(sx - px, s.y - py) < 32) {
          s.collected = true;
          sfx.starCollect();
          g.callbacks.onStarPickup?.(1);
          g.particles.burst(sx, s.y, '#38bdf8', 10, 130, 3);
        }
      }

      // Trail particles behind cube
      trail.push({ x: px - 10, y: py, alpha: 0.55 });
      for (let i = trail.length - 1; i >= 0; i--) {
        trail[i].x -= speed * dt;
        trail[i].alpha -= dt * 2.2;
        if (trail[i].alpha <= 0) trail.splice(i, 1);
      }

      // Fair hitbox collisions (spikes, block side walls, ceiling arches)
      if (invuln <= 0) {
        const takeDashHit = (bounceVy: number) => {
          if (!g.tryAbsorbArmorHit?.()) {
            lives--;
            sfx.hit();
          }
          invuln = 1.15;
          vy = bounceVy;
          g.shake.add(0.45);
          g.particles.burst(px, py, '#fb7185', 16);
        };

        for (const o of obstacles) {
          const sx = px + (o.x - progress);
          if (o.kind === 'spike' || o.kind === 'doubleSpike') {
            const halfW = o.kind === 'doubleSpike' ? 20 : 10;
            if (Math.abs(sx - px) < halfW + 8 && py + r - 4 > groundY - 23) {
              takeDashHit(-380);
              break;
            }
          } else if (o.kind === 'block') {
            const bw = o.w ?? 80;
            const bh = o.h ?? 40;
            const topY = o.y ?? groundY - bh;
            // Side impact only when strictly below the top landing ledge
            if (
              py + r > topY + 14 &&
              circleRectIntersect(px, py, r - 3, sx - bw / 2, topY, bw, bh)
            ) {
              grounded = false;
              takeDashHit(-440);
              break;
            }
          } else if (o.kind === 'ceilArch') {
            const bw = o.w ?? 92;
            const bottomY = o.y ?? groundY - 112;
            const bh = Math.max(24, bottomY - ceilY);
            if (circleRectIntersect(px, py, r - 3, sx - bw / 2, ceilY, bw, bh)) {
              takeDashHit(180);
              break;
            }
          }
        }
      }

      if (lives <= 0) {
        done = true;
        const pct = Math.min(99, Math.round((progress / trackLength) * 100));
        g.callbacks.onLose(pct, `Столкновение на ${pct}% трассы`);
        return;
      }

      if (progress >= trackLength) {
        done = true;
        g.callbacks.onWin(1950 + lives * 150);
        return;
      }

      const pct = Math.min(100, Math.round((progress / trackLength) * 100));
      g.callbacks.onHudUpdate({
        score: pct,
        target: 100,
        progressLabel: `${pct}%`,
        hp: lives,
        maxHp: 3,
      });
    },
    render(c, g) {
      c.fillStyle = '#3b2322';
      c.fillRect(0, 0, g.width, ceilY);
      c.fillRect(0, groundY, g.width, g.height - groundY);

      // Floor checkerboard/block texture so horizontal pace reads crisply
      const tileOffset = -(progress % 48);
      for (let x = tileOffset - 48; x < g.width + 48; x += 48) {
        c.fillStyle = 'rgba(253, 186, 116, 0.08)';
        c.fillRect(x, groundY + 4, 42, 20);
        c.fillRect(x + 24, groundY + 28, 42, 20);
      }

      // Parallax Neon Geometry Pillars & Pulsing Towers
      const beatPulse = 0.05 + Math.abs(Math.sin(elapsed * 4.5)) * 0.06;
      c.fillStyle = `rgba(251, 191, 36, ${beatPulse.toFixed(2)})`;
      const colShift = -(progress * 0.25) % 140;
      for (let x = colShift - 140; x < g.width + 140; x += 140) {
        c.fillRect(x, ceilY, 26, groundY - ceilY);
        c.fillStyle = 'rgba(253, 224, 71, 0.1)';
        c.fillRect(x + 48, groundY - 90, 14, 90);
        c.fillStyle = `rgba(251, 191, 36, ${beatPulse.toFixed(2)})`;
      }

      c.strokeStyle = 'rgba(253, 186, 116, 0.13)';
      c.lineWidth = 1;
      const offset = -(progress % 64);
      for (let x = offset; x < g.width; x += 64) {
        c.beginPath();
        c.moveTo(x, ceilY);
        c.lineTo(x, groundY);
        c.stroke();
      }

      c.strokeStyle = '#fdba74';
      c.lineWidth = 3.5;
      c.beginPath();
      c.moveTo(0, ceilY);
      c.lineTo(g.width, ceilY);
      c.moveTo(0, groundY);
      c.lineTo(g.width, groundY);
      c.stroke();

      // Finish Portal near end of track
      const portalX = px + (trackLength - progress);
      if (portalX > -80 && portalX < g.width + 80) {
        const pulse = 1 + Math.sin(elapsed * 6) * 0.06;
        c.save();
        c.translate(portalX, groundY - 76);
        c.scale(pulse, pulse);
        c.fillStyle = 'rgba(253, 224, 71, 0.22)';
        c.beginPath();
        c.ellipse(0, 0, 26, 68, 0, 0, Math.PI * 2);
        c.fill();
        c.strokeStyle = '#fde047';
        c.lineWidth = 4;
        c.beginPath();
        c.ellipse(0, 0, 18, 58, 0, 0, Math.PI * 2);
        c.stroke();
        c.fillStyle = '#fffaf2';
        c.font = '800 11px Manrope, sans-serif';
        c.textAlign = 'center';
        c.fillText('ФИНИШ', 0, -68);
        c.restore();
      }

      // Collectible sparkling crystals (replacing stars)
      for (const s of stars) {
        if (s.collected) continue;
        const sx = px + (s.x - progress);
        if (sx < -30 || sx > g.width + 30) continue;
        drawCrystalGem(c, sx, s.y + Math.sin(elapsed * 4 + s.x) * 3, 12, elapsed * 3.5 + s.x);
      }

      // Obstacles
      for (const o of obstacles) {
        const sx = px + (o.x - progress);
        if (sx < -120 || sx > g.width + 120) continue;

        if (o.kind === 'block') {
          const bw = o.w ?? 80;
          const bh = o.h ?? 40;
          const topY = o.y ?? groundY - bh;
          c.fillStyle = '#6d3528';
          c.strokeStyle = '#fbbf24';
          c.lineWidth = 2.5;
          c.beginPath();
          c.roundRect(sx - bw / 2, topY, bw, bh, 5);
          c.fill();
          c.stroke();
          // Crisp inner block highlights so walkable top is unmistakable
          c.fillStyle = 'rgba(254, 243, 199, 0.18)';
          c.fillRect(sx - bw / 2 + 5, topY + 4, bw - 10, 6);
        } else if (o.kind === 'platform') {
          const pw = o.w ?? 110;
          const pyTop = o.y ?? groundY - 96;
          c.fillStyle = '#78350f';
          c.strokeStyle = '#fbbf24';
          c.lineWidth = 2.2;
          c.beginPath();
          c.roundRect(sx - pw / 2, pyTop, pw, o.h ?? 18, 6);
          c.fill();
          c.stroke();
          c.fillStyle = '#fde68a';
          c.fillRect(sx - pw / 2 + 8, pyTop + 3, pw - 16, 3);
        } else if (o.kind === 'ceilArch') {
          const bw = o.w ?? 92;
          const bottomY = o.y ?? groundY - 112;
          const bh = Math.max(24, bottomY - ceilY);
          c.fillStyle = '#5c2d28';
          c.strokeStyle = '#fb923c';
          c.lineWidth = 2.5;
          c.beginPath();
          c.roundRect(sx - bw / 2, ceilY - 2, bw, bh, [0, 0, 8, 8]);
          c.fill();
          c.stroke();
          c.fillStyle = 'rgba(251, 146, 60, 0.25)';
          c.fillRect(sx - bw / 2 + 6, ceilY + bh - 10, bw - 12, 4);
        } else if (o.kind === 'pad') {
          c.fillStyle = o.used ? '#fb923c' : '#fde047';
          c.beginPath();
          c.roundRect(sx - 20, groundY - 11, 40, 11, 5);
          c.fill();
          c.strokeStyle = '#f59e0b';
          c.lineWidth = 2;
          c.stroke();
        } else if (o.kind === 'orb') {
          const oy = o.y ?? groundY - 78;
          const pulse = 1 + Math.sin(elapsed * 7) * 0.1;
          c.save();
          c.translate(sx, oy);
          c.scale(pulse, pulse);
          c.strokeStyle = o.used ? '#f59e0b' : '#fde047';
          c.lineWidth = 3;
          c.beginPath();
          c.arc(0, 0, 15, 0, Math.PI * 2);
          c.stroke();
          c.fillStyle = o.used ? 'rgba(251,146,60,0.4)' : '#fde047';
          c.beginPath();
          c.arc(0, 0, 8, 0, Math.PI * 2);
          c.fill();
          c.restore();
        } else {
          const count = o.kind === 'doubleSpike' ? 2 : 1;
          for (let k = 0; k < count; k++) {
            const bx = sx + (k - (count - 1) / 2) * 23;
            c.fillStyle = '#fb7185';
            c.beginPath();
            c.moveTo(bx - 11, groundY);
            c.lineTo(bx, groundY - 26);
            c.lineTo(bx + 11, groundY);
            c.closePath();
            c.fill();
            c.fillStyle = 'rgba(255,255,255,0.3)';
            c.beginPath();
            c.moveTo(bx - 4, groundY);
            c.lineTo(bx, groundY - 21);
            c.lineTo(bx + 2, groundY);
            c.closePath();
            c.fill();
          }
        }
      }

      // Smooth trail behind the player cube using avatar frame color
      const avatarFrameHex = getPlayerAvatarFrameColor(g.profile);
      for (const t of trail) {
        c.save();
        c.globalAlpha = Math.max(0, t.alpha * 0.45);
        c.fillStyle = avatarFrameHex;
        c.beginPath();
        c.arc(t.x, t.y, 8, 0, Math.PI * 2);
        c.fill();
        c.restore();
      }

      // Crisp Geometry Dash rounded square aura around the player avatar matching avatar color
      const flash = invuln > 0 && Math.floor(invuln * 14) % 2 === 0;
      c.save();
      c.translate(px, py);
      c.rotate(rot);
      c.fillStyle = flash ? '#ffffff' : avatarFrameHex;
      c.strokeStyle = '#fffaf2';
      c.lineWidth = 2;
      c.beginPath();
      c.roundRect(-r - 2, -r - 2, (r + 2) * 2, (r + 2) * 2, 9);
      c.fill();
      c.stroke();
      c.restore();

      drawPlayerAvatarOnCanvas(c, px, py, r - 2, g.profile, {
        rotation: rot,
        hitFlash: flash,
      });
    },
  };
}

// 4. NYAN CAT / CREATIVE COSMIC FLIGHT (4500m, milk glasses, turbo cookies that smash worms/clones/beetles, dynamic worms, Nyan-body evil clones & space beetles)
export function createJetpackGame(ctx: MiniGameContext): MiniGameInstance {
  const targetDist = LEVEL_TARGETS.rainbowFlightMeters;
  const px = 110;
  let py = ctx.height * 0.5;
  let vy = 0;
  let dist = 0;
  let lives = 3;
  let invuln = 0;
  let turboTimer = 0;
  let done = false;
  let spawnTimer = 0.4;
  let elapsed = 0;
  let bonusStars = 0;

  const trail: { x: number; y: number }[] = [];
  interface Rocket {
    x: number;
    y: number;
    warnTimer: number;
    speed: number;
  }
  interface LaserBeam {
    x: number;
    y1: number;
    y2: number;
  }
  interface Pickup {
    x: number;
    y: number;
    kind: 'milk' | 'cookie' | 'candy';
  }
  interface SpaceWorm {
    x: number;
    baseY: number;
    curY: number;
    yAmp: number;
    yFreq: number;
    phase: number;
    speed: number;
    segments: number;
  }
  interface EvilClone {
    x: number;
    y: number;
    vx: number;
    vy: number;
    phase: number;
  }
  interface SpaceBeetle {
    x: number;
    y: number;
    vx: number;
    vy: number;
    phase: number;
  }
  const rockets: Rocket[] = [];
  const lasers: LaserBeam[] = [];
  const pickups: Pickup[] = [];
  const worms: SpaceWorm[] = [];
  const clones: EvilClone[] = [];
  const beetles: SpaceBeetle[] = [];

  return {
    update(dt, input, g) {
      if (done) return;
      elapsed += dt;
      invuln = Math.max(0, invuln - dt);
      turboTimer = Math.max(0, turboTimer - dt);
      const thrust = isActionHeld(input);

      if (thrust) {
        vy -= 1150 * dt;
        if (Math.random() < 0.45) {
          g.particles.spawn(
            px - 18,
            py + 6,
            -180,
            (Math.random() - 0.5) * 70,
            turboTimer > 0 ? '#38bdf8' : '#fde047',
            4,
            0.35,
            0
          );
        }
      } else {
        vy += 880 * dt;
      }

      vy = Math.max(-340, Math.min(350, vy));
      py += vy * dt;
      if (py < 36) {
        py = 36;
        vy = 0;
      }
      if (py > g.height - 36) {
        py = g.height - 36;
        vy = 0;
      }

      const speedMult = turboTimer > 0 ? 2.25 : 1;
      dist += 94 * speedMult * dt;
      trail.unshift({ x: px - 18, y: py });
      if (trail.length > 34) trail.pop();
      for (let i = 1; i < trail.length; i++) {
        trail[i].x -= 265 * speedMult * dt;
      }

      spawnTimer += dt * speedMult;
      if (spawnTimer > 1.08) {
        spawnTimer = 0;
        const rRoll = Math.random();
        if (rRoll < 0.28) {
          rockets.push({
            x: g.width + 40,
            y: 65 + Math.random() * (g.height - 130),
            warnTimer: 0.85,
            speed: 350 + Math.min(165, dist * 0.08),
          });
        } else if (rRoll < 0.48) {
          const y1 = 68 + Math.random() * (g.height - 230);
          lasers.push({ x: g.width + 40, y1, y2: y1 + 108 });
        } else if (rRoll < 0.68) {
          const by = 110 + Math.random() * (g.height - 220);
          worms.push({
            x: g.width + 65,
            baseY: by,
            curY: by,
            yAmp: 34 + Math.random() * 28,
            yFreq: 2.3 + Math.random() * 1.4,
            phase: Math.random() * Math.PI * 2,
            speed: 215 + Math.random() * 55,
            segments: 6,
          });
        } else if (rRoll < 0.85) {
          beetles.push({
            x: g.width + 42,
            y: 80 + Math.random() * (g.height - 160),
            vx: -(245 + Math.random() * 55),
            vy: (Math.random() - 0.5) * 90,
            phase: Math.random() * 6,
          });
        } else {
          clones.push({
            x: g.width + 42,
            y: 75 + Math.random() * (g.height - 150),
            vx: -255,
            vy: 0,
            phase: Math.random() * 6,
          });
        }

        // Milk glasses, Cookie speed boosts, and Healing Candies
        const pRoll = Math.random();
        if (pRoll < 0.54) {
          const cy = 84 + Math.random() * (g.height - 168);
          for (let s = 0; s < 3; s++) {
            pickups.push({
              x: g.width + 45 + s * 36,
              y: cy + Math.sin(s) * 18,
              kind: 'milk',
            });
          }
        } else if (pRoll < 0.8) {
          pickups.push({
            x: g.width + 55,
            y: 80 + Math.random() * (g.height - 160),
            kind: 'cookie',
          });
        } else if (pRoll < 0.94) {
          pickups.push({
            x: g.width + 55,
            y: 80 + Math.random() * (g.height - 160),
            kind: 'candy',
          });
        }
      }

      for (let i = pickups.length - 1; i >= 0; i--) {
        const pk = pickups[i];
        pk.x -= 215 * speedMult * dt;
        if (Math.hypot(pk.x - px, pk.y - py) < 30) {
          if (pk.kind === 'milk') {
            bonusStars += 35;
            g.callbacks.onStarPickup?.(1);
            sfx.starCollect();
            g.particles.burst(pk.x, pk.y, '#fffbeb', 9);
          } else if (pk.kind === 'cookie') {
            turboTimer = 3.8;
            bonusStars += 65;
            sfx.runeSuccess();
            g.particles.burst(pk.x, pk.y, '#fbbf24', 16);
          } else {
            lives = Math.min(3, lives + 1);
            bonusStars += 55;
            sfx.heal();
            g.particles.burst(pk.x, pk.y, '#6ee7b7', 16);
          }
          pickups.splice(i, 1);
          continue;
        }
        if (pk.x < -36) pickups.splice(i, 1);
      }

      const takeFlightHit = (hitKind: 'hit' | 'laser') => {
        if (!g.tryAbsorbArmorHit?.()) {
          lives--;
          if (hitKind === 'laser') sfx.laser();
          else sfx.hit();
        }
        invuln = 1.1;
        g.shake.add(0.48);
        g.particles.burst(px, py, '#fb7185', 16);
      };

      // Dynamically slithering Cosmic Worms (killable during Cookie Turbo!)
      for (let i = worms.length - 1; i >= 0; i--) {
        const w = worms[i];
        w.x -= w.speed * speedMult * dt;
        w.phase += dt;
        w.curY = Math.max(
          52,
          Math.min(g.height - 52, w.baseY + Math.sin(elapsed * w.yFreq + w.phase) * w.yAmp)
        );
        let hitWorm = false;
        for (let seg = 0; seg < w.segments; seg++) {
          const sx = w.x + seg * 15;
          const sy = w.curY + Math.sin(w.phase * 7 + seg * 0.8) * 10;
          if (Math.hypot(sx - px, sy - py) < (turboTimer > 0 ? 32 : 22)) {
            hitWorm = true;
            break;
          }
        }
        if (hitWorm) {
          if (turboTimer > 0) {
            bonusStars += 55;
            sfx.explosion();
            g.particles.burst(w.x, w.curY, '#c084fc', 16);
            worms.splice(i, 1);
            continue;
          } else if (invuln <= 0) {
            takeFlightHit('hit');
          }
        }
        if (w.x < -120) worms.splice(i, 1);
      }

      // Space Beetles (killable during Cookie Turbo!)
      for (let i = beetles.length - 1; i >= 0; i--) {
        const b = beetles[i];
        b.phase += dt;
        b.x += b.vx * speedMult * dt;
        b.y += (b.vy + Math.sin(b.phase * 4.2) * 85) * dt;
        if (b.y < 44) {
          b.y = 44;
          b.vy = Math.abs(b.vy);
        } else if (b.y > g.height - 44) {
          b.y = g.height - 44;
          b.vy = -Math.abs(b.vy);
        }
        if (Math.hypot(b.x - px, b.y - py) < (turboTimer > 0 ? 32 : 23)) {
          if (turboTimer > 0) {
            bonusStars += 60;
            sfx.explosion();
            g.particles.burst(b.x, b.y, '#34d399', 16);
            beetles.splice(i, 1);
            continue;
          }
          if (invuln <= 0) {
            takeFlightHit('hit');
            beetles.splice(i, 1);
            continue;
          }
        }
        if (b.x < -48) beetles.splice(i, 1);
      }

      // Evil Nyan-Cat Dopplegangers (killable during Cookie Turbo!)
      for (let i = clones.length - 1; i >= 0; i--) {
        const cl = clones[i];
        cl.phase += dt;
        cl.x += cl.vx * speedMult * dt;
        const dy = py - cl.y;
        cl.vy += Math.sign(dy) * 230 * dt;
        cl.vy = Math.max(-135, Math.min(135, cl.vy));
        cl.y += cl.vy * dt;
        if (Math.hypot(cl.x - px, cl.y - py) < (turboTimer > 0 ? 34 : 26)) {
          if (turboTimer > 0) {
            bonusStars += 65;
            sfx.explosion();
            g.particles.burst(cl.x, cl.y, '#fde047', 16);
            clones.splice(i, 1);
            continue;
          }
          if (invuln <= 0) {
            takeFlightHit('hit');
            clones.splice(i, 1);
            continue;
          }
        }
        if (cl.x < -56) clones.splice(i, 1);
      }

      for (let i = rockets.length - 1; i >= 0; i--) {
        const r = rockets[i];
        if (r.warnTimer > 0) {
          r.warnTimer -= dt;
        } else {
          r.x -= r.speed * speedMult * dt;
        }
        if (invuln <= 0 && turboTimer <= 0 && Math.hypot(r.x - px, r.y - py) < 22) {
          takeFlightHit('hit');
          rockets.splice(i, 1);
          continue;
        }
        if (r.x < -50) rockets.splice(i, 1);
      }

      for (let i = lasers.length - 1; i >= 0; i--) {
        const l = lasers[i];
        l.x -= 225 * speedMult * dt;
        if (
          invuln <= 0 &&
          turboTimer <= 0 &&
          Math.abs(l.x - px) < 16 &&
          py >= l.y1 - 10 &&
          py <= l.y2 + 10
        ) {
          takeFlightHit('laser');
        }
        if (l.x < -40) lasers.splice(i, 1);
      }

      if (lives <= 0) {
        done = true;
        g.callbacks.onLose(
          Math.round(dist) + bonusStars,
          `Сбит на ${Math.round(dist)} м`
        );
        return;
      }
      if (dist >= targetDist) {
        done = true;
        g.callbacks.onWin(targetDist + bonusStars + lives * 100);
        return;
      }

      g.callbacks.onHudUpdate({
        score: Math.round(dist),
        target: targetDist,
        progressLabel: `${Math.round(dist)}/${targetDist} м${turboTimer > 0 ? ' · ТУРБО' : ''}`,
        hp: lives,
        maxHp: 3,
      });
    },
    render(c, g) {
      // Cosmic sky parallax stars, nebula clouds & distant ringed planets
      c.fillStyle = 'rgba(255, 250, 242, 0.55)';
      for (let st = 0; st < 32; st++) {
        const sx = (((st * 83 - elapsed * (24 + (st % 3) * 16)) % g.width) + g.width) % g.width;
        const sy = (st * 67) % g.height;
        c.fillRect(sx, sy, st % 2 === 0 ? 2 : 3.2, st % 2 === 0 ? 2 : 3.2);
      }

      const nebX = g.width - (((elapsed * 22 + 90) % (g.width + 240)) - 120);
      const neb = c.createRadialGradient(nebX, g.height * 0.65, 10, nebX, g.height * 0.65, 130);
      neb.addColorStop(0, 'rgba(168, 85, 247, 0.2)');
      neb.addColorStop(1, 'transparent');
      c.fillStyle = neb;
      c.fillRect(0, 0, g.width, g.height);

      // Distant ringed planet parallax
      const planetX = g.width - (((elapsed * 16 + 110) % (g.width + 220)) - 110);
      c.save();
      c.translate(planetX, 118);
      c.fillStyle = 'rgba(244, 114, 182, 0.24)';
      c.beginPath();
      c.arc(0, 0, 34, 0, Math.PI * 2);
      c.fill();
      c.strokeStyle = 'rgba(253, 224, 71, 0.32)';
      c.lineWidth = 3;
      c.beginPath();
      c.ellipse(0, 0, 56, 12, -0.25, 0, Math.PI * 2);
      c.stroke();
      c.restore();

      c.fillStyle = 'rgba(253, 186, 116, 0.1)';
      for (let i = 0; i < 4; i++) {
        const cx = g.width - ((elapsed * 65 + i * 140) % (g.width + 140)) + 70;
        const cy = 90 + i * 130;
        c.beginPath();
        c.ellipse(cx, cy, 52, 16, 0, 0, Math.PI * 2);
        c.fill();
      }

      const colors = [
        '#fb7185',
        '#fdba74',
        '#fde047',
        '#86efac',
        '#93c5fd',
        '#f0abfc',
      ];
      for (let ci = 0; ci < colors.length; ci++) {
        c.strokeStyle = colors[ci];
        c.lineWidth = turboTimer > 0 ? 5.6 : 4.4;
        c.beginPath();
        for (let i = 0; i < trail.length; i++) {
          const pt = trail[i];
          const wave = Math.sin(elapsed * 14 + i * 0.65) * 2;
          const oy = (ci - 2.5) * 4.4 + wave;
          if (i === 0) c.moveTo(pt.x, pt.y + oy);
          else c.lineTo(pt.x, pt.y + oy);
        }
        c.stroke();
      }

      // Pickups: Milk glasses, Cookies, Healing Candies
      for (const pk of pickups) {
        if (pk.kind === 'milk') drawMilkGlass(c, pk.x, pk.y, elapsed);
        else if (pk.kind === 'cookie') drawCookieBoost(c, pk.x, pk.y, elapsed);
        else drawCandyHeal(c, pk.x, pk.y, elapsed);
      }

      // Dynamic Slithering Space Worms
      for (const w of worms) {
        drawSpaceWorm(c, w.x, w.curY, w.segments, w.phase);
      }

      // Space Beetles
      for (const b of beetles) {
        drawChitinScarab(c, b.x, b.y, b.phase, 1.05, false);
      }

      // Evil Doppleganger versions of the player with full wicked Nyan Cat bodies!
      for (const cl of clones) {
        drawEvilNyanClone(c, cl.x, cl.y, cl.vy, elapsed, g.profile);
      }

      for (const l of lasers) {
        c.strokeStyle = 'rgba(251, 113, 133, 0.35)';
        c.lineWidth = 13;
        c.beginPath();
        c.moveTo(l.x, l.y1);
        c.lineTo(l.x, l.y2);
        c.stroke();
        c.strokeStyle = '#fb7185';
        c.lineWidth = 6;
        c.beginPath();
        c.moveTo(l.x, l.y1);
        c.lineTo(l.x, l.y2);
        c.stroke();
        c.fillStyle = '#fde047';
        c.beginPath();
        c.arc(l.x, l.y1, 7, 0, Math.PI * 2);
        c.arc(l.x, l.y2, 7, 0, Math.PI * 2);
        c.fill();
      }

      for (const r of rockets) {
        if (r.warnTimer > 0) {
          c.fillStyle =
            Math.floor(r.warnTimer * 12) % 2 === 0 ? '#fb7185' : '#fbbf24';
          c.beginPath();
          c.arc(g.width - 24, r.y, 14, 0, Math.PI * 2);
          c.fill();
          c.fillStyle = '#fffbeb';
          c.font = 'bold 15px Manrope, sans-serif';
          c.textAlign = 'center';
          c.textBaseline = 'middle';
          c.fillText('!', g.width - 24, r.y);
        } else {
          c.fillStyle = '#fb923c';
          c.beginPath();
          c.ellipse(r.x + 18, r.y, 9, 5, 0, 0, Math.PI * 2);
          c.fill();
          c.fillStyle = '#fef3c7';
          c.beginPath();
          c.ellipse(r.x, r.y, 18, 8, 0, 0, Math.PI * 2);
          c.fill();
          c.fillStyle = '#fb7185';
          c.beginPath();
          c.arc(r.x - 14, r.y, 6, 0, Math.PI * 2);
          c.fill();
        }
      }

      if (turboTimer > 0) {
        c.strokeStyle = 'rgba(253, 224, 71, 0.72)';
        c.lineWidth = 3;
        c.beginPath();
        c.arc(px, py, 29 + Math.sin(elapsed * 22) * 3, 0, Math.PI * 2);
        c.stroke();
      }

      if (invuln <= 0 || Math.floor(invuln * 14) % 2 === 0) {
        drawNyanCatPlayer(c, px, py, vy, elapsed, g.profile);
      }
    },
  };
}

// 5. STADIUM FOOTBALL / SOCCER ARENA DUEL (5 goals, striped pitch, stadium bleachers, soccer ball, penalty boxes & corner flags)
export function createAirHockeyGame(ctx: MiniGameContext): MiniGameInstance {
  const winGoals = 5;
  const loseGoals = 3;
  let playerGoals = 0;
  let enemyGoals = 0;
  let elapsed = 0;
  let done = false;
  let goalFlashTimer = 0;
  let goalFlashColor = '#6ee7b7';

  const pad = 42;
  const wallTop = 18;
  const wallBottom = ctx.height - 18;
  const wallLeft = pad;
  const wallRight = ctx.width - pad;
  const midY = ctx.height / 2;
  const cornerR = 20;
  const enemyGoalWidth = ctx.width > 600 ? Math.round(ctx.width * 0.34) : 176;
  const playerGoalWidth = ctx.width > 600 ? Math.round(ctx.width * 0.22) : 112;

  const spectatorRoster = [
    'depro',
    'sahiko',
    'omlet',
    'benzi',
    'dionis',
    'muzhlan',
    'polyana',
    'meff',
    'zeus',
  ] as const;

  const malletR = 24;
  let px = ctx.width / 2;
  let py = ctx.height * 0.78;
  let pmx = 0;
  let pmy = 0;

  let ex = ctx.width / 2;
  let ey = ctx.height * 0.16;
  let emx = 0;
  let emy = 0;

  let ballRot = 0;
  const puck = {
    x: ctx.width / 2,
    y: ctx.height / 2,
    vx: 65,
    vy: 155,
    r: 15.5,
  };
  const puckTrail: { x: number; y: number }[] = [];

  function resetPuck(towardPlayer: boolean) {
    puck.x = ctx.width / 2;
    puck.y = ctx.height / 2;
    puck.vx = (Math.random() - 0.5) * 95;
    puck.vy = towardPlayer ? 155 : -155;
    puckTrail.length = 0;
  }

  function resolveRoundedCorners() {
    const corners = [
      { cx: wallLeft + cornerR, cy: wallTop + cornerR, sx: -1, sy: -1 },
      { cx: wallRight - cornerR, cy: wallTop + cornerR, sx: 1, sy: -1 },
      { cx: wallLeft + cornerR, cy: wallBottom - cornerR, sx: -1, sy: 1 },
      { cx: wallRight - cornerR, cy: wallBottom - cornerR, sx: 1, sy: 1 },
    ];
    for (const cr of corners) {
      const inCornerQuad =
        (cr.sx < 0 ? puck.x < cr.cx : puck.x > cr.cx) &&
        (cr.sy < 0 ? puck.y < cr.cy : puck.y > cr.cy);
      if (inCornerQuad) {
        const dx = puck.x - cr.cx;
        const dy = puck.y - cr.cy;
        const dist = Math.hypot(dx, dy);
        const maxDist = cornerR - puck.r;
        if (dist > maxDist && dist > 0.001) {
          const nx = dx / dist;
          const ny = dy / dist;
          puck.x = cr.cx + nx * maxDist;
          puck.y = cr.cy + ny * maxDist;
          const vn = puck.vx * nx + puck.vy * ny;
          if (vn > 0) {
            puck.vx -= 1.92 * vn * nx;
            puck.vy -= 1.92 * vn * ny;
            sfx.knock();
          }
        }
      }
    }
  }

  function collideMallet(
    mx: number,
    my: number,
    mvx: number,
    mvy: number,
    g: MiniGameContext
  ) {
    const dx = puck.x - mx;
    const dy = puck.y - my;
    const dist = Math.hypot(dx, dy);
    const minDist = malletR + puck.r;
    if (dist < minDist) {
      const nx = dist > 0.001 ? dx / dist : 0;
      const ny = dist > 0.001 ? dy / dist : 1;

      const targetX = mx + nx * (minDist + 1.5);
      const targetY = my + ny * (minDist + 1.5);
      puck.x = Math.max(wallLeft + puck.r, Math.min(wallRight - puck.r, targetX));
      puck.y = Math.max(wallTop + puck.r, Math.min(wallBottom - puck.r, targetY));

      const rvx = puck.vx - mvx;
      const rvy = puck.vy - mvy;
      const relNormal = rvx * nx + rvy * ny;

      if (relNormal < 0) {
        const restitution = 0.92;
        const j = -(1 + restitution) * relNormal;
        puck.vx += j * nx;
        puck.vy += j * ny;
        const tx = -ny;
        const ty = nx;
        const relTang = rvx * tx + rvy * ty;
        puck.vx -= relTang * 0.08 * tx;
        puck.vy -= relTang * 0.08 * ty;
      } else {
        puck.vx += nx * 165 + mvx * 0.35;
        puck.vy += ny * 165 + mvy * 0.35;
      }

      const spd = Math.hypot(puck.vx, puck.vy);
      if (spd > 620) {
        puck.vx = (puck.vx / spd) * 620;
        puck.vy = (puck.vy / spd) * 620;
      } else if (spd < 235) {
        puck.vx = nx * 250;
        puck.vy = ny * 250;
      }

      sfx.knock();
      g.particles.burst(puck.x, puck.y, '#ffffff', 7, 130, 3);
    }
  }

  return {
    update(dt, input, g) {
      if (done) return;
      elapsed += dt;
      goalFlashTimer = Math.max(0, goalFlashTimer - dt);

      const move = getMoveAxis(input);
      const prevPx = px;
      const prevPy = py;

      if (Math.hypot(move.x, move.y) > 0.05) {
        px += move.x * 470 * dt;
        py += move.y * 470 * dt;
      } else if (input.pointerDown) {
        const dx = input.pointerX - px;
        const dy = input.pointerY - py;
        const maxStep = 780 * dt;
        const d = Math.hypot(dx, dy);
        if (d > maxStep) {
          px += (dx / d) * maxStep;
          py += (dy / d) * maxStep;
        } else {
          px = input.pointerX;
          py = input.pointerY;
        }
      }
      px = Math.max(wallLeft + malletR, Math.min(wallRight - malletR, px));
      py = Math.max(midY + malletR, Math.min(wallBottom - malletR - 4, py));

      const rawPmx = (px - prevPx) / Math.max(0.008, dt);
      const rawPmy = (py - prevPy) / Math.max(0.008, dt);
      pmx += (Math.max(-680, Math.min(680, rawPmx)) - pmx) * Math.min(1, dt * 18);
      pmy += (Math.max(-680, Math.min(680, rawPmy)) - pmy) * Math.min(1, dt * 18);

      // Goalkeeper AI
      const prevEx = ex;
      const prevEy = ey;
      const wanderAmp = g.width > 600 ? 140 : 68;
      const wanderX = g.width / 2 + Math.sin(elapsed * 0.95) * wanderAmp;
      const puckInCorner =
        puck.y < wallTop + 62 &&
        (puck.x < wallLeft + 62 || puck.x > wallRight - 62);

      let targetEx = wanderX;
      let targetEy = g.height * 0.14;
      if (puck.y < midY - 68 && puck.vy < -35 && !puckInCorner) {
        const clumsyOffset = Math.sin(elapsed * 1.45) * 40;
        targetEx = Math.max(
          wallLeft + malletR + 30,
          Math.min(wallRight - malletR - 30, puck.x + clumsyOffset)
        );
        targetEy = Math.max(wallTop + malletR + 14, Math.min(g.height * 0.24, puck.y - 26));
      }

      const aiSpeedX = g.width > 600 ? 115 : 72;
      const aiSpeedY = 50;
      ex += Math.sign(targetEx - ex) * Math.min(Math.abs(targetEx - ex), aiSpeedX * dt);
      ey += Math.sign(targetEy - ey) * Math.min(Math.abs(targetEy - ey), aiSpeedY * dt);
      ex = Math.max(wallLeft + malletR, Math.min(wallRight - malletR, ex));
      ey = Math.max(wallTop + malletR + 4, Math.min(midY - malletR, ey));

      emx = ((ex - prevEx) / Math.max(0.008, dt)) * 0.35;
      emy = ((ey - prevEy) / Math.max(0.008, dt)) * 0.35;

      const subSteps = 4;
      const subDt = dt / subSteps;
      for (let s = 0; s < subSteps; s++) {
        puck.x += puck.vx * subDt;
        puck.y += puck.vy * subDt;

        if (puck.x - puck.r < wallLeft) {
          puck.x = wallLeft + puck.r;
          puck.vx = Math.abs(puck.vx) * 0.96;
          sfx.knock();
        } else if (puck.x + puck.r > wallRight) {
          puck.x = wallRight - puck.r;
          puck.vx = -Math.abs(puck.vx) * 0.96;
          sfx.knock();
        }

        const inEnemyGoalX = Math.abs(puck.x - g.width / 2) < enemyGoalWidth / 2 - 4;
        const inPlayerGoalX = Math.abs(puck.x - g.width / 2) < playerGoalWidth / 2 - 4;

        if (puck.y - puck.r < wallTop) {
          if (inEnemyGoalX) {
            playerGoals++;
            goalFlashTimer = 0.45;
            goalFlashColor = '#6ee7b7';
            sfx.runeSuccess();
            g.shake.add(0.4);
            g.particles.burst(puck.x, wallTop + 10, '#6ee7b7', 22);
            if (playerGoals >= winGoals) {
              done = true;
              g.callbacks.onWin(playerGoals * 320 - enemyGoals * 40);
              return;
            }
            resetPuck(true);
            break;
          } else {
            puck.y = wallTop + puck.r;
            puck.vy = Math.abs(puck.vy) * 0.96;
            sfx.knock();
          }
        }

        if (puck.y + puck.r > wallBottom) {
          if (inPlayerGoalX) {
            enemyGoals++;
            goalFlashTimer = 0.45;
            goalFlashColor = '#fb7185';
            sfx.hit();
            g.shake.add(0.4);
            g.particles.burst(puck.x, wallBottom - 10, '#fb7185', 18);
            if (enemyGoals >= loseGoals) {
              done = true;
              g.callbacks.onLose(
                playerGoals * 150,
                `Соперник забил ${loseGoals} мячей`
              );
              return;
            }
            resetPuck(false);
            break;
          } else {
            puck.y = wallBottom - puck.r;
            puck.vy = -Math.abs(puck.vy) * 0.96;
            sfx.knock();
          }
        }

        resolveRoundedCorners();
        collideMallet(px, py, pmx, pmy, g);
        collideMallet(ex, ey, emx, emy, g);
      }

      const puckSpd = Math.hypot(puck.vx, puck.vy);
      ballRot += puckSpd * dt * 0.028 * (puck.vx >= 0 ? 1 : -1);
      if (puckSpd < 145) {
        const boost = 195 / Math.max(1, puckSpd);
        puck.vx *= boost;
        puck.vy = puck.vy === 0 ? (puck.y < midY ? 1 : -1) * 160 : puck.vy * boost;
      } else if (Math.abs(puck.vy) < 46) {
        puck.vy += (puck.y < midY ? 1 : -1) * 85;
      }

      puck.vx *= 1 - dt * 0.08;
      puck.vy *= 1 - dt * 0.08;

      puckTrail.unshift({ x: puck.x, y: puck.y });
      if (puckTrail.length > 7) puckTrail.pop();

      g.callbacks.onHudUpdate({
        score: playerGoals,
        target: winGoals,
        progressLabel: `Голы ${playerGoals} : ${enemyGoals}`,
        hp: Math.max(0, loseGoals - enemyGoals),
        maxHp: loseGoals,
      });
    },
    render(c, g) {
      // Stadium outer concourse & spectator bleachers
      c.fillStyle = '#18141c';
      c.fillRect(0, 0, g.width, g.height);
      c.fillStyle = '#2c2233';
      c.fillRect(4, wallTop + 2, 34, wallBottom - wallTop - 4);
      c.fillRect(g.width - 38, wallTop + 2, 34, wallBottom - wallTop - 4);

      // Cheering fans along both stadium stands
      const cheerBoost = goalFlashTimer > 0 ? 6 : 2;
      const cheerFreq = goalFlashTimer > 0 ? 18 : 5.5;
      for (let row = 0; row < 10; row++) {
        const sy = wallTop + 30 + row * ((wallBottom - wallTop - 60) / 9);
        const charL = spectatorRoster[row % spectatorRoster.length];
        const charR = spectatorRoster[(row + 4) % spectatorRoster.length];
        const bounceL = Math.abs(Math.sin(elapsed * cheerFreq + row * 0.9)) * cheerBoost;
        const bounceR = Math.abs(Math.sin(elapsed * cheerFreq + row * 1.3 + 1)) * cheerBoost;

        c.fillStyle = row % 2 === 0 ? '#9f1239' : '#1d4ed8';
        c.beginPath();
        c.roundRect(10, sy - 3 - bounceL, 18, 12, 4);
        c.fill();
        c.fillStyle = '#fde047';
        c.fillRect(28, sy - 10 - bounceL * 1.4, 3, 10);
        drawCharacterAvatarOnCanvas(c, 19, sy - 9 - bounceL, 9.5, charL, {
          hideLabel: true,
        });

        c.fillStyle = row % 2 === 0 ? '#0f766e' : '#b45309';
        c.beginPath();
        c.roundRect(g.width - 28, sy - 3 - bounceR, 18, 12, 4);
        c.fill();
        c.fillStyle = '#f472b6';
        c.fillRect(g.width - 31, sy - 10 - bounceR * 1.4, 3, 10);
        drawCharacterAvatarOnCanvas(c, g.width - 19, sy - 9 - bounceR, 9.5, charR, {
          hideLabel: true,
        });
      }

      // Lush Striped Green Football Pitch
      const pitchW = wallRight - wallLeft;
      const pitchH = wallBottom - wallTop;
      c.save();
      c.beginPath();
      c.roundRect(wallLeft, wallTop, pitchW, pitchH, cornerR);
      c.clip();

      const stripeCount = 10;
      const stripeH = pitchH / stripeCount;
      for (let s = 0; s < stripeCount; s++) {
        c.fillStyle = s % 2 === 0 ? '#15803d' : '#166534';
        c.fillRect(wallLeft, wallTop + s * stripeH, pitchW, stripeH + 1);
      }

      // Stadium floodlight radial corner glow
      for (const [fx, fy] of [
        [wallLeft + 16, wallTop + 16],
        [wallRight - 16, wallTop + 16],
        [wallLeft + 16, wallBottom - 16],
        [wallRight - 16, wallBottom - 16],
      ]) {
        const fg = c.createRadialGradient(fx, fy, 4, fx, fy, 110);
        fg.addColorStop(0, 'rgba(255, 255, 255, 0.14)');
        fg.addColorStop(1, 'transparent');
        c.fillStyle = fg;
        c.fillRect(wallLeft, wallTop, pitchW, pitchH);
      }

      // Chalk pitch lines (Halfway line, center circle, penalty boxes, corner arcs)
      c.strokeStyle = 'rgba(255, 255, 255, 0.72)';
      c.lineWidth = 2.4;
      c.beginPath();
      c.moveTo(wallLeft, midY);
      c.lineTo(wallRight, midY);
      c.stroke();

      c.beginPath();
      c.arc(g.width / 2, midY, 52, 0, Math.PI * 2);
      c.stroke();
      c.fillStyle = '#ffffff';
      c.beginPath();
      c.arc(g.width / 2, midY, 4, 0, Math.PI * 2);
      c.fill();

      // Top & bottom penalty boxes
      c.strokeRect(g.width / 2 - enemyGoalWidth * 0.72, wallTop, enemyGoalWidth * 1.44, 72);
      c.strokeRect(
        g.width / 2 - playerGoalWidth * 0.88,
        wallBottom - 72,
        playerGoalWidth * 1.76,
        72
      );
      c.restore();

      // Pitch chalk border + goal flash highlight
      c.strokeStyle = goalFlashTimer > 0 ? goalFlashColor : 'rgba(255, 255, 255, 0.82)';
      c.lineWidth = goalFlashTimer > 0 ? 5 : 3;
      c.beginPath();
      c.roundRect(wallLeft, wallTop, pitchW, pitchH, cornerR);
      c.stroke();

      // Goal Net Frames (Top & Bottom)
      c.fillStyle = 'rgba(255, 255, 255, 0.2)';
      c.strokeStyle = '#fb7185';
      c.lineWidth = 3;
      c.fillRect(g.width / 2 - enemyGoalWidth / 2, wallTop - 10, enemyGoalWidth, 12);
      c.strokeRect(g.width / 2 - enemyGoalWidth / 2, wallTop - 10, enemyGoalWidth, 12);

      c.strokeStyle = '#6ee7b7';
      c.fillRect(g.width / 2 - playerGoalWidth / 2, wallBottom - 2, playerGoalWidth, 12);
      c.strokeRect(g.width / 2 - playerGoalWidth / 2, wallBottom - 2, playerGoalWidth, 12);

      // Corner Flags
      for (const [fx, fy] of [
        [wallLeft + 8, wallTop + 8],
        [wallRight - 8, wallTop + 8],
        [wallLeft + 8, wallBottom - 8],
        [wallRight - 8, wallBottom - 8],
      ]) {
        c.fillStyle = '#fde047';
        c.beginPath();
        c.arc(fx, fy, 4, 0, Math.PI * 2);
        c.fill();
      }

      for (let i = puckTrail.length - 1; i >= 1; i--) {
        const pt = puckTrail[i];
        c.fillStyle = `rgba(255, 255, 255, ${((1 - i / puckTrail.length) * 0.22).toFixed(2)})`;
        c.beginPath();
        c.arc(pt.x, pt.y, puck.r * (1 - i * 0.08), 0, Math.PI * 2);
        c.fill();
      }

      // Rotating Football / Soccer Ball
      drawSoccerBall(c, puck.x, puck.y, puck.r, ballRot);

      drawCharacterAvatarOnCanvas(c, ex, ey, malletR, g.level.enemyId, {
        ringColor: '#fb7185',
      });
      drawPlayerAvatarOnCanvas(c, px, py, malletR, g.profile);
    },
  };
}
