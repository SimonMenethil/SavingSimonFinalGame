import { CHARACTERS } from '../../data/characters';
import { sfx } from '../../utils/audio';
import {
  drawCharacterAvatarOnCanvas,
  drawPlayerAvatarOnCanvas,
} from '../../utils/avatarRenderer';
import {
  ColiseumProp,
  drawArcaneEnemyShip,
  drawArmoredPig,
  drawBossIntroBanner,
  drawBossSpeechBubble,
  drawBrawlPhotoCard,
  drawBrazier,
  drawCobblestoneFloor,
  drawColiseumProps,
  drawCrystalGem,
  drawCuteCheeseWedge,
  drawDetailedBossShield,
  drawDetailedStarfighter,
  drawDreadnoughtMiniBoss,
  drawGiantBurger,
  drawGiantDrumstick,
  drawGiantMagicPigBoss,
  drawGiantPizzaSlice,
  drawGothicCathedralHall,
  drawHeartShape,
  drawHumanoidAvatar,
  drawKnightEnemy,
  drawNakedFatLordMouse,
  drawNpcHumanoidAvatar,
  drawPigCharacter,
  drawPoopShape,
  drawStarShape,
  drawWolfEnemy,
} from './art';
import { drawLockVaultBackdrop } from './lockBackdrop';
import {
  canBossShieldBlock,
  circleRectIntersect,
  createBossShieldState,
  createCamera,
  getBossShieldCooldownRatio,
  getMoveAxis,
  getPopLockRingRadius,
  isActionHeld,
  isActionPressed,
  isShieldPressed,
  LEVEL_TARGETS,
  normalizeAngle,
  pointToSegmentDist,
  POP_LOCK_CONFIG,
  rayRectIntersect,
  resolveCircleRect,
  shortestAngleDiff,
  toWorldCoords,
  triggerBossShield,
  updateBossShield,
  updateCamera,
} from './helpers';
import { MiniGameContext, MiniGameInstance } from './types';
import {
  createWeaponCombat,
  fireEquippedWeapon,
  getWeaponFireCooldown,
  isAutomaticWeapon,
  renderWeaponCombat,
  syncCombatAssistants,
  updateWeaponCombat,
  WeaponTarget,
} from './weapons';

// 16. CRYSTAL COLISEUM (940x920 Camera Arena, Tables/Benches/Pillars/Statues, Armored Pigs & Chieftains, Shop Weapons, 5 hearts)
export function createCrystalColiseumGame(ctx: MiniGameContext): MiniGameInstance {
  const worldW = 940;
  const worldH = 920;
  const totalWaves = LEVEL_TARGETS.coliseumWaves;
  const maxLives = LEVEL_TARGETS.coliseumHearts;
  let wave = 1;
  let waveBannerTimer = 1.3;
  let px = worldW * 0.5;
  let py = worldH * 0.78;
  const cam = createCamera(
    worldW,
    worldH,
    ctx.width,
    ctx.height,
    px - ctx.width * 0.5,
    py - ctx.height * 0.55
  );
  let walkPhase = 0;
  let isMoving = false;
  let aimX = 0;
  let aimY = -1;
  let shootCd = 0;
  let dashCd = 0;
  let dashTimer = 0;
  let lives: number = maxLives;
  let invuln = 0;
  let elapsed = 0;
  let kills = 0;
  let nextEnemyId = 1;
  let done = false;

  const pad = 28;
  const topY = 58;
  const weaponCombat = createWeaponCombat();
  const bossShield = createBossShieldState();

  const props: ColiseumProp[] = [
    { kind: 'pillar', x: 180, y: 195, w: 54, h: 48 },
    { kind: 'pillar', x: worldW - 234, y: 195, w: 54, h: 48 },
    { kind: 'table', x: worldW * 0.5 - 55, y: 315, w: 110, h: 36 },
    { kind: 'statue', x: 245, y: 455, w: 42, h: 42 },
    { kind: 'statue', x: worldW - 287, y: 455, w: 42, h: 42 },
    { kind: 'bench', x: 135, y: 615, w: 96, h: 24 },
    { kind: 'bench', x: worldW - 231, y: 615, w: 96, h: 24 },
    { kind: 'pillar', x: worldW * 0.5 - 26, y: 545, w: 52, h: 46 },
  ];

  type EnemyKind = 'knight' | 'golem' | 'archer' | 'heavy' | 'armored_pig' | 'chieftain';
  interface ColiseumEnemy {
    id: number;
    x: number;
    y: number;
    vx: number;
    vy: number;
    kind: EnemyKind;
    hp: number;
    maxHp: number;
    hitFlash: number;
    aiTimer: number;
    windup: number;
    dashTx: number;
    dashTy: number;
    dashing: boolean;
    angle: number;
  }
  interface EnemyBolt {
    x: number;
    y: number;
    vx: number;
    vy: number;
    color: string;
  }
  interface ColiseumStar {
    x: number;
    y: number;
    life: number;
  }
  interface ColiseumHealHeart {
    x: number;
    y: number;
    life: number;
  }

  const enemies: ColiseumEnemy[] = [];
  const enemyBolts: EnemyBolt[] = [];
  const stars: ColiseumStar[] = [];
  const healHearts: ColiseumHealHeart[] = [];

  function spawnHealHeart(hx: number, hy: number) {
    if (lives >= maxLives || healHearts.length >= 2) return;
    healHearts.push({
      x: Math.max(85, Math.min(worldW - 85, hx)),
      y: Math.max(120, Math.min(worldH - 85, hy)),
      life: 14,
    });
  }

  function spawnWave(w: number) {
    waveBannerTimer = 1.3;
    enemies.length = 0;
    if (w === 3 || w === 5 || w === 7) {
      spawnHealHeart(worldW * 0.5, worldH * 0.68);
    }
    const specs: EnemyKind[] =
      w === 1
        ? ['knight', 'armored_pig', 'archer', 'knight', 'armored_pig']
        : w === 2
        ? ['armored_pig', 'golem', 'archer', 'knight', 'chieftain', 'archer']
        : w === 3
        ? ['heavy', 'chieftain', 'golem', 'armored_pig', 'archer', 'knight']
        : w === 4
        ? ['heavy', 'golem', 'chieftain', 'armored_pig', 'archer', 'knight', 'archer']
        : w === 5
        ? ['chieftain', 'chieftain', 'heavy', 'golem', 'armored_pig', 'archer', 'knight']
        : w === 6
        ? ['heavy', 'heavy', 'chieftain', 'golem', 'armored_pig', 'archer', 'archer', 'knight']
        : w === 7
        ? ['chieftain', 'chieftain', 'heavy', 'golem', 'golem', 'armored_pig', 'archer', 'knight']
        : ['chieftain', 'chieftain', 'heavy', 'heavy', 'golem', 'golem', 'armored_pig', 'archer', 'knight'];

    specs.forEach((kind, idx) => {
      const ang = (idx / specs.length) * Math.PI * 2;
      const sx = Math.max(85, Math.min(worldW - 85, worldW * 0.5 + Math.cos(ang) * 255));
      const sy = Math.max(115, Math.min(worldH * 0.44, 240 + Math.sin(ang) * 115));
      const hp =
        kind === 'heavy'
          ? 11
          : kind === 'chieftain'
          ? 10
          : kind === 'golem'
          ? 7
          : kind === 'armored_pig'
          ? 5
          : kind === 'knight'
          ? 5
          : 3;
      enemies.push({
        id: nextEnemyId++,
        x: sx,
        y: sy,
        vx: 0,
        vy: 0,
        kind,
        hp,
        maxHp: hp,
        hitFlash: 0,
        aiTimer: 1.0 + idx * 0.3,
        windup: 0,
        dashTx: px,
        dashTy: py,
        dashing: false,
        angle: Math.PI / 2,
      });
    });
  }
  spawnWave(1);

  return {
    update(dt, input, g) {
      if (done) return;
      elapsed += dt;
      invuln = Math.max(0, invuln - dt);
      shootCd = Math.max(0, shootCd - dt);
      dashCd = Math.max(0, dashCd - dt);
      dashTimer = Math.max(0, dashTimer - dt);
      waveBannerTimer = Math.max(0, waveBannerTimer - dt);

      const ptr = toWorldCoords(cam, input.pointerX, input.pointerY);
      isMoving = false;
      const move = getMoveAxis(input);
      if (Math.hypot(move.x, move.y) > 0.08) {
        const len = Math.hypot(move.x, move.y);
        aimX = move.x / len;
        aimY = move.y / len;
        const spd = dashTimer > 0 ? 500 : 310;
        px += move.x * spd * dt;
        py += move.y * spd * dt;
        isMoving = true;
      } else if (input.pointerDown) {
        const dx = ptr.x - px;
        const dy = ptr.y - py;
        const d = Math.hypot(dx, dy);
        if (d > 8) {
          const step = Math.min(d, (dashTimer > 0 ? 500 : 315) * dt);
          px += (dx / d) * step;
          py += (dy / d) * step;
          aimX = dx / d;
          aimY = dy / d;
          isMoving = true;
        }
      }
      if (isMoving) walkPhase += dt;

      px = Math.max(pad + 18, Math.min(worldW - pad - 18, px));
      py = Math.max(topY + 20, Math.min(worldH - pad - 20, py));
      for (const pl of props) {
        const res = resolveCircleRect(px, py, 16, pl.x, pl.y, pl.w, pl.h);
        if (res.collided) {
          px = res.x;
          py = res.y;
        }
      }
      updateCamera(cam, px, py, dt);

      const camParticles: MiniGameContext['particles'] = {
        emit(wx, wy, count, color, speed, life, size) {
          g.particles.emit(wx - cam.x, wy - cam.y, count, color, speed, life, size);
        },
        burst(wx, wy, color, count, speed, size) {
          g.particles.burst(wx - cam.x, wy - cam.y, color, count, speed, size);
        },
        spawn(wx, wy, vx, vy, color, size, life, gravity) {
          g.particles.spawn(wx - cam.x, wy - cam.y, vx, vy, color, size, life, gravity);
        },
      } as MiniGameContext['particles'];

      const targets: WeaponTarget[] = enemies.map((en) => ({
        id: en.id,
        x: en.x,
        y: en.y,
        r: en.kind === 'heavy' || en.kind === 'chieftain' ? 24 : 18,
        onHit(dmg, hx, hy) {
          en.hp -= dmg;
          en.hitFlash = 0.14;
          camParticles.burst(hx, hy, '#fbbf24', 7);
        },
      }));

      syncCombatAssistants(
        weaponCombat,
        { ...g, particles: camParticles },
        px,
        py,
        dt,
        targets,
        () => {
          lives = Math.min(maxLives, lives + 1);
        }
      );

      const activeId = g.weapon?.activeId ?? 'poop_basic';
      const isAuto = isAutomaticWeapon(activeId);
      if ((isActionPressed(input) || isActionHeld(input)) && shootCd <= 0) {
        let tx = px + aimX * 160;
        let ty = py + aimY * 160;
        if (enemies.length > 0) {
          const nearest = enemies.reduce((best, en) =>
            Math.hypot(en.x - px, en.y - py) < Math.hypot(best.x - px, best.y - py) ? en : best
          );
          if (Math.hypot(nearest.x - px, nearest.y - py) < 420) {
            tx = nearest.x;
            ty = nearest.y;
          }
        }
        const used = fireEquippedWeapon(
          weaponCombat,
          g,
          px,
          py,
          tx - px,
          ty - py,
          targets,
          { beamLength: 760 }
        );
        shootCd = getWeaponFireCooldown(used);
        if (dashCd <= 0 && !isAuto) {
          dashTimer = 0.14;
          dashCd = 0.75;
        }
      }

      // Enemies AI
      for (const en of enemies) {
        en.hitFlash = Math.max(0, en.hitFlash - dt);
        const angToPlayer = Math.atan2(py - en.y, px - en.x);
        en.angle = angToPlayer;
        en.aiTimer -= dt;

        if (en.kind === 'golem') {
          en.x += Math.cos(elapsed + en.hp) * 24 * dt;
          en.y += Math.sin(elapsed * 0.8 + en.hp) * 20 * dt;
          if (en.aiTimer <= 0) {
            en.aiTimer = 2.45;
            for (let k = 0; k < 4; k++) {
              const a = elapsed * 1.4 + (k * Math.PI) / 2;
              enemyBolts.push({
                x: en.x,
                y: en.y,
                vx: Math.cos(a) * 170,
                vy: Math.sin(a) * 170,
                color: '#c084fc',
              });
            }
            sfx.laser();
          }
        } else if (en.kind === 'archer') {
          const dist = Math.hypot(px - en.x, py - en.y);
          const dir = dist < 145 ? -1 : dist > 250 ? 1 : 0;
          en.x += Math.cos(angToPlayer) * dir * 78 * dt;
          en.y += Math.sin(angToPlayer) * dir * 78 * dt;
          if (en.aiTimer <= 0) {
            en.aiTimer = 2.15;
            enemyBolts.push({
              x: en.x,
              y: en.y,
              vx: Math.cos(angToPlayer) * 200,
              vy: Math.sin(angToPlayer) * 200,
              color: '#f472b6',
            });
            sfx.throwKnife();
          }
        } else if (en.kind === 'knight' || en.kind === 'armored_pig') {
          if (en.windup > 0) {
            en.windup -= dt;
            if (en.windup <= 0) {
              en.dashing = true;
              en.aiTimer = 0.36;
              const dAng = Math.atan2(en.dashTy - en.y, en.dashTx - en.x);
              en.vx = Math.cos(dAng) * 285;
              en.vy = Math.sin(dAng) * 285;
              sfx.slice();
            }
          } else if (en.dashing) {
            en.x += en.vx * dt;
            en.y += en.vy * dt;
            if (en.aiTimer <= 0) {
              en.dashing = false;
              en.aiTimer = 1.65;
            }
          } else {
            en.x += Math.cos(angToPlayer) * (en.kind === 'armored_pig' ? 85 : 78) * dt;
            en.y += Math.sin(angToPlayer) * (en.kind === 'armored_pig' ? 85 : 78) * dt;
            if (en.aiTimer <= 0 && Math.hypot(px - en.x, py - en.y) < 230) {
              en.windup = 0.6;
              en.dashTx = px;
              en.dashTy = py;
            }
          }
        } else {
          // Heavy Champion & Armored Pig Chieftain: steady march + shock ring
          en.x += Math.cos(angToPlayer) * 56 * dt;
          en.y += Math.sin(angToPlayer) * 56 * dt;
          if (en.aiTimer <= 0) {
            en.aiTimer = 2.6;
            const ringCount = en.kind === 'chieftain' ? 6 : 5;
            for (let k = 0; k < ringCount; k++) {
              const a = (k * Math.PI * 2) / ringCount;
              enemyBolts.push({
                x: en.x,
                y: en.y,
                vx: Math.cos(a) * 160,
                vy: Math.sin(a) * 160,
                color: en.kind === 'chieftain' ? '#fde047' : '#fb923c',
              });
            }
            sfx.knock();
            g.shake.add(0.28);
          }
        }

        en.x = Math.max(pad + 18, Math.min(worldW - pad - 18, en.x));
        en.y = Math.max(topY + 18, Math.min(worldH - pad - 18, en.y));
        for (const pl of props) {
          const res = resolveCircleRect(en.x, en.y, 18, pl.x, pl.y, pl.w, pl.h);
          if (res.collided) {
            en.x = res.x;
            en.y = res.y;
          }
        }

        if (invuln <= 0 && dashTimer <= 0 && Math.hypot(en.x - px, en.y - py) < 28) {
          if (!g.tryAbsorbArmorHit?.()) {
            lives--;
            sfx.hit();
          }
          invuln = 1.45;
          g.shake.add(0.45);
          camParticles.burst(px, py, '#fb7185', 14);
        }
      }

      // Unified weapon projectiles update + prop wall collisions
      updateWeaponCombat(weaponCombat, dt, worldW, worldH, targets, camParticles, g.shake);
      for (let i = weaponCombat.projectiles.length - 1; i >= 0; i--) {
        const p = weaponCombat.projectiles[i];
        const hitProp = props.some((pl) =>
          circleRectIntersect(p.x, p.y, Math.min(6, p.r), pl.x, pl.y, pl.w, pl.h)
        );
        if (hitProp || p.x < pad || p.x > worldW - pad || p.y < topY || p.y > worldH - pad) {
          camParticles.burst(p.x, p.y, '#d6c7b2', 4);
          weaponCombat.projectiles.splice(i, 1);
        }
      }

      // Collect defeated enemies
      for (let j = enemies.length - 1; j >= 0; j--) {
        const en = enemies[j];
        if (en.hp <= 0) {
          kills++;
          g.shake.add(0.24);
          camParticles.burst(en.x, en.y, '#f472b6', 16);
          if (Math.random() < 0.65 || en.kind === 'heavy' || en.kind === 'chieftain') {
            stars.push({ x: en.x, y: en.y, life: 8 });
          }
          enemies.splice(j, 1);
        }
      }

      // Enemy Bolts update
      for (let i = enemyBolts.length - 1; i >= 0; i--) {
        const eb = enemyBolts[i];
        eb.x += eb.vx * dt;
        eb.y += eb.vy * dt;
        const hitWall = props.some((pl) =>
          circleRectIntersect(eb.x, eb.y, 5, pl.x, pl.y, pl.w, pl.h)
        );
        if (hitWall || eb.x < pad || eb.x > worldW - pad || eb.y < topY || eb.y > worldH - pad) {
          enemyBolts.splice(i, 1);
          continue;
        }
        if (invuln <= 0 && dashTimer <= 0 && Math.hypot(eb.x - px, eb.y - py) < 18) {
          if (!g.tryAbsorbArmorHit?.()) {
            lives--;
            sfx.hit();
          }
          invuln = 1.45;
          g.shake.add(0.42);
          camParticles.burst(px, py, '#fb7185', 14);
          enemyBolts.splice(i, 1);
        }
      }

      // Collectible Stars
      for (let i = stars.length - 1; i >= 0; i--) {
        const st = stars[i];
        st.life -= dt;
        if (Math.hypot(st.x - px, st.y - py) < 28) {
          g.callbacks.onStarPickup?.(1);
          sfx.starCollect();
          camParticles.burst(st.x, st.y, '#fde047', 12);
          stars.splice(i, 1);
          continue;
        }
        if (st.life <= 0) stars.splice(i, 1);
      }

      for (let i = healHearts.length - 1; i >= 0; i--) {
        const hh = healHearts[i];
        hh.life -= dt;
        if (Math.hypot(hh.x - px, hh.y - py) < 32) {
          lives = Math.min(maxLives, lives + 1);
          sfx.heal();
          camParticles.burst(hh.x, hh.y, '#4ade80', 14);
          healHearts.splice(i, 1);
          continue;
        }
        if (hh.life <= 0) healHearts.splice(i, 1);
      }

      if (enemies.length === 0) {
        if (wave >= totalWaves) {
          done = true;
          g.callbacks.onWin(1950 + kills * 45 + lives * 170);
          return;
        }
        wave++;
        enemyBolts.length = 0;
        spawnWave(wave);
        sfx.runeSuccess();
      }

      if (lives <= 0) {
        done = true;
        g.callbacks.onLose(kills * 110, 'Стражи Хрустального Колизея одержали верх');
        return;
      }

      g.callbacks.onHudUpdate({
        score: wave,
        target: totalWaves,
        progressLabel: `Волна ${wave}/${totalWaves} · Врагов ${enemies.length}`,
        hp: lives,
        maxHp: maxLives,
      });
    },
    render(c, g) {
      c.save();
      c.translate(-cam.x, -cam.y);

      // Coliseum stone cobblestone floor & glowing perimeter arches
      drawCobblestoneFloor(c, worldW, worldH, 0, {
        base: '#211319',
        tileA: 'rgba(251, 191, 36, 0.05)',
        tileB: 'rgba(10, 4, 8, 0.24)',
        seam: 'rgba(251, 191, 36, 0.085)',
        seedOffset: 7,
      });

      // Crimson ceremonial carpet stripes & perimeter wall framing
      c.fillStyle = 'rgba(136, 19, 55, 0.24)';
      c.fillRect(worldW * 0.5 - 48, topY, 96, worldH - pad - topY);
      c.strokeStyle = 'rgba(251, 191, 36, 0.34)';
      c.lineWidth = 4;
      c.strokeRect(pad, topY, worldW - pad * 2, worldH - pad - topY);

      c.strokeStyle = 'rgba(244, 114, 182, 0.22)';
      c.lineWidth = 2.5;
      c.beginPath();
      c.arc(worldW * 0.5, worldH * 0.5, 136, 0, Math.PI * 2);
      c.stroke();
      c.beginPath();
      c.arc(worldW * 0.5, worldH * 0.5, 92, 0, Math.PI * 2);
      c.stroke();

      for (const [bx, by] of [
        [pad + 22, topY + 22],
        [worldW - pad - 22, topY + 22],
        [pad + 22, worldH - pad - 22],
        [worldW - pad - 22, worldH - pad - 22],
      ]) {
        drawBrazier(c, bx, by, elapsed, '#f472b6', 'rgba(244, 114, 182, 0.34)');
      }

      // Pillars, banquet tables, benches & crystal statues
      drawColiseumProps(c, props, elapsed);

      for (const st of stars) {
        drawStarShape(c, st.x, st.y + Math.sin(elapsed * 5) * 3, 10, '#fde047', '#f59e0b');
      }
      for (const hh of healHearts) {
        drawHeartShape(c, hh.x, hh.y + Math.sin(elapsed * 5) * 3, 12, '#4ade80');
      }

      for (const eb of enemyBolts) {
        c.fillStyle = eb.color;
        c.beginPath();
        c.arc(eb.x, eb.y, 6.5, 0, Math.PI * 2);
        c.fill();
        c.fillStyle = '#fffbeb';
        c.beginPath();
        c.arc(eb.x, eb.y, 2.5, 0, Math.PI * 2);
        c.fill();
      }

      renderWeaponCombat(c, weaponCombat, elapsed);

      for (const en of enemies) {
        if ((en.kind === 'knight' || en.kind === 'armored_pig') && en.windup > 0) {
          c.strokeStyle = 'rgba(251, 113, 133, 0.72)';
          c.lineWidth = 3;
          c.setLineDash([6, 6]);
          c.beginPath();
          c.moveTo(en.x, en.y);
          c.lineTo(en.dashTx, en.dashTy);
          c.stroke();
          c.setLineDash([]);
        }
        if (en.kind === 'heavy') {
          drawKnightEnemy(
            c,
            en.x,
            en.y,
            'paladin',
            elapsed,
            en.angle,
            en.hitFlash > 0,
            Math.ceil(en.hp),
            en.maxHp
          );
        } else if (en.kind === 'armored_pig' || en.kind === 'chieftain') {
          drawArmoredPig(
            c,
            en.x,
            en.y,
            elapsed,
            en.hitFlash > 0,
            Math.ceil(en.hp),
            en.maxHp,
            en.kind === 'chieftain'
          );
        } else if (en.kind === 'golem') {
          drawCrystalGem(c, en.x, en.y, 20, elapsed * 5);
          c.fillStyle = '#2b1819';
          c.fillRect(en.x - 16, en.y - 30, 32, 4);
          c.fillStyle = '#c084fc';
          c.fillRect(en.x - 16, en.y - 30, (32 * Math.max(0, en.hp)) / en.maxHp, 4);
        } else {
          const knightKind =
            en.kind === 'archer'
              ? 'crossbow'
              : en.id % 2 === 1
              ? 'halberd'
              : 'shield';
          drawKnightEnemy(
            c,
            en.x,
            en.y,
            knightKind,
            elapsed,
            en.angle,
            en.hitFlash > 0,
            Math.ceil(en.hp),
            en.maxHp
          );
        }
      }

      drawHumanoidAvatar(c, px, py, 1.0, g.profile, {
        walkPhase,
        moving: isMoving,
        hitFlash: invuln > 0 && Math.floor(invuln * 14) % 2 === 0,
      });

      c.restore();

      if (waveBannerTimer > 0) {
        c.save();
        c.globalAlpha = Math.min(1, waveBannerTimer * 2);
        c.fillStyle = 'rgba(42, 23, 27, 0.86)';
        c.strokeStyle = '#fbbf24';
        c.lineWidth = 2;
        c.beginPath();
        c.roundRect(g.width / 2 - 110, 74, 220, 34, 10);
        c.fill();
        c.stroke();
        c.fillStyle = '#fde68a';
        c.font = '800 14px Manrope, sans-serif';
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        c.fillText(`ВОЛНА ${wave} ИЗ ${totalWaves}`, g.width / 2, 91);
        c.restore();
      }
    },
  };
}

// 17. SPACE GALAGA OVERHAULED (Stage 1: 4 Waves totaling 30 Ships -> Stage 2: 3 Sequential Detailed Dreadnought Mini-Bosses, 5s Super Laser, Shop Weapons, 3 hearts)
export function createSpaceGalagaGame(ctx: MiniGameContext): MiniGameInstance {
  const waveCounts = LEVEL_TARGETS.spaceGalagaWaveCounts;
  const totalWaves = waveCounts.length;
  const totalStage1Ships = waveCounts.reduce((acc, n) => acc + n, 0); // 30 ships
  const waveCruiserSplit = [1, 1, 2, 2]; // 6 cruisers + 24 fighters = 30 ships across 4 waves
  let currentWave = 1;
  let stage1Kills = 0;
  let fighterKills = 0;
  let cruiserKills = 0;
  let spawnedCruisers = 0;
  let nextShipId = 1;
  let laserCharge = 0; // 0..3 cruisers killed
  let ultraLaserTimer = 0;
  let ultraTickCd = 0;
  let px = ctx.width / 2;
  let prevPx = px;
  let tiltX = 0;
  const py = ctx.height - 64;
  const maxLives = 6;
  let lives = maxLives;
  let invuln = 0;
  let fireCd = 0;
  let elapsed = 0;
  let bannerTimer = 1.65;
  let bannerKicker = `ВОЛНА 1 ИЗ ${totalWaves}`;
  let bannerTitle = 'ФЛОТ ИЗ 6 КОРАБЛЕЙ';
  let bannerAccent = '#fbbf24';
  let done = false;

  const weaponCombat = createWeaponCombat();
  const npcIds = ['dionis', 'muzhlan', 'zeus', 'polyana', 'meff'] as const;

  interface FighterPlane {
    id: number;
    x: number;
    y: number;
    targetY: number;
    baseX: number;
    phase: number;
    vy: number;
    hp: number;
    shootTimer: number;
    diving: boolean;
  }
  interface EnemyDart {
    x: number;
    y: number;
    vx: number;
    vy: number;
  }
  interface SpaceStar {
    x: number;
    y: number;
    vy: number;
  }
  interface Asteroid {
    x: number;
    y: number;
    r: number;
    vx: number;
    rot: number;
    vrot: number;
    hitGlow: number;
  }
  interface CruiserShip {
    id: number;
    x: number;
    y: number;
    targetY: number;
    vx: number;
    hp: number;
    maxHp: number;
    avatarId: (typeof npcIds)[number];
    hitFlash: number;
    laserState: 'cool' | 'charge' | 'fire';
    laserTimer: number;
    laserAngle: number;
    beamEndX: number;
    beamEndY: number;
  }
  interface FlagshipDreadnought {
    id: number;
    title: string;
    avatarId: (typeof npcIds)[number];
    active: boolean;
    x: number;
    y: number;
    targetY: number;
    vx: number;
    hp: number;
    maxHp: number;
    hitFlash: number;
    spreadTimer: number;
    laserState: 'cool' | 'charge' | 'fire';
    laserTimer: number;
    laserAngle: number;
    beamEndX: number;
    beamEndY: number;
  }

  interface SpaceHealHeart {
    x: number;
    y: number;
    vy: number;
  }

  const fighters: FighterPlane[] = [];
  const darts: EnemyDart[] = [];
  const stars: SpaceStar[] = [];
  const healHearts: SpaceHealHeart[] = [];
  const cruisers: CruiserShip[] = [];
  const asteroids: Asteroid[] = [
    { x: Math.round(ctx.width * 0.22), y: ctx.height * 0.56, r: 28, vx: 22, rot: 0.2, vrot: 0.3, hitGlow: 0 },
    { x: Math.round(ctx.width * 0.5), y: ctx.height * 0.62, r: 30, vx: -18, rot: 1.1, vrot: -0.25, hitGlow: 0 },
    { x: Math.round(ctx.width * 0.78), y: ctx.height * 0.55, r: 27, vx: 20, rot: 2.3, vrot: 0.35, hitGlow: 0 },
  ];

  let flagshipsActive = false;
  let activeMiniBossIdx = 0;
  const flagships: FlagshipDreadnought[] = [
    {
      id: 9001,
      title: 'ДРЕДНОУТ МУЖЛАН · 1/3',
      avatarId: 'muzhlan',
      active: false,
      x: ctx.width * 0.5,
      y: -95,
      targetY: 118,
      vx: 60,
      hp: 28,
      maxHp: 28,
      hitFlash: 0,
      spreadTimer: 1.35,
      laserState: 'cool',
      laserTimer: 2.0,
      laserAngle: Math.PI / 2,
      beamEndX: ctx.width * 0.5,
      beamEndY: ctx.height,
    },
    {
      id: 9002,
      title: 'ДРЕДНОУТ МЕФФ · 2/3',
      avatarId: 'meff',
      active: false,
      x: ctx.width * 0.32,
      y: -95,
      targetY: 122,
      vx: -68,
      hp: 32,
      maxHp: 32,
      hitFlash: 0,
      spreadTimer: 1.25,
      laserState: 'cool',
      laserTimer: 1.85,
      laserAngle: Math.PI / 2,
      beamEndX: ctx.width * 0.32,
      beamEndY: ctx.height,
    },
    {
      id: 9003,
      title: 'ФЛАГМАН ПОЛЯНА · 3/3',
      avatarId: 'polyana',
      active: false,
      x: ctx.width * 0.68,
      y: -95,
      targetY: 116,
      vx: 76,
      hp: 36,
      maxHp: 36,
      hitFlash: 0,
      spreadTimer: 1.15,
      laserState: 'cool',
      laserTimer: 1.7,
      laserAngle: Math.PI / 2,
      beamEndX: ctx.width * 0.68,
      beamEndY: ctx.height,
    },
  ];

  function clipLaserAgainstAsteroids(ox: number, oy: number, angle: number) {
    const maxBeam = Math.max(ctx.width, ctx.height) + 120;
    const tx = ox + Math.cos(angle) * maxBeam;
    const ty = oy + Math.sin(angle) * maxBeam;
    let bestT = 1;
    let hitAst: Asteroid | null = null;
    for (const a of asteroids) {
      const boxR = a.r * 0.88;
      const t = rayRectIntersect(
        ox,
        oy,
        tx,
        ty,
        a.x - boxR,
        a.y - boxR,
        boxR * 2,
        boxR * 2
      );
      if (t !== null && t < bestT) {
        bestT = t;
        hitAst = a;
      }
    }
    return {
      x2: ox + (tx - ox) * bestT,
      y2: oy + (ty - oy) * bestT,
      hitAst,
    };
  }

  function spawnStage1Wave(w: number) {
    const idx = Math.max(0, Math.min(totalWaves - 1, w - 1));
    const totalShips = waveCounts[idx];
    const cruiserCount = waveCruiserSplit[idx];
    const fighterCount = totalShips - cruiserCount;

    bannerTimer = 1.65;
    bannerKicker = `ВОЛНА ${w} ИЗ ${totalWaves}`;
    bannerTitle = `ВРАГОВ: ${totalShips} КОРАБЛЕЙ`;
    bannerAccent = '#fbbf24';

    const usableW = Math.max(200, ctx.width - 104);
    for (let k = 0; k < fighterCount; k++) {
      const frac = fighterCount === 1 ? 0.5 : k / (fighterCount - 1);
      const bx = 52 + frac * usableW;
      const row = Math.floor(k / 4);
      fighters.push({
        id: nextShipId++,
        x: bx,
        y: -26 - k * 14,
        targetY: 168 + row * 48 + (k % 2) * 16,
        baseX: bx,
        phase: k * 0.72,
        vy: 74 + w * 6,
        hp: w >= 4 ? 2 : 1,
        shootTimer: 1.5 + Math.random() * 1.5,
        diving: false,
      });
    }

    for (let cIdx = 0; cIdx < cruiserCount; cIdx++) {
      const avatarId = npcIds[spawnedCruisers % npcIds.length];
      spawnedCruisers++;
      const frac = cruiserCount === 1 ? 0.5 : (cIdx + 0.5) / cruiserCount;
      const cxShip = Math.max(66, Math.min(ctx.width - 66, 56 + frac * (ctx.width - 112)));
      cruisers.push({
        id: nextShipId++,
        x: cxShip,
        y: -44 - cIdx * 24,
        targetY: 96 + (cIdx % 2) * 44,
        vx: (spawnedCruisers % 2 === 0 ? 1 : -1) * (54 + w * 5),
        hp: 4 + (w >= 4 ? 1 : 0),
        maxHp: 4 + (w >= 4 ? 1 : 0),
        avatarId,
        hitFlash: 0,
        laserState: 'cool',
        laserTimer: 1.5 + cIdx * 0.75,
        laserAngle: Math.PI / 2,
        beamEndX: cxShip,
        beamEndY: ctx.height,
      });
    }
  }
  spawnStage1Wave(1);

  function awardCruiserKill(cShip: CruiserShip, g: MiniGameContext) {
    cruiserKills++;
    stage1Kills++;
    laserCharge++;
    stars.push({ x: cShip.x, y: cShip.y, vy: 95 });
    g.shake.add(0.32);
    g.particles.burst(cShip.x, cShip.y, '#fbbf24', 24);
    if (laserCharge >= 3) {
      laserCharge = 0;
      ultraLaserTimer = 5.0;
      ultraTickCd = 0;
      sfx.megaLaser();
      g.shake.add(0.5);
    } else {
      sfx.explosion();
    }
  }

  return {
    update(dt, input, g) {
      if (done) return;
      elapsed += dt;
      invuln = Math.max(0, invuln - dt);
      fireCd = Math.max(0, fireCd - dt);
      ultraLaserTimer = Math.max(0, ultraLaserTimer - dt);
      ultraTickCd = Math.max(0, ultraTickCd - dt);
      bannerTimer = Math.max(0, bannerTimer - dt);

      prevPx = px;
      const move = getMoveAxis(input);
      if (Math.hypot(move.x, move.y) > 0.05) {
        px += move.x * 355 * dt;
      } else if (input.pointerDown) {
        px += (input.pointerX - px) * Math.min(1, dt * 16);
      }
      px = Math.max(30, Math.min(g.width - 30, px));
      const targetTilt = Math.max(-0.26, Math.min(0.26, ((px - prevPx) / Math.max(0.008, dt)) * 0.0007));
      tiltX += (targetTilt - tiltX) * Math.min(1, dt * 12);

      // Build unified WeaponTarget list for fighters, cruisers & current active Dreadnought Mini-Boss
      const targets: WeaponTarget[] = [
        ...fighters.map((f) => ({
          id: f.id,
          x: f.x,
          y: f.y,
          r: 18,
          onHit(dmg: number) {
            f.hp -= dmg;
          },
        })),
        ...cruisers.map((cShip) => ({
          id: cShip.id,
          x: cShip.x,
          y: cShip.y,
          r: 34,
          onHit(dmg: number, hx: number, hy: number) {
            cShip.hp -= dmg;
            cShip.hitFlash = 0.14;
            g.particles.burst(hx, hy, '#fde047', 7);
          },
        })),
      ];
      if (flagshipsActive && activeMiniBossIdx < flagships.length) {
        const fl = flagships[activeMiniBossIdx];
        if (fl.active && fl.hp > 0) {
          targets.push({
            id: fl.id,
            x: fl.x,
            y: fl.y,
            r: 68,
            onHit(dmg: number, hx: number, hy: number) {
              fl.hp = Math.max(0, fl.hp - dmg * 0.85);
              fl.hitFlash = 0.14;
              g.particles.burst(hx, hy, '#fb7185', 8);
            },
          });
        }
      }

      syncCombatAssistants(weaponCombat, g, px, py, dt, targets, () => {
        lives = Math.min(maxLives, lives + 1);
      });

      if ((isActionPressed(input) || isActionHeld(input)) && fireCd <= 0) {
        const used = fireEquippedWeapon(
          weaponCombat,
          g,
          px,
          py - 24,
          0,
          -1,
          targets,
          { beamLength: g.height + 60, speedMult: 1.15 }
        );
        fireCd = getWeaponFireCooldown(used);
      }

      // 5-second Continuous Super Laser burns fighters, cruisers, darts & current Dreadnought!
      if (ultraLaserTimer > 0 && ultraTickCd <= 0) {
        ultraTickCd = 0.14;
        for (const f of fighters) {
          if (Math.abs(f.x - px) < 28) {
            f.hp = 0;
            g.particles.burst(f.x, f.y, '#38bdf8', 12);
          }
        }
        for (const cShip of cruisers) {
          if (Math.abs(cShip.x - px) < 42) {
            cShip.hp--;
            cShip.hitFlash = 0.12;
            g.particles.burst(cShip.x, cShip.y + 18, '#38bdf8', 8);
          }
        }
        if (flagshipsActive && activeMiniBossIdx < flagships.length) {
          const fl = flagships[activeMiniBossIdx];
          if (fl.active && fl.hp > 0 && Math.abs(fl.x - px) < 74) {
            fl.hp = Math.max(0, fl.hp - 1.0);
            fl.hitFlash = 0.12;
            g.particles.burst(fl.x, fl.y + 34, '#38bdf8', 10);
          }
        }
        for (let dIdx = darts.length - 1; dIdx >= 0; dIdx--) {
          if (Math.abs(darts[dIdx].x - px) < 22) {
            darts.splice(dIdx, 1);
          }
        }
      }

      updateWeaponCombat(weaponCombat, dt, g.width, g.height, targets, g.particles, g.shake);

      // Process destroyed fighters & cruisers
      for (let fIdx = fighters.length - 1; fIdx >= 0; fIdx--) {
        if (fighters[fIdx].hp <= 0) {
          fighterKills++;
          stage1Kills++;
          sfx.splat();
          g.particles.burst(fighters[fIdx].x, fighters[fIdx].y, '#fb923c', 10);
          fighters.splice(fIdx, 1);
        }
      }
      for (let j = cruisers.length - 1; j >= 0; j--) {
        if (cruisers[j].hp <= 0) {
          awardCruiserKill(cruisers[j], g);
          cruisers.splice(j, 1);
        }
      }

      for (const a of asteroids) {
        a.x += a.vx * dt;
        a.rot += a.vrot * dt;
        a.hitGlow = Math.max(0, a.hitGlow - dt * 4);
        if (a.x < a.r + 18) {
          a.x = a.r + 18;
          a.vx = Math.abs(a.vx);
        } else if (a.x > g.width - a.r - 18) {
          a.x = g.width - a.r - 18;
          a.vx = -Math.abs(a.vx);
        }
      }

      // Advance Wave 1 -> 2 -> 3 -> 4 -> Stage 2 Sequential Mini-Bosses
      if (!flagshipsActive && fighters.length === 0 && cruisers.length === 0) {
        if (currentWave < totalWaves) {
          if ((currentWave === 2 || currentWave === 3) && lives < maxLives) {
            healHearts.push({ x: g.width * 0.5, y: 120, vy: 82 });
          }
          currentWave++;
          spawnStage1Wave(currentWave);
          sfx.runeSuccess();
        } else {
          if (lives < maxLives) {
            healHearts.push({ x: g.width * 0.5, y: 120, vy: 82 });
          }
          flagshipsActive = true;
          activeMiniBossIdx = 0;
          flagships[0].active = true;
          flagships[0].x = g.width * 0.5;
          flagships[0].y = -90;
          bannerTimer = 2.0;
          bannerKicker = 'ЭТАП 2 · БОСС 1 ИЗ 3';
          bannerTitle = flagships[0].title;
          bannerAccent = '#fb7185';
          sfx.bossWarning();
        }
      }

      for (let i = stars.length - 1; i >= 0; i--) {
        const st = stars[i];
        st.y += st.vy * dt;
        if (Math.hypot(st.x - px, st.y - py) < 30) {
          g.callbacks.onStarPickup?.(1);
          sfx.starCollect();
          g.particles.burst(st.x, st.y, '#fde047', 12);
          stars.splice(i, 1);
          continue;
        }
        if (st.y > g.height + 24) stars.splice(i, 1);
      }

      for (let i = healHearts.length - 1; i >= 0; i--) {
        const hh = healHearts[i];
        hh.y += hh.vy * dt;
        if (Math.hypot(hh.x - px, hh.y - py) < 32) {
          lives = Math.min(maxLives, lives + 1);
          sfx.heal();
          g.particles.burst(hh.x, hh.y, '#4ade80', 14);
          healHearts.splice(i, 1);
          continue;
        }
        if (hh.y > g.height + 24) healHearts.splice(i, 1);
      }

      for (let i = fighters.length - 1; i >= 0; i--) {
        const f = fighters[i];
        f.phase += dt * 2.9;
        if (!f.diving) {
          f.y += (f.targetY - f.y) * Math.min(1, dt * 2.6);
          if (Math.abs(f.targetY - f.y) < 12 && Math.sin(elapsed * 1.4 + f.id) > 0.96) {
            f.diving = true;
          }
        } else {
          f.y += f.vy * 1.25 * dt;
        }
        f.x = Math.max(26, Math.min(g.width - 26, f.baseX + Math.sin(f.phase) * 38));
        f.shootTimer -= dt;
        if (f.shootTimer <= 0 && f.y > 40 && f.y < g.height * 0.65) {
          f.shootTimer = 2.7 + Math.random() * 1.4;
          darts.push({
            x: f.x,
            y: f.y + 12,
            vx: (px - f.x) * 0.18,
            vy: 195,
          });
        }
        if (invuln <= 0 && Math.hypot(f.x - px, f.y - py) < 26) {
          if (!g.tryAbsorbArmorHit?.()) {
            lives--;
            sfx.hit();
          }
          invuln = 1.45;
          g.shake.add(0.45);
          f.diving = false;
          f.y = -24;
          continue;
        }
        if (f.y > g.height + 28) {
          f.diving = false;
          f.y = -24;
        }
      }

      for (let i = darts.length - 1; i >= 0; i--) {
        const d = darts[i];
        d.x += d.vx * dt;
        d.y += d.vy * dt;
        const hitAst = asteroids.some((a) => Math.hypot(d.x - a.x, d.y - a.y) < a.r);
        if (hitAst) {
          darts.splice(i, 1);
          continue;
        }
        if (invuln <= 0 && Math.hypot(d.x - px, d.y - py) < 18) {
          if (!g.tryAbsorbArmorHit?.()) {
            lives--;
            sfx.hit();
          }
          invuln = 1.45;
          g.shake.add(0.4);
          darts.splice(i, 1);
          continue;
        }
        if (d.y > g.height + 20 || d.x < -20 || d.x > g.width + 20) {
          darts.splice(i, 1);
        }
      }

      for (const cShip of cruisers) {
        cShip.hitFlash = Math.max(0, cShip.hitFlash - dt);
        cShip.y += (cShip.targetY - cShip.y) * Math.min(1, dt * 3);
        cShip.x += cShip.vx * dt;
        if (cShip.x < 56) {
          cShip.x = 56;
          cShip.vx = Math.abs(cShip.vx);
        } else if (cShip.x > g.width - 56) {
          cShip.x = g.width - 56;
          cShip.vx = -Math.abs(cShip.vx);
        }

        cShip.laserTimer -= dt;
        if (cShip.laserState === 'cool') {
          if (cShip.laserTimer <= 0) {
            cShip.laserState = 'charge';
            cShip.laserTimer = 1.35;
            cShip.laserAngle = Math.atan2(py - (cShip.y + 22), px - cShip.x);
          }
        } else if (cShip.laserState === 'charge') {
          if (cShip.laserTimer > 0.55) {
            cShip.laserAngle = Math.atan2(py - (cShip.y + 22), px - cShip.x);
          }
          const clip = clipLaserAgainstAsteroids(cShip.x, cShip.y + 22, cShip.laserAngle);
          cShip.beamEndX = clip.x2;
          cShip.beamEndY = clip.y2;
          if (cShip.laserTimer <= 0) {
            cShip.laserState = 'fire';
            cShip.laserTimer = 0.72;
            sfx.laser();
          }
        } else if (cShip.laserState === 'fire') {
          const clip = clipLaserAgainstAsteroids(cShip.x, cShip.y + 22, cShip.laserAngle);
          cShip.beamEndX = clip.x2;
          cShip.beamEndY = clip.y2;
          if (clip.hitAst) {
            clip.hitAst.hitGlow = 1;
            if (Math.random() < 0.4) {
              g.particles.spawn(
                clip.x2,
                clip.y2,
                (Math.random() - 0.5) * 120,
                40,
                '#fbbf24',
                4,
                0.22,
                0
              );
            }
          }
          if (
            invuln <= 0 &&
            pointToSegmentDist(
              px,
              py,
              cShip.x,
              cShip.y + 22,
              cShip.beamEndX,
              cShip.beamEndY
            ) < 18
          ) {
            if (!g.tryAbsorbArmorHit?.()) {
              lives--;
              sfx.hit();
            }
            invuln = 1.45;
            g.shake.add(0.48);
            g.particles.burst(px, py, '#fb7185', 16);
          }
          if (cShip.laserTimer <= 0) {
            cShip.laserState = 'cool';
            cShip.laserTimer = 2.1 + Math.random() * 0.7;
          }
        }
      }

      // Stage 2: 3 Sequential Detailed Dreadnought Mini-Bosses (one after another)
      if (flagshipsActive) {
        const fl = flagships[activeMiniBossIdx];
        if (!fl) {
          done = true;
          g.callbacks.onWin(2650 + lives * 220);
          return;
        }

        if (fl.hp <= 0) {
          fl.active = false;
          sfx.explosion();
          g.shake.add(0.55);
          g.particles.burst(fl.x, fl.y, '#fbbf24', 32);
          stars.push({ x: fl.x, y: fl.y, vy: 90 });
          if (lives < maxLives) {
            healHearts.push({ x: fl.x, y: fl.y + 12, vy: 82 });
          }
          activeMiniBossIdx++;
          if (activeMiniBossIdx >= flagships.length) {
            done = true;
            g.callbacks.onWin(2750 + lives * 220);
            return;
          }
          const nextFl = flagships[activeMiniBossIdx];
          nextFl.active = true;
          nextFl.x = g.width * 0.5;
          nextFl.y = -95;
          bannerTimer = 1.9;
          bannerKicker = `МИНИ-БОСС ${activeMiniBossIdx + 1} ИЗ 3`;
          bannerTitle = nextFl.title;
          bannerAccent = '#fb7185';
          sfx.bossWarning();
        } else {
          fl.hitFlash = Math.max(0, fl.hitFlash - dt);
          fl.y += (fl.targetY - fl.y) * Math.min(1, dt * 2.6);
          fl.x += fl.vx * dt;
          if (fl.x < 78) {
            fl.x = 78;
            fl.vx = Math.abs(fl.vx);
          } else if (fl.x > g.width - 78) {
            fl.x = g.width - 78;
            fl.vx = -Math.abs(fl.vx);
          }

          // Multi-pattern bursts: wing fan + aimed salvo + periodic plasma ring
          fl.spreadTimer -= dt;
          if (fl.spreadTimer <= 0) {
            fl.spreadTimer = fl.hp <= fl.maxHp * 0.5 ? 2.1 : 2.6;
            for (const sideX of [-40, 40]) {
              const ang = Math.PI * 0.5;
              darts.push({
                x: fl.x + sideX,
                y: fl.y + 28,
                vx: Math.cos(ang) * 160,
                vy: Math.sin(ang) * 160,
              });
            }
            const aim = Math.atan2(py - (fl.y + 34), px - fl.x);
            darts.push({
              x: fl.x,
              y: fl.y + 34,
              vx: Math.cos(aim) * 185,
              vy: Math.sin(aim) * 185,
            });
            sfx.throwKnife();
          }

          fl.laserTimer -= dt;
          if (fl.laserState === 'cool') {
            if (fl.laserTimer <= 0) {
              fl.laserState = 'charge';
              fl.laserTimer = 1.3;
              fl.laserAngle = Math.atan2(py - (fl.y + 44), px - fl.x);
            }
          } else if (fl.laserState === 'charge') {
            if (fl.laserTimer > 0.45) {
              fl.laserAngle = Math.atan2(py - (fl.y + 44), px - fl.x);
            }
            const clip = clipLaserAgainstAsteroids(fl.x, fl.y + 44, fl.laserAngle);
            fl.beamEndX = clip.x2;
            fl.beamEndY = clip.y2;
            if (fl.laserTimer <= 0) {
              fl.laserState = 'fire';
              fl.laserTimer = 0.8;
              sfx.megaLaser();
              g.shake.add(0.28);
            }
          } else if (fl.laserState === 'fire') {
            const sweepSign = fl.vx >= 0 ? 1 : -1;
            fl.laserAngle += sweepSign * 0.34 * dt;
            const clip = clipLaserAgainstAsteroids(fl.x, fl.y + 44, fl.laserAngle);
            fl.beamEndX = clip.x2;
            fl.beamEndY = clip.y2;
            if (clip.hitAst) clip.hitAst.hitGlow = 1;
            if (
              invuln <= 0 &&
              pointToSegmentDist(px, py, fl.x, fl.y + 44, fl.beamEndX, fl.beamEndY) < 19
            ) {
              if (!g.tryAbsorbArmorHit?.()) {
                lives--;
                sfx.hit();
              }
              invuln = 1.5;
              g.shake.add(0.5);
              g.particles.burst(px, py, '#fb7185', 16);
            }
            if (fl.laserTimer <= 0) {
              fl.laserState = 'cool';
              fl.laserTimer = 2.2 + Math.random() * 0.6;
            }
          }
        }

        if (lives <= 0) {
          done = true;
          g.callbacks.onLose(
            cruiserKills * 180 + fighterKills * 45,
            'Дредноуты пробили защиту корабля'
          );
          return;
        }

        const curFl = flagships[Math.min(flagships.length - 1, activeMiniBossIdx)];
        g.callbacks.onHudUpdate({
          score: activeMiniBossIdx * 100 + Math.round(((curFl.maxHp - curFl.hp) / curFl.maxHp) * 100),
          target: flagships.length * 100,
          progressLabel: `Мини-босс ${Math.min(3, activeMiniBossIdx + 1)}/3 (${Math.ceil(curFl.hp)} HP)`,
          hp: lives,
          maxHp: maxLives,
        });
        return;
      }

      if (lives <= 0) {
        done = true;
        g.callbacks.onLose(
          cruiserKills * 180 + fighterKills * 45,
          'Космический флот пробил защиту корабля'
        );
        return;
      }

      const shownKills = Math.min(totalStage1Ships, stage1Kills);
      g.callbacks.onHudUpdate({
        score: shownKills,
        target: totalStage1Ships,
        progressLabel: `Волна ${currentWave}/${totalWaves} · ${shownKills}/${totalStage1Ships}`,
        hp: lives,
        maxHp: maxLives,
      });
    },
    render(c, g) {
      // Deep obsidian space & layered cosmic nebula
      const neb = c.createRadialGradient(
        g.width * 0.5,
        g.height * 0.35,
        20,
        g.width * 0.5,
        g.height * 0.35,
        g.width * 0.9
      );
      neb.addColorStop(0, 'rgba(217, 119, 6, 0.2)');
      neb.addColorStop(0.55, 'rgba(136, 19, 55, 0.14)');
      neb.addColorStop(1, 'transparent');
      c.fillStyle = neb;
      c.fillRect(0, 0, g.width, g.height);

      // Distant ringed crimson-gold citadel planet
      c.save();
      const pxPlan = g.width * 0.8;
      const pyPlan = 128;
      const pGrad = c.createRadialGradient(pxPlan - 12, pyPlan - 12, 6, pxPlan, pyPlan, 44);
      pGrad.addColorStop(0, '#9f1239');
      pGrad.addColorStop(1, '#2a0e19');
      c.fillStyle = pGrad;
      c.globalAlpha = 0.55;
      c.beginPath();
      c.arc(pxPlan, pyPlan, 42, 0, Math.PI * 2);
      c.fill();
      c.strokeStyle = 'rgba(251, 191, 36, 0.42)';
      c.lineWidth = 4;
      c.beginPath();
      c.ellipse(pxPlan, pyPlan, 68, 15, -0.24, 0, Math.PI * 2);
      c.stroke();
      c.restore();

      for (let i = 0; i < 34; i++) {
        const sx = (i * 73) % g.width;
        const sy = ((i * 97 + elapsed * (32 + (i % 3) * 16)) % g.height + g.height) % g.height;
        c.fillStyle = i % 3 === 0 ? 'rgba(253, 224, 71, 0.5)' : 'rgba(254, 215, 170, 0.34)';
        c.beginPath();
        c.arc(sx, sy, (i % 2) + 1, 0, Math.PI * 2);
        c.fill();
      }

      // Player 5-Second Continuous Piercing Super Laser Salvo!
      if (ultraLaserTimer > 0) {
        c.save();
        const beamW = 36 + Math.sin(elapsed * 45) * 6;
        c.fillStyle = 'rgba(56, 189, 248, 0.25)';
        c.fillRect(px - beamW, 0, beamW * 2, py - 24);
        c.fillStyle = 'rgba(253, 224, 71, 0.65)';
        c.fillRect(px - 14, 0, 28, py - 24);
        c.fillStyle = '#ffffff';
        c.fillRect(px - 6, 0, 12, py - 24);
        c.restore();
      }

      // Cruiser Charge Telegraphs & Beams
      for (const cShip of cruisers) {
        if (cShip.laserState === 'charge') {
          c.strokeStyle = 'rgba(251, 113, 133, 0.68)';
          c.lineWidth = 2.5;
          c.setLineDash([8, 7]);
          c.beginPath();
          c.moveTo(cShip.x, cShip.y + 22);
          c.lineTo(cShip.beamEndX, cShip.beamEndY);
          c.stroke();
          c.setLineDash([]);
        } else if (cShip.laserState === 'fire') {
          c.save();
          c.lineCap = 'round';
          c.strokeStyle = 'rgba(244, 63, 94, 0.42)';
          c.lineWidth = 22;
          c.beginPath();
          c.moveTo(cShip.x, cShip.y + 22);
          c.lineTo(cShip.beamEndX, cShip.beamEndY);
          c.stroke();
          c.strokeStyle = '#fb7185';
          c.lineWidth = 11;
          c.stroke();
          c.strokeStyle = '#fef08a';
          c.lineWidth = 4;
          c.stroke();
          c.restore();
        }
      }

      // Active Mini-Boss Dreadnought Laser Telegraph & Sweeping Beam
      if (flagshipsActive && activeMiniBossIdx < flagships.length) {
        const fl = flagships[activeMiniBossIdx];
        if (fl.active && fl.hp > 0) {
          if (fl.laserState === 'charge') {
            c.strokeStyle = 'rgba(251, 113, 133, 0.8)';
            c.lineWidth = 3;
            c.setLineDash([8, 6]);
            c.beginPath();
            c.moveTo(fl.x, fl.y + 44);
            c.lineTo(fl.beamEndX, fl.beamEndY);
            c.stroke();
            c.setLineDash([]);
          } else if (fl.laserState === 'fire') {
            c.save();
            c.lineCap = 'round';
            c.strokeStyle = 'rgba(244, 63, 94, 0.45)';
            c.lineWidth = 26;
            c.beginPath();
            c.moveTo(fl.x, fl.y + 44);
            c.lineTo(fl.beamEndX, fl.beamEndY);
            c.stroke();
            c.strokeStyle = '#fb7185';
            c.lineWidth = 13;
            c.stroke();
            c.strokeStyle = '#fef9c3';
            c.lineWidth = 5;
            c.stroke();
            c.restore();
          }
        }
      }

      // Enemy Plasma Darts
      for (const d of darts) {
        c.fillStyle = 'rgba(251, 113, 133, 0.35)';
        c.beginPath();
        c.arc(d.x, d.y, 11, 0, Math.PI * 2);
        c.fill();
        c.fillStyle = '#fb7185';
        c.beginPath();
        c.arc(d.x, d.y, 6.5, 0, Math.PI * 2);
        c.fill();
        c.fillStyle = '#fffbeb';
        c.beginPath();
        c.arc(d.x, d.y, 2.8, 0, Math.PI * 2);
        c.fill();
      }

      for (const st of stars) {
        drawStarShape(c, st.x, st.y, 11, '#fde047', '#f59e0b');
      }
      for (const hh of healHearts) {
        drawHeartShape(c, hh.x, hh.y, 12, '#4ade80');
      }

      // Detailed Arcane Interceptor Fighters
      for (const f of fighters) {
        drawArcaneEnemyShip(
          c,
          f.x,
          f.y,
          f.id % 2 === 0 ? 'scout' : 'interceptor',
          elapsed,
          false,
          f.hp,
          currentWave >= 4 ? 2 : 1
        );
      }

      // Drifting Cover Asteroids
      for (const a of asteroids) {
        c.save();
        c.translate(a.x, a.y);
        c.rotate(a.rot);
        c.fillStyle = a.hitGlow > 0.1 ? '#92400e' : '#5c4033';
        c.strokeStyle = a.hitGlow > 0.1 ? '#fbbf24' : '#a67b5b';
        c.lineWidth = 2.5;
        c.beginPath();
        for (let k = 0; k < 8; k++) {
          const ang = (k * Math.PI) / 4;
          const rad = a.r * (k % 2 === 0 ? 1.0 : 0.82);
          const vx = Math.cos(ang) * rad;
          const vy = Math.sin(ang) * rad;
          if (k === 0) c.moveTo(vx, vy);
          else c.lineTo(vx, vy);
        }
        c.closePath();
        c.fill();
        c.stroke();
        c.fillStyle = 'rgba(30, 18, 14, 0.4)';
        c.beginPath();
        c.arc(-7, -5, 5, 0, Math.PI * 2);
        c.arc(8, 6, 4, 0, Math.PI * 2);
        c.fill();
        c.restore();
      }

      // Stage 1 Cruisers
      for (const cShip of cruisers) {
        c.save();
        c.translate(cShip.x, cShip.y);
        c.fillStyle = '#9f1239';
        c.strokeStyle = '#fbbf24';
        c.lineWidth = 2;
        c.beginPath();
        c.roundRect(-48, -10, 12, 26, 4);
        c.roundRect(36, -10, 12, 26, 4);
        c.fill();
        c.stroke();

        c.fillStyle = cShip.hitFlash > 0 ? '#fffbeb' : '#581c2c';
        c.strokeStyle = '#fbbf24';
        c.lineWidth = 2.5;
        c.beginPath();
        c.moveTo(0, 34);
        c.lineTo(-42, 6);
        c.lineTo(-34, -24);
        c.lineTo(-14, -28);
        c.lineTo(14, -28);
        c.lineTo(34, -24);
        c.lineTo(42, 6);
        c.closePath();
        c.fill();
        c.stroke();

        drawCharacterAvatarOnCanvas(c, 0, 0, 21, cShip.avatarId, {
          ringColor: cShip.laserState === 'fire' ? '#fb7185' : '#fbbf24',
          hitFlash: cShip.hitFlash > 0,
          hideLabel: true,
        });

        for (let pip = 0; pip < cShip.maxHp; pip++) {
          c.fillStyle = pip < cShip.hp ? '#fb7185' : '#3b2322';
          c.fillRect(-25 + pip * 10.5, -39, 8.5, 5);
        }
        c.restore();
      }

      // Stage 2: Active Sequential Dreadnought Mini-Boss
      if (flagshipsActive && activeMiniBossIdx < flagships.length) {
        const fl = flagships[activeMiniBossIdx];
        if (fl.active && fl.hp > 0) {
          const chargeRatio =
            fl.laserState === 'fire'
              ? 1
              : fl.laserState === 'charge'
              ? Math.max(0, 1 - fl.laserTimer / 1.3)
              : 0;
          drawDreadnoughtMiniBoss(
            c,
            fl.x,
            fl.y,
            fl.hp,
            fl.maxHp,
            chargeRatio,
            fl.hitFlash > 0,
            elapsed,
            fl.avatarId
          );
        }
      }

      renderWeaponCombat(c, weaponCombat, elapsed);

      // Super Laser Charge / Timer HUD Pill inside Canvas
      c.save();
      c.fillStyle = 'rgba(42, 23, 27, 0.8)';
      c.strokeStyle = ultraLaserTimer > 0 ? '#38bdf8' : '#fbbf24';
      c.lineWidth = 1.6;
      c.beginPath();
      c.roundRect(g.width / 2 - 96, 42, 192, 24, 8);
      c.fill();
      c.stroke();
      c.fillStyle = ultraLaserTimer > 0 ? '#7dd3fc' : '#fde68a';
      c.font = '800 11px Manrope, sans-serif';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText(
        ultraLaserTimer > 0
          ? `СУПЕР-ЛАЗЕР: ${ultraLaserTimer.toFixed(1)}с`
          : `ЗАРЯД ЛАЗЕРА: ${laserCharge}/3 КРЕЙС.`,
        g.width / 2,
        54
      );
      c.restore();

      if (bannerTimer > 0) {
        drawBossIntroBanner(
          c,
          g.width,
          g.height,
          bannerTimer,
          1.9,
          bannerKicker,
          bannerTitle,
          bannerAccent
        );
      }

      if (!(invuln > 0 && Math.floor(invuln * 14) % 2 === 0)) {
        drawDetailedStarfighter(c, px, py, tiltX, elapsed, g.profile, ultraLaserTimer > 0);
      }
    },
  };
}

// 18. POP THE LOCK REWORKED (Compact shrinking rotary ring across all 8 pins + faster rotation, 3 hearts)
export function createPopTheLockGame(ctx: MiniGameContext): MiniGameInstance {
  const targetLocks = POP_LOCK_CONFIG.targetLocks;
  let unlocked = 0;
  let pointerAngle = -Math.PI / 2;
  let targetAngle = Math.PI / 4;
  let dir = 1;
  let speed: number = POP_LOCK_CONFIG.minSpeed;
  let zoneWidth = 0.52;
  const maxLives = 3;
  let lives = maxLives;
  let pulse = 0;
  let pickSpring = 0;
  let lockFailJitter = 0;
  let gearAngle = 0;
  let elapsed = 0;
  let done = false;
  const cx = ctx.width / 2;
  const cy = ctx.height * 0.63;
  const baseRingR = Math.min(ctx.width, ctx.height) * POP_LOCK_CONFIG.baseRadiusRatio;
  let ringR = getPopLockRingRadius(baseRingR, unlocked);
  const weaponCombat = createWeaponCombat();

  const pinHeights: number[] = Array(targetLocks).fill(0);

  function placeNewTarget() {
    targetAngle = normalizeAngle(
      pointerAngle + dir * (1.35 + Math.random() * 2.3)
    );
  }

  function drawGear(
    c: CanvasRenderingContext2D,
    x: number,
    y: number,
    radius: number,
    teeth: number,
    rot: number,
    color: string
  ) {
    c.save();
    c.translate(x, y);
    c.rotate(rot);
    c.fillStyle = color;
    c.strokeStyle = '#fef3c7';
    c.lineWidth = 1.4;
    c.beginPath();
    for (let i = 0; i < teeth * 2; i++) {
      const a = (i * Math.PI) / teeth;
      const r = i % 2 === 0 ? radius : radius * 0.78;
      const vx = Math.cos(a) * r;
      const vy = Math.sin(a) * r;
      if (i === 0) c.moveTo(vx, vy);
      else c.lineTo(vx, vy);
    }
    c.closePath();
    c.fill();
    c.stroke();
    c.fillStyle = '#291716';
    c.beginPath();
    c.arc(0, 0, radius * 0.34, 0, Math.PI * 2);
    c.fill();
    c.restore();
  }

  return {
    update(dt, input, g) {
      if (done) return;
      elapsed += dt;
      pulse = Math.max(0, pulse - dt * 3.5);
      pickSpring = Math.max(0, pickSpring - dt * 5.2);
      lockFailJitter = Math.max(0, lockFailJitter - dt * 4.5);
      pointerAngle = normalizeAngle(pointerAngle + dir * speed * dt);
      gearAngle += dir * speed * dt * 0.8 + pickSpring * dt * 6;
      syncCombatAssistants(weaponCombat, g, cx, cy, dt, [], () => {
        lives = Math.min(3, lives + 1);
      });
      updateWeaponCombat(weaponCombat, dt, g.width, g.height, [], g.particles, g.shake);

      for (let i = 0; i < targetLocks; i++) {
        const goal = i < unlocked ? 1 : 0;
        pinHeights[i] += (goal - pinHeights[i]) * Math.min(1, dt * 12);
      }

      if (isActionPressed(input)) {
        pickSpring = 1;
        const diff = shortestAngleDiff(pointerAngle, targetAngle);
        if (diff <= zoneWidth * 0.72) {
          const hitTx = cx + Math.cos(targetAngle) * ringR;
          const hitTy = cy + Math.sin(targetAngle) * ringR;
          unlocked++;
          pulse = 1;
          dir *= -1;
          speed = Math.min(
            POP_LOCK_CONFIG.maxSpeed,
            POP_LOCK_CONFIG.minSpeed + unlocked * POP_LOCK_CONFIG.speedStep
          );
          ringR = getPopLockRingRadius(baseRingR, unlocked);
          zoneWidth = Math.max(0.32, 0.52 - unlocked * 0.025);
          sfx.gearClick();
          sfx.runeSuccess();
          g.shake.add(0.18);
          g.particles.burst(hitTx, hitTy, '#fbbf24', 16);
          if (unlocked >= targetLocks) {
            done = true;
            g.callbacks.onWin(1750 + lives * 170);
            return;
          }
          placeNewTarget();
        } else {
          lives--;
          lockFailJitter = 1;
          sfx.error();
          g.shake.add(0.45);
          if (lives <= 0) {
            done = true;
            g.callbacks.onLose(unlocked * 100, 'Отмычка сломалась');
            return;
          }
        }
      }

      g.callbacks.onHudUpdate({
        score: unlocked,
        target: targetLocks,
        progressLabel: `${unlocked}/${targetLocks}`,
        hp: lives,
        maxHp: maxLives,
      });
    },
    render(c, g) {
      const jitterX = lockFailJitter > 0 ? Math.sin(lockFailJitter * 38) * 5 : 0;

      // Painted gothic bronze treasury vault backdrop behind the mechanism
      drawLockVaultBackdrop(c, g.width, g.height, elapsed);

      // Heavy iron treasury plate framed around the mechanism so vault scenery shines at edges
      const plateW = Math.min(g.width - 40, 380);
      const plateX = cx - plateW / 2;
      c.fillStyle = 'rgba(26, 15, 19, 0.78)';
      c.strokeStyle = '#926c44';
      c.lineWidth = 3;
      c.beginPath();
      c.roundRect(plateX, 24, plateW, g.height - 46, 20);
      c.fill();
      c.stroke();

      c.strokeStyle = 'rgba(251, 191, 36, 0.25)';
      c.lineWidth = 1.5;
      c.beginPath();
      c.roundRect(plateX + 7, 31, plateW - 14, g.height - 60, 14);
      c.stroke();

      c.strokeStyle = 'rgba(214, 163, 107, 0.34)';
      c.lineWidth = 3.5;
      for (const chX of [plateX + 26, plateX + plateW - 26]) {
        c.beginPath();
        c.moveTo(chX, 24);
        c.lineTo(chX, g.height - 22);
        c.stroke();
      }
      for (const [rx, ry] of [
        [plateX + 16, 40],
        [plateX + plateW - 16, 40],
        [plateX + 16, g.height - 38],
        [plateX + plateW - 16, g.height - 38],
      ]) {
        c.fillStyle = '#fbbf24';
        c.beginPath();
        c.arc(rx, ry, 4.5, 0, Math.PI * 2);
        c.fill();
      }

      const boxW = 248;
      const boxH = 122;
      const boxX = cx - boxW / 2 + jitterX;
      const boxY = 58;

      // Shackle lifting smoothly with brushed steel highlight
      const shackleLift = (unlocked / targetLocks) * 14;
      c.strokeStyle = '#78716c';
      c.lineWidth = 16;
      c.beginPath();
      c.arc(cx + jitterX, boxY + 6 - shackleLift, 44, Math.PI, 0);
      c.stroke();
      c.strokeStyle = '#e7e5e4';
      c.lineWidth = 7;
      c.beginPath();
      c.arc(cx + jitterX, boxY + 5 - shackleLift, 44, Math.PI + 0.15, -0.15);
      c.stroke();

      // Metallic bevel casing with rotating interlocking gears behind cylinder
      c.fillStyle = '#2d1c20';
      c.strokeStyle = '#fbbf24';
      c.lineWidth = 2.6;
      c.beginPath();
      c.roundRect(boxX, boxY, boxW, boxH, 16);
      c.fill();
      c.stroke();

      drawGear(c, boxX + 34, boxY + 90, 22, 10, gearAngle, '#b45309');
      drawGear(c, boxX + 70, boxY + 95, 16, 8, -gearAngle * 1.25, '#d97706');
      drawGear(c, boxX + boxW - 34, boxY + 90, 22, 10, -gearAngle, '#b45309');

      // Specular inner casing highlight
      c.fillStyle = 'rgba(255, 250, 240, 0.08)';
      c.beginPath();
      c.roundRect(boxX + 6, boxY + 4, boxW - 12, 16, 8);
      c.fill();

      const shearY = boxY + 52;
      c.strokeStyle = 'rgba(253, 224, 71, 0.42)';
      c.setLineDash([5, 5]);
      c.beginPath();
      c.moveTo(boxX + 14, shearY);
      c.lineTo(boxX + boxW - 14, shearY);
      c.stroke();
      c.setLineDash([]);

      // 8 Pins with Zig-Zag Coiled Springs
      for (let i = 0; i < targetLocks; i++) {
        const pxPin = boxX + 26 + i * 28;
        const lift = pinHeights[i] * 22;
        const isCurrent = i === unlocked;

        // Zig-zag coil spring above pin
        c.strokeStyle = '#d6d3d1';
        c.lineWidth = 1.6;
        c.beginPath();
        const topCoil = boxY + 8;
        const botCoil = boxY + 26 - lift * 0.45;
        for (let s = 0; s <= 4; s++) {
          const sy = topCoil + ((botCoil - topCoil) * s) / 4;
          const sx = pxPin + (s % 2 === 0 ? -4 : 4);
          if (s === 0) c.moveTo(pxPin, topCoil);
          else c.lineTo(sx, sy);
        }
        c.stroke();

        c.fillStyle = i < unlocked ? '#6ee7b7' : isCurrent ? '#fde047' : '#d97706';
        c.beginPath();
        c.roundRect(pxPin - 6, boxY + 27 - lift, 12, 26, 3);
        c.fill();
      }

      // Tension Wrench at keyhole base + Animated Lockpick Arm
      const activePinIdx = Math.min(targetLocks - 1, unlocked);
      const targetPinX = boxX + 26 + activePinIdx * 28;
      const pickTipY = shearY + 22 - pickSpring * 16;

      c.save();
      // Bottom tension wrench flexing on pick
      c.strokeStyle = '#fbbf24';
      c.lineWidth = 4;
      c.lineCap = 'round';
      c.beginPath();
      c.moveTo(boxX + boxW - 12, shearY + 38 + pickSpring * 3);
      c.lineTo(boxX + boxW + 24, shearY + 42 + pickSpring * 5);
      c.stroke();

      // Pick shaft & tip
      c.strokeStyle = '#e7e5e4';
      c.lineWidth = 3.5;
      c.beginPath();
      c.moveTo(boxX - 24, shearY + 26);
      c.lineTo(targetPinX - 10, shearY + 26);
      c.lineTo(targetPinX, pickTipY);
      c.stroke();
      c.fillStyle = '#d97706';
      c.beginPath();
      c.roundRect(boxX - 58, shearY + 20, 36, 12, 5);
      c.fill();
      c.restore();

      // Lower Rotary Dial Ring
      if (pulse > 0) {
        c.strokeStyle = `rgba(251, 191, 36, ${(pulse * 0.45).toFixed(2)})`;
        c.lineWidth = 8;
        c.beginPath();
        c.arc(cx, cy, ringR + (1 - pulse) * 24, 0, Math.PI * 2);
        c.stroke();
      }

      // Outer brass dial bevel + degree ticks
      c.strokeStyle = 'rgba(251, 191, 36, 0.28)';
      c.lineWidth = 2;
      c.beginPath();
      c.arc(cx, cy, ringR + 17, 0, Math.PI * 2);
      c.stroke();
      for (let t = 0; t < 24; t++) {
        const a = (t / 24) * Math.PI * 2;
        const inner = ringR + (t % 3 === 0 ? 10 : 12);
        const outer = ringR + 17;
        c.beginPath();
        c.moveTo(cx + Math.cos(a) * inner, cy + Math.sin(a) * inner);
        c.lineTo(cx + Math.cos(a) * outer, cy + Math.sin(a) * outer);
        c.stroke();
      }

      c.strokeStyle = '#382428';
      c.lineWidth = 26;
      c.beginPath();
      c.arc(cx, cy, ringR, 0, Math.PI * 2);
      c.stroke();

      c.strokeStyle = '#fbbf24';
      c.lineWidth = 22;
      c.beginPath();
      c.arc(cx, cy, ringR, targetAngle - zoneWidth / 2, targetAngle + zoneWidth / 2);
      c.stroke();

      // Ornate central keyhole escutcheon plate behind avatar
      c.fillStyle = '#422a24';
      c.strokeStyle = '#d97706';
      c.lineWidth = 2.5;
      c.beginPath();
      c.arc(cx, cy, 40, 0, Math.PI * 2);
      c.fill();
      c.stroke();

      const tx = cx + Math.cos(targetAngle) * ringR;
      const ty = cy + Math.sin(targetAngle) * ringR;
      drawStarShape(c, tx, ty, 9, '#fef08a');

      const nx = cx + Math.cos(pointerAngle) * ringR;
      const ny = cy + Math.sin(pointerAngle) * ringR;
      c.strokeStyle = '#fb7185';
      c.lineWidth = 7;
      c.lineCap = 'round';
      c.beginPath();
      c.moveTo(
        cx + Math.cos(pointerAngle) * (ringR - 20),
        cy + Math.sin(pointerAngle) * (ringR - 20)
      );
      c.lineTo(
        cx + Math.cos(pointerAngle) * (ringR + 20),
        cy + Math.sin(pointerAngle) * (ringR + 20)
      );
      c.stroke();

      renderWeaponCombat(c, weaponCombat, elapsed);
      drawPlayerAvatarOnCanvas(c, cx, cy, 30, g.profile);
      c.fillStyle = '#fffbeb';
      c.font = 'bold 13px Manrope, sans-serif';
      c.textAlign = 'center';
      c.fillText(`${targetLocks - unlocked}`, nx, ny - 22);
    },
  };
}

// 19. CITADEL GATE SIEGE (Stage 1 & 2: enemies stay passive until shot, Stage 2 knights charge immediately once weak pigs die; Stage 3: Giant Sorcerer Magic Pig Boss)
export function createCitadelAssaultGame(ctx: MiniGameContext): MiniGameInstance {
  const worldW = 940;
  const worldH = 680;
  let stage: 1 | 2 | 3 = 1;
  let stageTransitionTimer = 0;
  let bossIntroTimer = 0;
  let wallAggro = false;
  let gateHp = 34;
  let gateMaxHp = 34;
  let gateFlash = 0;

  let px = worldW * 0.5;
  let py = 540;
  const cam = createCamera(
    worldW,
    worldH,
    ctx.width,
    ctx.height,
    px - ctx.width * 0.5,
    25
  );
  let fireCd = 0;
  const maxLives = 7;
  let lives = maxLives;
  let invuln = 0;
  let elapsed = 0;
  let walkPhase = 0;
  let isMoving = false;
  let nextTargetId = 1;
  let done = false;

  const weaponCombat = createWeaponCombat();
  const gateY = 132;

  interface WallPig {
    x: number;
    y: number;
    hp: number;
    pullTimer: number;
    pullProgress: number;
    nextHuge: boolean;
  }
  interface CourtyardFrontPig {
    id: number;
    x: number;
    y: number;
    hp: number;
    maxHp: number;
    aggro: boolean;
    armedSword: boolean;
    arrowTimer: number;
    slashCd: number;
    hitFlash: number;
    drawCueTimer: number;
  }
  interface ThrownCrate {
    id: number;
    x: number;
    y: number;
    vx: number;
    vy: number;
    huge: boolean;
    rot: number;
    destroyed?: boolean;
  }
  interface SlowArrow {
    x: number;
    y: number;
    vx: number;
    vy: number;
  }
  interface FallingPig {
    x: number;
    y: number;
    vy: number;
    rot: number;
    pose: 'wall' | 'hindlegs';
  }

  interface GuardPig {
    id: number;
    x: number;
    y: number;
    vx: number;
    hp: number;
    maxHp: number;
    hitFlash: number;
    shootTimer: number;
    chieftain: boolean;
    agro: boolean;
    wakeCueTimer: number;
  }
  interface SwordPig {
    id: number;
    x: number;
    y: number;
    hp: number;
    maxHp: number;
    active: boolean;
    hitFlash: number;
    slashCd: number;
  }
  interface EnemyPoopOrb {
    x: number;
    y: number;
    vx: number;
    vy: number;
    r: number;
    color: string;
  }
  interface MagicRune {
    x: number;
    y: number;
    timer: number;
    maxTimer: number;
  }

  // Stage 3 Mini-Boss: Giant Sorcerer Pig Boss ("Дитё Мыши") with Magic Spells
  const miniBossMaxHp = 135;
  let miniBossHp = 135;
  let mbX = worldW * 0.5;
  let mbY = 210;
  let mbVx = 88;
  let mbFlash = 0;
  let grounded = false;
  let mbState: 'fly' | 'red_warn' | 'red_dash' = 'fly';
  let mbTimer = 1.45;
  let mbSpellStep = 0;
  let mbCastTimer = 0;
  let dashStartX = mbX;
  let dashStartY = mbY;
  let dashTargetX = px;
  let dashTargetY = py;
  let stage3HealTimer = 11.0;

  interface CitadelStar {
    x: number;
    y: number;
    life: number;
  }
  interface CitadelHealHeart {
    x: number;
    y: number;
    life: number;
  }

  const wallPigs: WallPig[] = [
    { x: worldW * 0.25, y: 96, hp: 5, pullTimer: 1.8, pullProgress: 0, nextHuge: false },
    { x: worldW * 0.5, y: 96, hp: 5, pullTimer: 2.6, pullProgress: 0, nextHuge: true },
    { x: worldW * 0.75, y: 96, hp: 5, pullTimer: 3.4, pullProgress: 0, nextHuge: false },
  ];
  // Passive until shot by the player!
  const frontPigs: CourtyardFrontPig[] = [
    { id: nextTargetId++, x: 150, y: 245, hp: 4, maxHp: 4, aggro: true, armedSword: true, arrowTimer: 2.2, slashCd: 0, hitFlash: 0, drawCueTimer: 0 },
    { id: nextTargetId++, x: 320, y: 225, hp: 4, maxHp: 4, aggro: true, armedSword: true, arrowTimer: 2.8, slashCd: 0, hitFlash: 0, drawCueTimer: 0 },
    { id: nextTargetId++, x: 540, y: 225, hp: 4, maxHp: 4, aggro: true, armedSword: true, arrowTimer: 2.5, slashCd: 0, hitFlash: 0, drawCueTimer: 0 },
    { id: nextTargetId++, x: 710, y: 245, hp: 4, maxHp: 4, aggro: true, armedSword: true, arrowTimer: 3.1, slashCd: 0, hitFlash: 0, drawCueTimer: 0 },
  ];
  const crates: ThrownCrate[] = [];
  const arrows: SlowArrow[] = [];
  const fallingPigs: FallingPig[] = [];

  const guardPigs: GuardPig[] = [];
  const swordPigs: SwordPig[] = [];
  const enemyOrbs: EnemyPoopOrb[] = [];
  const magicRunes: MagicRune[] = [];
  const stars: CitadelStar[] = [];
  const healHearts: CitadelHealHeart[] = [];

  function spawnHealHeart(hx: number, hy: number) {
    if (lives >= maxLives || healHearts.length >= 2) return;
    healHearts.push({
      x: Math.max(70, Math.min(worldW - 70, hx)),
      y: Math.max(220, Math.min(worldH - 70, hy)),
      life: 16,
    });
  }

  function enterStage2() {
    stage = 2;
    gateHp = 38;
    gateMaxHp = 38;
    crates.length = 0;
    arrows.length = 0;
    frontPigs.length = 0;
    enemyOrbs.length = 0;
    magicRunes.length = 0;
    // Armored knights stand guard until shot OR until all weak sword pigs die!
    guardPigs.push(
      { id: nextTargetId++, x: worldW * 0.2, y: gateY + 26, vx: 0, hp: 8, maxHp: 8, hitFlash: 0, shootTimer: 1.6, chieftain: false, agro: false, wakeCueTimer: 0 },
      { id: nextTargetId++, x: worldW * 0.37, y: gateY + 24, vx: 0, hp: 11, maxHp: 11, hitFlash: 0, shootTimer: 1.8, chieftain: true, agro: false, wakeCueTimer: 0 },
      { id: nextTargetId++, x: worldW * 0.63, y: gateY + 24, vx: 0, hp: 11, maxHp: 11, hitFlash: 0, shootTimer: 2.0, chieftain: true, agro: false, wakeCueTimer: 0 },
      { id: nextTargetId++, x: worldW * 0.8, y: gateY + 26, vx: 0, hp: 8, maxHp: 8, hitFlash: 0, shootTimer: 2.2, chieftain: false, agro: false, wakeCueTimer: 0 }
    );
    // Weak pigs attack immediately!
    swordPigs.push(
      { id: nextTargetId++, x: 145, y: 315, hp: 4, maxHp: 4, active: true, hitFlash: 0, slashCd: 0 },
      { id: nextTargetId++, x: 315, y: 280, hp: 4, maxHp: 4, active: true, hitFlash: 0, slashCd: 0 },
      { id: nextTargetId++, x: worldW - 315, y: 280, hp: 4, maxHp: 4, active: true, hitFlash: 0, slashCd: 0 },
      { id: nextTargetId++, x: worldW - 145, y: 315, hp: 4, maxHp: 4, active: true, hitFlash: 0, slashCd: 0 }
    );
    stars.push(
      { x: worldW * 0.35, y: 400, life: 14 },
      { x: worldW * 0.65, y: 400, life: 14 }
    );
    spawnHealHeart(worldW * 0.5, 455);
    sfx.pigOink();
  }

  function enterStage3() {
    stage = 3;
    crates.length = 0;
    arrows.length = 0;
    guardPigs.length = 0;
    swordPigs.length = 0;
    enemyOrbs.length = 0;
    magicRunes.length = 0;
    miniBossHp = miniBossMaxHp;
    mbX = worldW * 0.5;
    mbY = 210;
    grounded = false;
    mbState = 'fly';
    mbTimer = 1.45;
    mbSpellStep = 0;
    mbCastTimer = 0;
    stage3HealTimer = 11.0;
    bossIntroTimer = 1.95;
    sfx.bossWarning();
    stars.push({ x: worldW * 0.5, y: worldH * 0.55, life: 14 });
    spawnHealHeart(worldW * 0.5, 470);
  }

  return {
    update(dt, input, g) {
      if (done) return;
      elapsed += dt;
      invuln = Math.max(0, invuln - dt);
      fireCd = Math.max(0, fireCd - dt);
      gateFlash = Math.max(0, gateFlash - dt);
      mbFlash = Math.max(0, mbFlash - dt);
      bossIntroTimer = Math.max(0, bossIntroTimer - dt);

      if (stageTransitionTimer > 0) {
        stageTransitionTimer = Math.max(0, stageTransitionTimer - dt);
        for (const fp of fallingPigs) {
          fp.vy += 420 * dt;
          fp.y += fp.vy * dt;
          fp.rot += dt * 7;
        }
        updateCamera(cam, px, (py * 0.44 + gateY * 0.56) - 25, dt, 8.5);
        if (stageTransitionTimer <= 0) {
          fallingPigs.length = 0;
          enterStage2();
        }
        return;
      }

      isMoving = false;
      const ptr = toWorldCoords(cam, input.pointerX, input.pointerY);
      const move = getMoveAxis(input);
      if (Math.hypot(move.x, move.y) > 0.05) {
        px += move.x * 345 * dt;
        py += move.y * 320 * dt;
        isMoving = true;
      } else if (input.pointerDown) {
        const dx = ptr.x - px;
        const dy = ptr.y - py;
        const d = Math.hypot(dx, dy);
        if (d > 6) {
          const step = Math.min(d, 345 * dt);
          px += (dx / d) * step;
          py += (dy / d) * step;
          isMoving = true;
        }
      }
      if (isMoving) walkPhase += dt;
      px = Math.max(46, Math.min(worldW - 46, px));
      py = Math.max(stage === 3 ? 175 : 172, Math.min(worldH - 42, py));
      const camFocusY = stage === 3 ? mbY : gateY;
      updateCamera(cam, px, (py * 0.44 + camFocusY * 0.56) - 25, dt, 8.5);

      const camParticles: MiniGameContext['particles'] = {
        emit(wx, wy, count, color, speed, life, size) {
          g.particles.emit(wx - cam.x, wy - cam.y, count, color, speed, life, size);
        },
        burst(wx, wy, color, count, speed, size) {
          g.particles.burst(wx - cam.x, wy - cam.y, color, count, speed, size);
        },
        spawn(wx, wy, vx, vy, color, size, life, gravity) {
          g.particles.spawn(wx - cam.x, wy - cam.y, vx, vy, color, size, life, gravity);
        },
      } as MiniGameContext['particles'];

      // Build unified WeaponTarget list per stage
      const targets: WeaponTarget[] = [];
      if (stage === 1) {
        for (const fp of frontPigs) {
          targets.push({
            id: fp.id,
            x: fp.x,
            y: fp.y,
            r: 22,
            onHit(dmg, hx, hy) {
              fp.hp -= dmg * 1.65;
              fp.hitFlash = 0.14;
              if (!fp.aggro) {
                fp.aggro = true;
                fp.armedSword = true;
                fp.drawCueTimer = 1.1;
                sfx.pigOink();
              }
              wallAggro = true;
              camParticles.burst(hx, hy, '#f9a8d4', 7);
            },
          });
        }
        for (const cr of crates) {
          if (!cr.huge && !cr.destroyed) {
            targets.push({
              id: cr.id,
              x: cr.x,
              y: cr.y,
              r: 22,
              onHit() {
                cr.destroyed = true;
                camParticles.burst(cr.x, cr.y, '#d97706', 10);
              },
            });
          }
        }
        targets.push({
          id: 9001,
          x: worldW * 0.5,
          y: gateY,
          r: 86,
          onHit(dmg, hx) {
            if (gateHp <= 0) return;
            gateHp = Math.max(0, gateHp - dmg * 2.4);
            gateFlash = 0.14;
            wallAggro = true;
            camParticles.burst(hx, gateY, '#fbbf24', 10);
          },
        });
      } else if (stage === 2) {
        for (const gp of guardPigs) {
          targets.push({
            id: gp.id,
            x: gp.x,
            y: gp.y,
            r: gp.chieftain ? 32 : 24,
            onHit(dmg, hx, hy) {
              gp.hp -= dmg * 1.4;
              gp.hitFlash = 0.14;
              if (!gp.agro) {
                gp.agro = true;
                gp.wakeCueTimer = 1.1;
                sfx.pigOink();
              }
              camParticles.burst(hx, hy, '#a16207', 7);
            },
          });
        }
        for (const sp of swordPigs) {
          targets.push({
            id: sp.id,
            x: sp.x,
            y: sp.y,
            r: 20,
            onHit(dmg, hx, hy) {
              sp.hp -= dmg * 1.6;
              sp.hitFlash = 0.14;
              sp.active = true;
              camParticles.burst(hx, hy, '#a16207', 6);
            },
          });
        }
        if (guardPigs.length === 0 && swordPigs.length === 0) {
          targets.push({
            id: 9002,
            x: worldW * 0.5,
            y: gateY,
            r: 86,
            onHit(dmg, hx) {
              if (gateHp <= 0) return;
              gateHp = Math.max(0, gateHp - dmg * 2.5);
              gateFlash = 0.14;
              camParticles.burst(hx, gateY, '#fbbf24', 10);
            },
          });
        }
      } else {
        targets.push({
          id: 9003,
          x: mbX,
          y: mbY,
          r: 56,
          onHit(dmg, hx, hy) {
            miniBossHp = Math.max(0, miniBossHp - dmg * 3.2);
            mbFlash = 0.14;
            camParticles.burst(hx, hy, '#fde047', 10);
          },
        });
      }

      syncCombatAssistants(
        weaponCombat,
        { ...g, particles: camParticles },
        px,
        py,
        dt,
        targets,
        () => {
          lives = Math.min(maxLives, lives + 1);
        }
      );

      if ((isActionPressed(input) || isActionHeld(input)) && fireCd <= 0) {
        let tx = worldW * 0.5;
        let ty = gateY;
        if (stage === 1) {
          if (frontPigs.length > 0) {
            const nearest = frontPigs.reduce((best, fp) =>
              Math.hypot(fp.x - px, fp.y - py) < Math.hypot(best.x - px, best.y - py) ? fp : best
            );
            tx = nearest.x;
            ty = nearest.y;
          }
        } else if (stage === 2) {
          const rushers = swordPigs;
          const agros = guardPigs.filter((gp) => gp.agro);
          if (rushers.length > 0 && (agros.length === 0 || Math.hypot(rushers[0].x - px, rushers[0].y - py) < 230)) {
            const nearest = rushers.reduce((best, sp) =>
              Math.hypot(sp.x - px, sp.y - py) < Math.hypot(best.x - px, best.y - py) ? sp : best
            );
            tx = nearest.x;
            ty = nearest.y;
          } else if (guardPigs.length > 0) {
            const nearest = guardPigs.reduce((best, gp) =>
              Math.hypot(gp.x - px, gp.y - py) < Math.hypot(best.x - px, best.y - py) ? gp : best
            );
            tx = nearest.x;
            ty = nearest.y;
          }
        } else if (stage === 3) {
          tx = mbX;
          ty = mbY;
        }
        const used = fireEquippedWeapon(
          weaponCombat,
          g,
          px,
          py - 14,
          tx - px,
          ty - py,
          targets,
          { beamLength: 880 }
        );
        fireCd = getWeaponFireCooldown(used);
      }

      // Stage-specific AI
      if (stage === 1) {
        if (wallAggro) {
          for (const wp of wallPigs) {
            wp.pullTimer -= dt;
            if (wp.pullTimer <= 0.65 && wp.pullTimer > 0) {
              wp.pullProgress = Math.min(1, (0.65 - wp.pullTimer) / 0.65);
            } else {
              wp.pullProgress = 0;
            }
            if (wp.pullTimer <= 0) {
              wp.pullTimer = 2.9 + Math.random() * 1.0;
              const ang = Math.atan2(py - wp.y, px - wp.x);
              const spd = wp.nextHuge ? 135 : 168;
              crates.push({
                id: nextTargetId++,
                x: wp.x,
                y: wp.y + 18,
                vx: Math.cos(ang) * spd,
                vy: Math.sin(ang) * spd,
                huge: wp.nextHuge,
                rot: 0,
              });
              wp.nextHuge = !wp.nextHuge;
              sfx.pigOink();
            }
          }
        }
        // Courtyard pigs remain calm until player shoots them!
        for (const fp of frontPigs) {
          fp.hitFlash = Math.max(0, fp.hitFlash - dt);
          fp.slashCd = Math.max(0, fp.slashCd - dt);
          fp.drawCueTimer = Math.max(0, fp.drawCueTimer - dt);
          if (!fp.aggro) continue;
          const distToPlayer = Math.hypot(px - fp.x, py - fp.y);

          if (fp.armedSword) {
            const ang = Math.atan2(py - fp.y, px - fp.x);
            fp.x += Math.cos(ang) * 98 * dt;
            fp.y += Math.sin(ang) * 98 * dt;
            fp.x = Math.max(54, Math.min(worldW - 54, fp.x));
            fp.y = Math.max(gateY + 28, Math.min(worldH - 48, fp.y));
            if (distToPlayer < 30 && fp.slashCd <= 0) {
              fp.slashCd = 1.25;
              sfx.slice();
              if (invuln <= 0) {
                if (!g.tryAbsorbArmorHit?.()) {
                  lives--;
                  sfx.hit();
                }
                invuln = 1.65;
                g.shake.add(0.42);
                camParticles.burst(px, py, '#fb7185', 14);
              }
            }
          }
          fp.arrowTimer -= dt;
          if (fp.arrowTimer <= 0) {
            fp.arrowTimer = 3.4;
            const ang = Math.atan2(py - fp.y, px - fp.x);
            arrows.push({
              x: fp.x,
              y: fp.y,
              vx: Math.cos(ang) * 135,
              vy: Math.sin(ang) * 135,
            });
          }
        }
      } else if (stage === 2) {
        // Knights (armored pigs) immediately engage once ALL weak sword pigs die OR when shot!
        for (const gp of guardPigs) {
          gp.hitFlash = Math.max(0, gp.hitFlash - dt);
          gp.wakeCueTimer = Math.max(0, gp.wakeCueTimer - dt);
          if (swordPigs.length === 0 && !gp.agro) {
            gp.agro = true;
            gp.wakeCueTimer = 1.25;
            sfx.pigOink();
            camParticles.burst(gp.x, gp.y, '#fbbf24', 12);
          }

          if (gp.agro) {
            const ang = Math.atan2(py - gp.y, px - gp.x);
            const moveSpd = gp.chieftain ? 62 : 74;
            gp.x += Math.cos(ang) * moveSpd * dt;
            gp.y += Math.sin(ang) * moveSpd * dt;
            gp.x = Math.max(58, Math.min(worldW - 58, gp.x));
            gp.y = Math.max(gateY + 24, Math.min(worldH - 48, gp.y));

            if (invuln <= 0 && Math.hypot(gp.x - px, gp.y - py) < (gp.chieftain ? 32 : 25)) {
              if (!g.tryAbsorbArmorHit?.()) {
                lives--;
                sfx.hit();
              }
              invuln = 1.65;
              g.shake.add(0.45);
              camParticles.burst(px, py, '#fb7185', 14);
            }

            gp.shootTimer -= dt;
            if (gp.shootTimer <= 0) {
              gp.shootTimer = gp.chieftain ? 2.6 : 2.3;
              if (gp.chieftain) {
                for (const off of [-0.14, 0.14]) {
                  enemyOrbs.push({
                    x: gp.x,
                    y: gp.y + 12,
                    vx: Math.cos(ang + off) * 165,
                    vy: Math.sin(ang + off) * 165,
                    r: 10,
                    color: 'poop',
                  });
                }
              } else {
                enemyOrbs.push({
                  x: gp.x,
                  y: gp.y + 12,
                  vx: Math.cos(ang) * 165,
                  vy: Math.sin(ang) * 165,
                  r: 10,
                  color: 'poop',
                });
              }
              sfx.pigOink();
            }
          }
        }

        // Weak sword pigs wait until player shoots them!
        for (const sp of swordPigs) {
          sp.hitFlash = Math.max(0, sp.hitFlash - dt);
          sp.slashCd = Math.max(0, sp.slashCd - dt);
          if (sp.active) {
            const ang = Math.atan2(py - sp.y, px - sp.x);
            sp.x += Math.cos(ang) * 100 * dt;
            sp.y += Math.sin(ang) * 100 * dt;
            if (Math.hypot(sp.x - px, sp.y - py) < 26 && sp.slashCd <= 0) {
              sp.slashCd = 1.25;
              sfx.slice();
              if (invuln <= 0) {
                if (!g.tryAbsorbArmorHit?.()) {
                  lives--;
                  sfx.hit();
                }
                invuln = 1.65;
                g.shake.add(0.45);
                camParticles.burst(px, py, '#fb7185', 14);
              }
            }
          }
        }
      } else {
        // Stage 3 Mini-Boss: Giant Sorcerer Pig Boss ("Дитё Мыши") with Magic Spells
        mbCastTimer = Math.max(0, mbCastTimer - dt);
        mbTimer -= dt;
        stage3HealTimer -= dt;
        if (stage3HealTimer <= 0) {
          stage3HealTimer = 12.0;
          spawnHealHeart(worldW * (0.28 + Math.random() * 0.44), 390 + Math.random() * 140);
        }

        // Delayed detonating magic floor runes
        for (let rIdx = magicRunes.length - 1; rIdx >= 0; rIdx--) {
          const mr = magicRunes[rIdx];
          mr.timer -= dt;
          if (mr.timer <= 0) {
            sfx.explosion();
            g.shake.add(0.34);
            camParticles.burst(mr.x, mr.y, '#c084fc', 18);
            for (let k = 0; k < 4; k++) {
              const a = (k * Math.PI * 2) / 4;
              enemyOrbs.push({
                x: mr.x,
                y: mr.y,
                vx: Math.cos(a) * 145,
                vy: Math.sin(a) * 145,
                r: 8,
                color: '#e879f9',
              });
            }
            if (invuln <= 0 && Math.hypot(px - mr.x, py - mr.y) < 42) {
              if (!g.tryAbsorbArmorHit?.()) {
                lives--;
                sfx.hit();
              }
              invuln = 1.65;
              camParticles.burst(px, py, '#fb7185', 14);
            }
            magicRunes.splice(rIdx, 1);
          }
        }

        if (!grounded || mbState === 'fly') {
          mbX += mbVx * dt;
          if (mbX < 104) {
            mbX = 104;
            mbVx = Math.abs(mbVx);
          } else if (mbX > worldW - 104) {
            mbX = worldW - 104;
            mbVx = -Math.abs(mbVx);
          }
          mbY = 205 + Math.sin(elapsed * 3.5) * 16;

          if (mbTimer <= 0) {
            const spell = mbSpellStep % (grounded ? 5 : 4);
            mbSpellStep++;
            mbCastTimer = 0.55;
            if (spell === 0) {
              // Arcane 5-orb sweep
              for (let k = -2; k <= 2; k++) {
                const ang = Math.PI * 0.5 + k * 0.28;
                enemyOrbs.push({
                  x: mbX,
                  y: mbY + 24,
                  vx: Math.cos(ang) * 175,
                  vy: Math.sin(ang) * 175,
                  r: k === 0 ? 11 : 8.5,
                  color: k === 0 ? '#f43f5e' : '#c084fc',
                });
              }
              mbTimer = 1.55;
              sfx.laser();
            } else if (spell === 1) {
              // 2 Delayed Magic Floor Runes
              for (let d = 0; d < 2; d++) {
                const tx = d === 0 ? px : Math.max(95, Math.min(worldW - 95, px + (px < worldW * 0.5 ? 120 : -120)));
                const ty = d === 0 ? py : Math.max(245, Math.min(worldH - 80, py + (Math.random() - 0.5) * 70));
                magicRunes.push({ x: tx, y: ty, timer: 1.35, maxTimer: 1.35 });
              }
              mbTimer = 1.65;
              sfx.megaLaser();
            } else if (spell === 2) {
              // Arcane Ring (8 orbs) + 1 aimed shot
              for (let k = 0; k < 8; k++) {
                const ang = (k / 8) * Math.PI * 2 + elapsed * 1.1;
                enemyOrbs.push({
                  x: mbX,
                  y: mbY,
                  vx: Math.cos(ang) * 155,
                  vy: Math.sin(ang) * 155,
                  r: 8.5,
                  color: k % 2 === 0 ? '#e879f9' : '#fb7185',
                });
              }
              const aim = Math.atan2(py - mbY, px - mbX);
              enemyOrbs.push({
                x: mbX,
                y: mbY + 18,
                vx: Math.cos(aim) * 205,
                vy: Math.sin(aim) * 205,
                r: 8.5,
                color: '#fde047',
              });
              mbTimer = 1.6;
              sfx.laser();
            } else if (spell === 3) {
              // 3 aimed purple comets
              const aim = Math.atan2(py - mbY, px - mbX);
              for (let k = -1; k <= 1; k++) {
                enemyOrbs.push({
                  x: mbX,
                  y: mbY + 20,
                  vx: Math.cos(aim + k * 0.16) * 210,
                  vy: Math.sin(aim + k * 0.16) * 210,
                  r: 9.5,
                  color: '#fb7185',
                });
              }
              mbTimer = 1.45;
              sfx.throwKnife();
            } else {
              // Single Telegraphed Sorcerer Dash
              mbState = 'red_warn';
              mbTimer = 0.95;
              dashStartX = mbX;
              dashStartY = mbY;
              dashTargetX = Math.max(82, Math.min(worldW - 82, px));
              dashTargetY = Math.max(210, Math.min(worldH - 76, py));
              sfx.pigOink();
            }
          }
        } else if (mbState === 'red_warn') {
          if (mbTimer <= 0) {
            mbState = 'red_dash';
            mbTimer = 0.5;
            sfx.slice();
          }
        } else if (mbState === 'red_dash') {
          const t = 1 - Math.max(0, mbTimer) / 0.5;
          mbX = dashStartX + (dashTargetX - dashStartX) * t;
          mbY = dashStartY + (dashTargetY - dashStartY) * t;
          if (invuln <= 0 && Math.hypot(px - mbX, py - mbY) < 36) {
            if (!g.tryAbsorbArmorHit?.()) {
              lives--;
              sfx.hit();
            }
            invuln = 1.65;
            g.shake.add(0.45);
            camParticles.burst(px, py, '#ef4444', 14);
          }
          if (mbTimer <= 0) {
            magicRunes.push({ x: mbX, y: mbY, timer: 1.15, maxTimer: 1.15 });
            mbState = 'fly';
            mbTimer = 1.4;
          }
        }
      }

      // Unified weapon projectiles update
      updateWeaponCombat(weaponCombat, dt, worldW, worldH, targets, camParticles, g.shake);

      // Handle wall-line projectile impacts for Stage 1 & unlocked Gate 2
      if (stage === 1 || (stage === 2 && guardPigs.length === 0 && swordPigs.length === 0)) {
        for (let i = weaponCombat.projectiles.length - 1; i >= 0; i--) {
          const p = weaponCombat.projectiles[i];
          if (p.y <= gateY + 12) {
            if (!p.hitIds.has(9001) && !p.hitIds.has(9002)) {
              gateHp = Math.max(0, gateHp - p.dmg * 2.4);
              gateFlash = 0.14;
              camParticles.burst(p.x, gateY, '#fbbf24', 8);
            }
            weaponCombat.projectiles.splice(i, 1);
          }
        }
      }

      // Cleanup destroyed crates & dead pigs
      for (let j = crates.length - 1; j >= 0; j--) {
        if (crates[j].destroyed) crates.splice(j, 1);
      }
      for (let j = frontPigs.length - 1; j >= 0; j--) {
        if (frontPigs[j].hp <= 0) {
          camParticles.burst(frontPigs[j].x, frontPigs[j].y, '#f472b6', 14);
          sfx.explosion();
          frontPigs.splice(j, 1);
        }
      }
      for (let j = guardPigs.length - 1; j >= 0; j--) {
        if (guardPigs[j].hp <= 0) {
          camParticles.burst(guardPigs[j].x, guardPigs[j].y, '#f472b6', 16);
          stars.push({ x: guardPigs[j].x, y: guardPigs[j].y, life: 12 });
          guardPigs.splice(j, 1);
        }
      }
      for (let j = swordPigs.length - 1; j >= 0; j--) {
        if (swordPigs[j].hp <= 0) {
          camParticles.burst(swordPigs[j].x, swordPigs[j].y, '#f472b6', 14);
          swordPigs.splice(j, 1);
        }
      }

      // Stage transitions & Stage 3 boss thresholds
      if (stage === 1 && gateHp <= 0) {
        sfx.explosion();
        sfx.fallScream();
        g.shake.add(0.55);
        for (const wp of wallPigs) {
          fallingPigs.push({ x: wp.x, y: wp.y, vy: -90, rot: 0, pose: 'wall' });
        }
        for (const fp of frontPigs) {
          fallingPigs.push({ x: fp.x, y: fp.y, vy: -70, rot: 0, pose: 'hindlegs' });
        }
        stageTransitionTimer = 1.05;
      } else if (stage === 2 && guardPigs.length === 0 && swordPigs.length === 0 && gateHp <= 0) {
        sfx.explosion();
        g.shake.add(0.55);
        enterStage3();
      } else if (stage === 3) {
        if (!grounded && miniBossHp <= miniBossMaxHp * 0.5) {
          grounded = true;
          mbState = 'fly';
          mbTimer = 0.85;
          sfx.skullBreak();
          g.shake.add(0.55);
          camParticles.burst(mbX, mbY, '#e879f9', 24);
          camParticles.burst(mbX, mbY, '#ef4444', 18);
          spawnHealHeart(worldW * 0.5, 470);
        }
        if (miniBossHp <= 0) {
          done = true;
          sfx.explosion();
          g.callbacks.onWin(2600 + lives * 220);
          return;
        }
      }

      // Enemy Projectiles update
      for (let i = crates.length - 1; i >= 0; i--) {
        const cr = crates[i];
        cr.x += cr.vx * dt;
        cr.y += cr.vy * dt;
        cr.rot += dt * (cr.huge ? 2.5 : 5);
        if (invuln <= 0 && Math.hypot(cr.x - px, cr.y - py) < (cr.huge ? 32 : 21)) {
          if (!g.tryAbsorbArmorHit?.()) {
            lives--;
            sfx.hit();
          }
          invuln = 1.65;
          g.shake.add(0.45);
          crates.splice(i, 1);
          continue;
        }
        if (cr.y > worldH + 30 || cr.x < -30 || cr.x > worldW + 30) crates.splice(i, 1);
      }

      for (let i = arrows.length - 1; i >= 0; i--) {
        const ar = arrows[i];
        ar.x += ar.vx * dt;
        ar.y += ar.vy * dt;
        if (invuln <= 0 && Math.hypot(ar.x - px, ar.y - py) < 17) {
          if (!g.tryAbsorbArmorHit?.()) {
            lives--;
            sfx.hit();
          }
          invuln = 1.65;
          g.shake.add(0.4);
          arrows.splice(i, 1);
          continue;
        }
        if (ar.y > worldH + 20 || ar.x < -20 || ar.x > worldW + 20) arrows.splice(i, 1);
      }

      for (let i = enemyOrbs.length - 1; i >= 0; i--) {
        const eo = enemyOrbs[i];
        eo.x += eo.vx * dt;
        eo.y += eo.vy * dt;
        if (invuln <= 0 && Math.hypot(eo.x - px, eo.y - py) < eo.r + 12) {
          if (!g.tryAbsorbArmorHit?.()) {
            lives--;
            sfx.hit();
          }
          invuln = 1.65;
          g.shake.add(0.42);
          enemyOrbs.splice(i, 1);
          continue;
        }
        if (eo.y > worldH + 25 || eo.x < -25 || eo.x > worldW + 25 || eo.y < -25) {
          enemyOrbs.splice(i, 1);
        }
      }

      for (let i = stars.length - 1; i >= 0; i--) {
        stars[i].life -= dt;
        if (Math.hypot(stars[i].x - px, stars[i].y - py) < 28) {
          g.callbacks.onStarPickup?.(1);
          sfx.starCollect();
          camParticles.burst(stars[i].x, stars[i].y, '#fde047', 12);
          stars.splice(i, 1);
          continue;
        }
        if (stars[i].life <= 0) stars.splice(i, 1);
      }

      for (let i = healHearts.length - 1; i >= 0; i--) {
        const hh = healHearts[i];
        hh.life -= dt;
        if (Math.hypot(hh.x - px, hh.y - py) < 32) {
          lives = Math.min(maxLives, lives + 1);
          sfx.heal();
          camParticles.burst(hh.x, hh.y, '#4ade80', 14);
          healHearts.splice(i, 1);
          continue;
        }
        if (hh.life <= 0) healHearts.splice(i, 1);
      }

      if (lives <= 0) {
        done = true;
        g.callbacks.onLose(stage * 450, 'Защита цитадели отбросила штурм');
        return;
      }

      const label =
        stage === 1
          ? frontPigs.length > 0
            ? `Этап 1/3 · Свиньи ${frontPigs.length} · Ворота ${Math.ceil(gateHp)}`
            : `Этап 1/3 · Ворота ${Math.ceil(gateHp)}`
          : stage === 2
          ? guardPigs.length + swordPigs.length > 0
            ? `Этап 2/3 · Свиньи ${guardPigs.length + swordPigs.length}`
            : `Этап 2/3 · Ворота ${Math.ceil(gateHp)}`
          : `Свинья-Маг ${Math.round((miniBossHp / miniBossMaxHp) * 100)}%`;

      g.callbacks.onHudUpdate({
        score: stage,
        target: 3,
        progressLabel: label,
        hp: lives,
        maxHp: maxLives,
      });
    },
    render(c, g) {
      c.save();
      c.translate(-cam.x, -cam.y);

      // Detailed cobblestone courtyard / gothic throne hall floor
      drawCobblestoneFloor(c, worldW, worldH, gateY, {
        base: stage === 3 ? '#241017' : '#231717',
        tileA: stage === 3 ? 'rgba(244, 63, 94, 0.055)' : 'rgba(245, 200, 145, 0.055)',
        tileB: 'rgba(8, 4, 6, 0.25)',
        seam: 'rgba(214, 163, 107, 0.085)',
        seedOffset: stage * 5,
      });

      if (stage === 3) {
        c.fillStyle = '#6b1224';
        c.fillRect(worldW / 2 - 72, gateY, 144, worldH - gateY);
        c.strokeStyle = '#d4a359';
        c.lineWidth = 3;
        c.strokeRect(worldW / 2 - 72, gateY, 144, worldH - gateY);
      } else {
        // Siege pathway stones & flanking wooden barricades / barrels
        c.fillStyle = 'rgba(120, 53, 15, 0.24)';
        c.fillRect(worldW * 0.5 - 66, gateY, 132, worldH - gateY);
        c.strokeStyle = 'rgba(251, 191, 36, 0.16)';
        c.lineWidth = 2;
        c.strokeRect(worldW * 0.5 - 66, gateY, 132, worldH - gateY);

        for (const [bxBar, byBar] of [
          [56, 365],
          [worldW - 96, 365],
          [56, 515],
          [worldW - 96, 515],
        ]) {
          c.fillStyle = '#5c331d';
          c.strokeStyle = '#a16207';
          c.lineWidth = 2;
          c.beginPath();
          c.roundRect(bxBar, byBar, 40, 22, 5);
          c.fill();
          c.stroke();
        }
      }

      // Flanking stone bastion walls along edges
      c.fillStyle = '#332423';
      c.fillRect(0, gateY, 26, worldH - gateY);
      c.fillRect(worldW - 26, gateY, 26, worldH - gateY);

      // Upper fortress wall & battlements
      c.fillStyle = stage === 3 ? '#3b1520' : '#43302c';
      c.fillRect(0, 0, worldW, gateY);
      c.fillStyle = '#291b1a';
      c.fillRect(0, gateY - 12, worldW, 12);

      // Crimson fortress banners on wall
      for (const banX of [140, 265, worldW - 285, worldW - 160]) {
        c.fillStyle = '#7f1d1d';
        c.strokeStyle = '#d4a359';
        c.lineWidth = 1.6;
        c.beginPath();
        c.moveTo(banX, 24);
        c.lineTo(banX + 26, 24);
        c.lineTo(banX + 26, 86);
        c.lineTo(banX + 13, 74);
        c.lineTo(banX, 86);
        c.closePath();
        c.fill();
        c.stroke();
      }

      if (stage === 1) {
        c.fillStyle = '#684e43';
        for (let bx = 18; bx < worldW - 18; bx += 40) {
          c.fillRect(bx, gateY - 14, 24, 14);
        }
      }

      c.fillStyle =
        gateFlash > 0 ? '#fffbeb' : stage === 1 ? '#7c3211' : stage === 2 ? '#44403c' : '#9a3412';
      c.strokeStyle = '#fbbf24';
      c.lineWidth = 3;
      c.beginPath();
      c.roundRect(worldW / 2 - 96, 44, 192, gateY - 44, [26, 26, 4, 4]);
      c.fill();
      c.stroke();

      // Iron braziers lighting the gate and courtyard
      for (const [tx, ty] of [
        [worldW / 2 - 124, gateY - 10],
        [worldW / 2 + 124, gateY - 10],
        [44, 290],
        [worldW - 44, 290],
        [44, worldH - 64],
        [worldW - 44, worldH - 64],
      ]) {
        drawBrazier(c, tx, ty, elapsed);
      }

      if (stage < 3) {
        c.fillStyle = '#291716';
        c.fillRect(worldW / 2 - 76, gateY - 13, 152, 8);
        c.fillStyle = '#fb7185';
        c.fillRect(
          worldW / 2 - 76,
          gateY - 13,
          (152 * Math.max(0, gateHp)) / gateMaxHp,
          8
        );
      }

      for (const st of stars) {
        drawStarShape(c, st.x, st.y + Math.sin(elapsed * 5) * 3, 10, '#fde047', '#f59e0b');
      }
      for (const hh of healHearts) {
        drawHeartShape(c, hh.x, hh.y + Math.sin(elapsed * 5) * 3, 12, '#4ade80');
      }

      if (stage === 1 && stageTransitionTimer <= 0) {
        for (const wp of wallPigs) {
          drawPigCharacter(c, wp.x, wp.y, {
            pose: 'wall',
            cratePull: wp.pullProgress,
            angry: wp.pullProgress > 0.3,
          });
          if (wp.pullProgress > 0.2) {
            const sz = wp.nextHuge ? 18 : 11;
            c.fillStyle = '#b45309';
            c.strokeStyle = '#fde68a';
            c.lineWidth = 1.5;
            c.fillRect(wp.x - sz, wp.y - 34 - wp.pullProgress * 8, sz * 2, sz * 1.4);
            c.strokeRect(wp.x - sz, wp.y - 34 - wp.pullProgress * 8, sz * 2, sz * 1.4);
          }
        }
        for (const fp of frontPigs) {
          drawPigCharacter(c, fp.x, fp.y, {
            pose: fp.armedSword ? 'sword' : 'hindlegs',
            walkPhase: fp.armedSword ? elapsed * 1.5 : 0,
            angry: fp.armedSword,
            hitFlash: fp.hitFlash > 0,
            hp: fp.hp,
            maxHp: fp.maxHp,
          });
          if (fp.drawCueTimer > 0) {
            c.save();
            c.globalAlpha = Math.min(1, fp.drawCueTimer * 2);
            c.fillStyle = '#fde047';
            c.font = '900 11px Manrope, sans-serif';
            c.textAlign = 'center';
            c.fillText('К МЕЧУ!', fp.x, fp.y - 44);
            c.restore();
          }
        }
      }

      for (const fp of fallingPigs) {
        c.save();
        c.translate(fp.x, fp.y);
        c.rotate(fp.rot);
        drawPigCharacter(c, 0, 0, { pose: fp.pose, angry: true });
        c.restore();
      }

      if (stage === 2) {
        for (const gp of guardPigs) {
          drawArmoredPig(
            c,
            gp.x,
            gp.y,
            gp.agro ? elapsed : 0,
            gp.hitFlash > 0,
            gp.hp,
            gp.maxHp,
            gp.chieftain
          );
          if (!gp.agro) {
            c.fillStyle = 'rgba(253, 224, 71, 0.78)';
            c.font = '800 9px Manrope, sans-serif';
            c.textAlign = 'center';
            c.fillText('НА СТРАЖЕ', gp.x, gp.y - (gp.chieftain ? 50 : 41));
          } else if (gp.wakeCueTimer > 0) {
            c.fillStyle = '#fb7185';
            c.font = '900 11px Manrope, sans-serif';
            c.textAlign = 'center';
            c.fillText('В АТАКУ!', gp.x, gp.y - (gp.chieftain ? 52 : 43));
          }
        }
        for (const sp of swordPigs) {
          drawPigCharacter(c, sp.x, sp.y, {
            pose: 'sword',
            walkPhase: sp.active ? elapsed * 1.5 : 0,
            angry: sp.active,
            hitFlash: sp.hitFlash > 0,
            hp: sp.hp,
            maxHp: sp.maxHp,
          });
        }
      }

      if (stage === 3) {
        for (const mr of magicRunes) {
          const prog = Math.max(0, Math.min(1, 1 - mr.timer / mr.maxTimer));
          c.save();
          c.fillStyle = 'rgba(192, 132, 252, 0.22)';
          c.strokeStyle = '#e879f9';
          c.lineWidth = 2.6;
          c.beginPath();
          c.arc(mr.x, mr.y, 44, 0, Math.PI * 2);
          c.fill();
          c.stroke();
          c.beginPath();
          c.arc(mr.x, mr.y, Math.max(6, 44 * (1 - prog)), 0, Math.PI * 2);
          c.stroke();
          c.restore();
        }
        if (mbState === 'red_warn') {
          c.save();
          c.strokeStyle = 'rgba(239, 68, 68, 0.85)';
          c.lineWidth = 14;
          c.beginPath();
          c.moveTo(dashStartX, dashStartY);
          c.lineTo(dashTargetX, dashTargetY);
          c.stroke();
          c.strokeStyle = '#fef08a';
          c.lineWidth = 3;
          c.setLineDash([8, 8]);
          c.stroke();
          c.restore();
        }
        drawGiantMagicPigBoss(c, mbX, mbY, elapsed, {
          hitFlash: mbFlash > 0,
          hp: miniBossHp,
          maxHp: miniBossMaxHp,
          grounded,
          casting: mbCastTimer > 0,
        });
      }

      for (const cr of crates) {
        c.save();
        c.translate(cr.x, cr.y);
        c.rotate(cr.rot);
        const s = cr.huge ? 24 : 13;
        c.fillStyle = cr.huge ? '#7c2d12' : '#92400e';
        c.strokeStyle = cr.huge ? '#fb7185' : '#fde68a';
        c.lineWidth = cr.huge ? 2.5 : 1.6;
        c.beginPath();
        c.roundRect(-s, -s, s * 2, s * 2, 4);
        c.fill();
        c.stroke();
        c.beginPath();
        c.moveTo(-s, -s);
        c.lineTo(s, s);
        c.moveTo(s, -s);
        c.lineTo(-s, s);
        c.stroke();
        c.restore();
      }

      for (const ar of arrows) {
        const ang = Math.atan2(ar.vy, ar.vx);
        c.save();
        c.translate(ar.x, ar.y);
        c.rotate(ang);
        c.strokeStyle = '#fef3c7';
        c.lineWidth = 2.5;
        c.beginPath();
        c.moveTo(-10, 0);
        c.lineTo(10, 0);
        c.stroke();
        c.fillStyle = '#fb7185';
        c.beginPath();
        c.moveTo(13, 0);
        c.lineTo(6, -4);
        c.lineTo(6, 4);
        c.closePath();
        c.fill();
        c.restore();
      }

      for (const eo of enemyOrbs) {
        if (eo.color === 'poop') {
          drawPoopShape(c, eo.x, eo.y, 9, { auraColor: 'rgba(244, 63, 94, 0.35)' });
        } else {
          c.fillStyle = eo.color;
          c.beginPath();
          c.arc(eo.x, eo.y, eo.r, 0, Math.PI * 2);
          c.fill();
        }
      }

      renderWeaponCombat(c, weaponCombat, elapsed);

      c.fillStyle = 'rgba(0,0,0,0.32)';
      c.beginPath();
      c.ellipse(px, py + 19, 16, 6, 0, 0, Math.PI * 2);
      c.fill();

      drawHumanoidAvatar(c, px, py, 0.96, g.profile, {
        walkPhase,
        moving: isMoving,
        hitFlash: invuln > 0 && Math.floor(invuln * 14) % 2 === 0,
      });

      c.restore();

      if (stage === 3 && bossIntroTimer > 0) {
        drawBossIntroBanner(
          c,
          g.width,
          g.height,
          bossIntroTimer,
          1.95,
          'БОСС ЦИТАДЕЛИ',
          'МАГИЧЕСКАЯ СВИНЬЯ',
          '#e879f9'
        );
      }
    },
  };
}

// 20. FINAL BOSS: LORD MOUSE (920x680 Anor Londo Cathedral, 800 HP, slow heavy clumsy giant, Brawl Cards, Blue Eye Lasers in Phase 2/3, 5s Standing Invulnerability, No Yellow Deflect Circle)
export function createFinalBossGame(ctx: MiniGameContext): MiniGameInstance {
  const worldW = 920;
  const worldH = 680;
  const bossMaxHp = LEVEL_TARGETS.finalBossMaxHp;
  let bossHp: number = bossMaxHp;
  let phase: 1 | 2 | 3 | 4 = 1;
  let introTimer = 2.25;
  let introWarnPlayed = false;
  let phaseTransitionTimer = 0;
  let floorQuakeTimer = 0;
  const maxLives = 7;
  let lives = 7;
  let invuln = 0;
  let bossHitFlash = 0;
  let elapsed = 0;
  let walkPhase = 0;
  let playerMoving = false;
  let done = false;

  const playerR = 20;
  let px = worldW * 0.5;
  let py = worldH * 0.78;
  const cam = createCamera(
    worldW,
    worldH,
    ctx.width,
    ctx.height,
    worldW * 0.5 - ctx.width * 0.5,
    24
  );
  let weaponCd = 0;

  let bx = worldW * 0.5;
  let by = 172;
  let bossDir = 1;
  let walkCycle = 0;
  let stompJumpY = 0;
  let stompLegSide: -1 | 1 = 1;
  let bossSquashX = 1;
  let bossSquashY = 1;
  let invulnStandTimer = 0;
  let invulnStandCd = 20.0;
  let invulnSparkCd = 0;

  const weaponCombat = createWeaponCombat();
  const bossShield = createBossShieldState();

  // Strict on-boss speech bubble state (speaks frequently!)
  const bossQuotes = CHARACTERS.boss_mouse.quotes;
  let quoteIdx = 0;
  let activeSpeech = bossQuotes[0];
  let speechTimer = 0;
  let speechCooldown = 2.4;

  function speakOnBoss(custom?: string) {
    activeSpeech = custom ?? bossQuotes[quoteIdx % bossQuotes.length];
    quoteIdx++;
    speechTimer = 3.2;
    speechCooldown = 2.9;
    sfx.npcSpeak();
  }

  type BossAction =
    | 'patrol'
    | 'throw_windup'
    | 'brawl_cards'
    | 'spiral_orb_nova'
    | 'stomp_windup'
    | 'stomp_slam'
    | 'laser_prepare'
    | 'laser_fire'
    | 'laser_recover'
    | 'charge_windup'
    | 'belly_charge'
    | 'charge_return'
    | 'food_barrage'
    | 'sky_bombard'
    | 'invuln_stand';

  let bossAction: BossAction = 'patrol';
  let actionTimer = 0.85;
  let cycleStep = 0;
  let queuedExtraWaves = 0;
  let secondWaveTimer = 0;
  let laserWallVariant = 0;
  let laserSweepTime = 0;
  let chargeTargetX = worldW * 0.5;
  let chargeTargetY = worldH * 0.62;
  let chargeStartX = bx;
  let chargeStartY = by;
  let barrageWaveCount = 0;
  let barrageTimer = 0;
  type FoodKind = 'burger' | 'pizza' | 'drumstick' | 'bigcheese' | 'gold_cheese' | 'brawl_card';
  let pendingThrowKind: FoodKind = 'burger';

  let finaleTimer = 0;
  let fireworkCd = 0;
  const bossFlyVx = 340;
  let bossFlyVy = -420;
  let bossSpin = 0;
  let bossScale = 1;

  const cageX = worldW * 0.5;
  const cageY = 48;
  let simonX = cageX;
  let simonY = cageY;

  interface BarShard {
    x: number;
    y: number;
    vx: number;
    vy: number;
    rot: number;
    vrot: number;
    len: number;
  }
  const cageShards: BarShard[] = [];

  interface HeartParticle {
    x: number;
    y: number;
    vx: number;
    vy: number;
    life: number;
    maxLife: number;
    size: number;
    color: string;
  }
  const hearts: HeartParticle[] = [];

  interface Projectile {
    x: number;
    y: number;
    vx: number;
    vy: number;
    kind: FoodKind;
    cardVariant?: number;
    r: number;
    rot: number;
    vrot: number;
  }
  interface ShockwaveRing {
    cx: number;
    cy: number;
    r: number;
    maxR: number;
    speed: number;
    hitPlayer: boolean;
  }
  interface CoverWall {
    x: number;
    y: number;
    w: number;
    h: number;
    rise: number;
    retracting: boolean;
    hitGlow: number;
  }
  interface SkyDrop {
    x: number;
    y: number;
    timer: number;
    kind: 'burger' | 'pizza' | 'drumstick';
  }
  interface ActiveBeam {
    x1: number;
    y1: number;
    x2: number;
    y2: number;
  }
  interface FloorCrack {
    x: number;
    y: number;
    life: number;
  }
  interface BossMinion {
    id: number;
    x: number;
    y: number;
    hp: number;
    maxHp: number;
    hitFlash: number;
    shootCd: number;
    chieftain: boolean;
  }
  interface MinionOrb {
    x: number;
    y: number;
    vx: number;
    vy: number;
    r: number;
  }

  const projectiles: Projectile[] = [];
  const shockwaves: ShockwaveRing[] = [];
  const coverWalls: CoverWall[] = [];
  const skyDrops: SkyDrop[] = [];
  const floorCracks: FloorCrack[] = [];
  const minions: BossMinion[] = [];
  const minionOrbs: MinionOrb[] = [];
  interface PigMinion {
    id: number;
    x: number;
    y: number;
    hp: number;
    maxHp: number;
    hitFlash: number;
  }
  const pigMinions: PigMinion[] = [];
  const healHearts: { x: number; y: number; life: number }[] = [];
  let healSpawnCd = 11.5;
  let minionSpawnCd = 5.5;
  let nextMinionId = 1;
  let activeBeams: ActiveBeam[] = [];

  function spawnHealHeart(hx?: number, hy?: number) {
    if (healHearts.length >= 2) return;
    healHearts.push({
      x: hx ?? 110 + Math.random() * (worldW - 220),
      y: hy ?? 300 + Math.random() * (worldH - 360),
      life: 14,
    });
  }

  const foodCycle: FoodKind[] = [
    'burger',
    'brawl_card',
    'pizza',
    'gold_cheese',
    'drumstick',
    'bigcheese',
  ];
  let throwIdx = 0;

  let gCtx = ctx;
  function makeCamParticles(g: MiniGameContext): MiniGameContext['particles'] {
    return {
      emit(wx, wy, count, color, speed, life, size) {
        g.particles.emit(wx - cam.x, wy - cam.y, count, color, speed, life, size);
      },
      burst(wx, wy, color, count, speed, size) {
        g.particles.burst(wx - cam.x, wy - cam.y, color, count, speed, size);
      },
      spawn(wx, wy, vx, vy, color, size, life, gravity) {
        g.particles.spawn(wx - cam.x, wy - cam.y, vx, vy, color, size, life, gravity);
      },
    } as MiniGameContext['particles'];
  }

  function spawnHeartFirework(wx: number, wy: number) {
    sfx.firework();
    const palette = ['#fb7185', '#f43f5e', '#fbbf24', '#ec4899', '#f472b6'];
    const cp = makeCamParticles(gCtx);
    cp.burst(wx, wy, '#fbbf24', 14, 210, 4);
    cp.burst(wx, wy, '#fb7185', 12, 180, 4);
    for (let i = 0; i < 10; i++) {
      const ang = (Math.PI * 2 * i) / 10 + (Math.random() - 0.5) * 0.3;
      const spd = 70 + Math.random() * 140;
      hearts.push({
        x: wx,
        y: wy,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 45,
        life: 1.3 + Math.random() * 0.6,
        maxLife: 1.9,
        size: 15 + Math.random() * 9,
        color: palette[i % palette.length],
      });
    }
  }

  function spawnCoverWalls(g: MiniGameContext) {
    coverWalls.length = 0;
    const variant = laserWallVariant % 2;
    laserWallVariant++;

    if (variant === 0) {
      coverWalls.push(
        { x: 64, y: 356, w: 112, h: 26, rise: 0.05, retracting: false, hitGlow: 0 },
        { x: Math.round(worldW * 0.29), y: 324, w: 112, h: 26, rise: 0.05, retracting: false, hitGlow: 0 },
        { x: Math.round(worldW * 0.71) - 112, y: 324, w: 112, h: 26, rise: 0.05, retracting: false, hitGlow: 0 },
        { x: worldW - 176, y: 356, w: 112, h: 26, rise: 0.05, retracting: false, hitGlow: 0 }
      );
    } else {
      coverWalls.push(
        { x: 96, y: 342, w: 148, h: 26, rise: 0.05, retracting: false, hitGlow: 0 },
        { x: worldW * 0.5 - 78, y: 314, w: 156, h: 26, rise: 0.05, retracting: false, hitGlow: 0 },
        { x: worldW - 244, y: 342, w: 148, h: 26, rise: 0.05, retracting: false, hitGlow: 0 }
      );
    }

    const cp = makeCamParticles(g);
    for (const w of coverWalls) {
      cp.burst(w.x + w.w / 2, w.y + w.h / 2, '#d6d3d1', 10, 110, 4);
    }
    sfx.knock();
  }

  function getEyePositions() {
    const drawY = by + stompJumpY;
    const sc = (phase === 3 ? 1.12 : 1) * 1.15;
    return {
      left: { x: bx - 12 * sc, y: drawY - 39 * sc },
      right: { x: bx + 12 * sc, y: drawY - 39 * sc },
    };
  }

  function computeLaserBeam(
    ox: number,
    oy: number,
    angle: number,
    maxLen: number
  ): { x2: number; y2: number; hitWall: CoverWall | null } {
    const tx = ox + Math.cos(angle) * maxLen;
    const ty = oy + Math.sin(angle) * maxLen;
    let bestT = 1;
    let hitWall: CoverWall | null = null;

    for (const w of coverWalls) {
      if (w.rise < 0.35) continue;
      const t = rayRectIntersect(ox, oy, tx, ty, w.x, w.y, w.w, w.h);
      if (t !== null && t < bestT) {
        bestT = t;
        hitWall = w;
      }
    }

    return {
      x2: ox + (tx - ox) * bestT,
      y2: oy + (ty - oy) * bestT,
      hitWall,
    };
  }

  function triggerStompShockwave(g: MiniGameContext) {
    bossSquashX = 1.26;
    bossSquashY = 0.74;
    stompJumpY = 0;
    floorQuakeTimer = 0.58;
    floorCracks.push({ x: bx, y: by + 62, life: 4.5 });
    sfx.explosion();
    g.shake.add(0.62);
    const cp = makeCamParticles(g);
    cp.burst(bx - 34, by + 58, '#fde68a', 10, 140, 4);
    cp.burst(bx + 34, by + 58, '#fbbf24', 10, 140, 4);
    shockwaves.push({
      cx: bx,
      cy: by + 54,
      r: 42,
      maxR: worldH + 140,
      speed: phase === 1 ? 165 : phase === 2 ? 190 : 215,
      hitPlayer: false,
    });
  }

  function damageBoss(amount: number, g: MiniGameContext): boolean {
    if (invulnStandTimer > 0) {
      const cp = makeCamParticles(g);
      cp.burst(bx, by - 12, '#38bdf8', 5);
      return false;
    }
    bossHp = Math.max(0, bossHp - amount);
    bossHitFlash = 0.16;
    bossSquashX = 1.18;
    bossSquashY = 0.84;
    const cp = makeCamParticles(g);

    if (bossHp <= 530 && bossHp > 265 && phase === 1) {
      phase = 2;
      phaseTransitionTimer = 1.15;
      minionSpawnCd = 2.0;
      sfx.phaseShift();
      g.shake.add(0.5);
      cp.burst(bx, by, '#38bdf8', 28);
      spawnHealHeart(worldW * 0.5, worldH * 0.62);
      speakOnBoss('посмотри на эти картинки бравл старс');
    } else if (bossHp <= 265 && bossHp > 0 && phase < 3) {
      phase = 3;
      phaseTransitionTimer = 1.25;
      floorQuakeTimer = 0.65;
      minionSpawnCd = 1.8;
      sfx.phaseShift();
      g.shake.add(0.65);
      cp.burst(bx, by, '#ef4444', 34);
      spawnHealHeart(worldW * 0.5, worldH * 0.62);
      speakOnBoss('я кофе досмерти напьюсь');
    }

    if (bossHp <= 0) {
      startFinale(g);
      return true;
    }
    return false;
  }

  function startFinale(g: MiniGameContext) {
    phase = 4;
    projectiles.length = 0;
    weaponCombat.projectiles.length = 0;
    weaponCombat.beams.length = 0;
    minions.length = 0;
    minionOrbs.length = 0;
    shockwaves.length = 0;
    coverWalls.length = 0;
    skyDrops.length = 0;
    activeBeams = [];
    finaleTimer = 0;
    sfx.comicFlyOff();
    sfx.cageShatter();
    g.shake.add(0.55);

    for (let i = 0; i < 6; i++) {
      const side = i < 3 ? -1 : 1;
      cageShards.push({
        x: cageX + (i - 2.5) * 12,
        y: cageY,
        vx: side * (110 + Math.random() * 160) + (Math.random() - 0.5) * 70,
        vy: -(160 + Math.random() * 190),
        rot: 0,
        vrot: side * (6 + Math.random() * 7),
        len: 38,
      });
    }

    spawnHeartFirework(worldW * 0.5, worldH * 0.54);
  }

  return {
    update(dt, input, g) {
      gCtx = g;
      if (done) return;
      elapsed += dt;
      const cp = makeCamParticles(g);

      if (!introWarnPlayed) {
        introWarnPlayed = true;
        sfx.bossWarning();
      }
      if (introTimer > 0) {
        introTimer = Math.max(0, introTimer - dt);
        updateCamera(cam, bx, by + 110, dt, 4.5);
        if (introTimer <= 0) {
          speakOnBoss('добро пожаловать на финал');
        }
        g.callbacks.onHudUpdate({
          score: 0,
          target: bossMaxHp,
          progressLabel: 'ФИНАЛЬНЫЙ БОСС',
          hp: lives,
          maxHp: maxLives,
          bossHp,
          bossMaxHp,
          bossPhase: phase,
          shieldActive: bossShield.activeTimer > 0,
          shieldCooldownRatio: getBossShieldCooldownRatio(bossShield),
        });
        return;
      }

      invuln = Math.max(0, invuln - dt);
      bossHitFlash = Math.max(0, bossHitFlash - dt);
      weaponCd = Math.max(0, weaponCd - dt);
      floorQuakeTimer = Math.max(0, floorQuakeTimer - dt);
      invulnStandTimer = Math.max(0, invulnStandTimer - dt);
      invulnStandCd = Math.max(0, invulnStandCd - dt);
      invulnSparkCd = Math.max(0, invulnSparkCd - dt);
      updateBossShield(bossShield, dt);

      for (let i = floorCracks.length - 1; i >= 0; i--) {
        floorCracks[i].life -= dt;
        if (floorCracks[i].life <= 0) floorCracks.splice(i, 1);
      }

      if (phaseTransitionTimer > 0) {
        phaseTransitionTimer = Math.max(0, phaseTransitionTimer - dt);
        updateCamera(cam, (px + bx) * 0.5, (py + by) * 0.5, dt, 6);
        bx += Math.sin(elapsed * 55) * 4;
        if (Math.random() < 0.7) {
          cp.spawn(
            bx + (Math.random() - 0.5) * 80,
            by + (Math.random() - 0.5) * 60,
            (Math.random() - 0.5) * 240,
            (Math.random() - 0.5) * 240,
            phase === 3 ? '#ef4444' : '#fbbf24',
            5,
            0.42,
            0
          );
        }
        g.callbacks.onHudUpdate({
          score: Math.round(bossMaxHp - bossHp),
          target: bossMaxHp,
          progressLabel: phase === 3 ? 'ФАЗА 3 · ЯРОСТЬ ЛОРДА' : 'ФАЗА 2 · ЛОРД МЫШЬ ЗЛИТСЯ',
          hp: lives,
          maxHp: maxLives,
          bossHp: Math.ceil(bossHp),
          bossMaxHp,
          bossPhase: phase,
          shieldActive: bossShield.activeTimer > 0,
          shieldCooldownRatio: getBossShieldCooldownRatio(bossShield),
        });
        return;
      }

      bossSquashX += (1 - bossSquashX) * Math.min(1, dt * 10);
      bossSquashY += (1 - bossSquashY) * Math.min(1, dt * 10);

      if (phase === 4) {
        finaleTimer += dt;
        updateCamera(cam, worldW * 0.5, worldH * 0.54, dt, 5.5);

        bx += bossFlyVx * dt;
        by += bossFlyVy * dt;
        bossFlyVy -= 180 * dt;
        bossSpin += 14 * dt;
        bossScale = Math.max(0.25, bossScale - dt * 0.45);
        if (Math.random() < 0.5 && finaleTimer < 1.2) {
          cp.spawn(bx, by, -80, 60, '#fde68a', 5, 0.35, 0);
        }

        for (const s of cageShards) {
          s.vy += 680 * dt;
          s.x += s.vx * dt;
          s.y += s.vy * dt;
          s.rot += s.vrot * dt;
        }

        const meetY = worldH * 0.54;
        const targetGirlX = worldW * 0.5 - 32;
        const targetSimonX = worldW * 0.5 + 32;
        px += (targetGirlX - px) * Math.min(1, dt * 3.8);
        py += (meetY - py) * Math.min(1, dt * 3.8);
        simonX += (targetSimonX - simonX) * Math.min(1, dt * 3.8);
        simonY += (meetY - simonY) * Math.min(1, dt * 3.8);

        fireworkCd -= dt;
        if (fireworkCd <= 0) {
          fireworkCd = 0.48;
          spawnHeartFirework(
            cam.x + 70 + Math.random() * Math.max(80, g.width - 140),
            cam.y + 80 + Math.random() * Math.max(100, g.height * 0.55)
          );
        }

        for (let i = hearts.length - 1; i >= 0; i--) {
          const h = hearts[i];
          h.life -= dt;
          if (h.life <= 0) {
            hearts.splice(i, 1);
            continue;
          }
          h.vy += 110 * dt;
          h.x += h.vx * dt;
          h.y += h.vy * dt;
        }

        g.callbacks.onHudUpdate({
          score: bossMaxHp,
          target: bossMaxHp,
          progressLabel: 'Симон спасён',
          hp: lives,
          maxHp: maxLives,
          bossHp: 0,
          bossMaxHp,
          bossPhase: 4,
        });

        if (finaleTimer >= 2.75) {
          done = true;
          g.callbacks.onWin(8500 + lives * 400);
        }
        return;
      }

      if (speechTimer > 0) speechTimer -= dt;
      else {
        speechCooldown -= dt;
        if (speechCooldown <= 0) speakOnBoss();
      }

      const ptr = toWorldCoords(cam, input.pointerX, input.pointerY);
      const move = getMoveAxis(input);
      playerMoving = false;
      if (Math.hypot(move.x, move.y) > 0.05) {
        px += move.x * 365 * dt;
        py += move.y * 365 * dt;
        playerMoving = true;
      } else if (input.pointerDown) {
        const dx = ptr.x - px;
        const dy = ptr.y - py;
        const d = Math.hypot(dx, dy);
        if (d > 6) {
          const step = Math.min(d, 365 * dt);
          px += (dx / d) * step;
          py += (dy / d) * step;
          playerMoving = true;
        }
      }
      if (playerMoving) walkPhase += dt;
      px = Math.max(30, Math.min(worldW - 30, px));
      py = Math.max(255, Math.min(worldH - 30, py));

      if (isShieldPressed(input) && triggerBossShield(bossShield)) {
        sfx.runeSuccess();
        cp.burst(px, py, '#7dd3fc', 14);
      }

      updateCamera(cam, px, (py * 0.42 + by * 0.58) - 20, dt, 8.5);

      healSpawnCd -= dt;
      if (healSpawnCd <= 0) {
        healSpawnCd = 11.5;
        if (lives < maxLives) spawnHealHeart();
      }
      for (let i = healHearts.length - 1; i >= 0; i--) {
        const hh = healHearts[i];
        hh.life -= dt;
        if (Math.hypot(hh.x - px, hh.y - py) < 28) {
          if (lives < maxLives) lives++;
          sfx.heal();
          cp.burst(hh.x, hh.y, '#4ade80', 14);
          healHearts.splice(i, 1);
          continue;
        }
        if (hh.life <= 0) healHearts.splice(i, 1);
      }

      for (let i = coverWalls.length - 1; i >= 0; i--) {
        const w = coverWalls[i];
        w.hitGlow = Math.max(0, w.hitGlow - dt * 4);
        if (w.retracting) {
          w.rise = Math.max(0, w.rise - dt * 2.4);
          if (w.rise <= 0) {
            coverWalls.splice(i, 1);
            continue;
          }
        } else {
          w.rise = Math.min(1, w.rise + dt * 2.5);
        }
        if (w.rise > 0.35) {
          const res = resolveCircleRect(px, py, playerR, w.x, w.y, w.w, w.h);
          if (res.collided) {
            px = Math.max(30, Math.min(worldW - 30, res.x));
            py = Math.max(265, Math.min(worldH - 32, res.y));
          }
        }
      }

      // Phase 2 & 3 Armored Pig Minions (eased)
      if (phase >= 2) {
        const maxMinions = phase === 3 ? 2 : 1;
        minionSpawnCd -= dt;
        if (minionSpawnCd <= 0 && minions.length < maxMinions) {
          minionSpawnCd = phase === 3 ? 12.0 : 14.5;
          const fromLeft = minions.length % 2 === 0;
          const chieftain = phase === 3 && !minions.some((m) => m.chieftain);
          const hp = chieftain ? 6 : 3;
          minions.push({
            id: nextMinionId++,
            x: fromLeft ? 54 : worldW - 54,
            y: 340 + Math.random() * 190,
            hp,
            maxHp: hp,
            hitFlash: 0,
            shootCd: 2.4 + Math.random() * 1.0,
            chieftain,
          });
          cp.burst(fromLeft ? 54 : worldW - 54, 410, '#fbbf24', 10);
        }
      }

      for (let i = minions.length - 1; i >= 0; i--) {
        const m = minions[i];
        m.hitFlash = Math.max(0, m.hitFlash - dt);
        const dx = px - m.x;
        const dy = py - m.y;
        const d = Math.hypot(dx, dy) || 1;
        const spd = m.chieftain ? 74 : 86;
        if (d > 140) {
          m.x += (dx / d) * spd * dt;
          m.y += (dy / d) * spd * dt;
        } else {
          m.x += (-dy / d) * spd * 0.65 * dt;
          m.y += (dx / d) * spd * 0.65 * dt;
        }
        m.x = Math.max(38, Math.min(worldW - 38, m.x));
        m.y = Math.max(270, Math.min(worldH - 42, m.y));

        m.shootCd -= dt;
        if (m.shootCd <= 0) {
          m.shootCd = m.chieftain ? 3.2 : 3.8;
          const ang = Math.atan2(py - m.y, px - m.x);
          minionOrbs.push({
            x: m.x,
            y: m.y,
            vx: Math.cos(ang) * 155,
            vy: Math.sin(ang) * 155,
            r: m.chieftain ? 8.5 : 7,
          });
        }

        if (invuln <= 0 && d < playerR + (m.chieftain ? 21 : 16)) {
          if (!g.tryAbsorbArmorHit?.()) {
            lives--;
            sfx.hit();
          }
          invuln = 1.65;
          g.shake.add(0.4);
          cp.burst(px, py, '#fb7185', 14);
        }
      }

      for (let i = minionOrbs.length - 1; i >= 0; i--) {
        const mo = minionOrbs[i];
        mo.x += mo.vx * dt;
        mo.y += mo.vy * dt;
        const blocked = coverWalls.some(
          (w) => w.rise > 0.4 && circleRectIntersect(mo.x, mo.y, mo.r, w.x, w.y, w.w, w.h)
        );
        if (blocked) {
          cp.burst(mo.x, mo.y, '#fde68a', 5);
          minionOrbs.splice(i, 1);
          continue;
        }
        const dist = Math.hypot(mo.x - px, mo.y - py);
        if (dist < playerR + mo.r + 8 && canBossShieldBlock(bossShield, 'minion_orb')) {
          minionOrbs.splice(i, 1);
          sfx.armorBlock();
          cp.burst(mo.x, mo.y, '#7dd3fc', 9);
          continue;
        }
        if (invuln <= 0 && dist < playerR + mo.r - 5) {
          if (!g.tryAbsorbArmorHit?.()) {
            lives--;
            sfx.hit();
          }
          invuln = 1.65;
          g.shake.add(0.4);
          cp.burst(px, py, '#fb7185', 12);
          minionOrbs.splice(i, 1);
          continue;
        }
        if (mo.x < -30 || mo.x > worldW + 30 || mo.y < -30 || mo.y > worldH + 30) {
          minionOrbs.splice(i, 1);
        }
      }

      if (pigMinions.length > 0) {
        invulnStandTimer = Math.max(invulnStandTimer, dt * 2);
        bossAction = 'invuln_stand';
        for (let i = pigMinions.length - 1; i >= 0; i--) {
          const pm = pigMinions[i];
          pm.hitFlash = Math.max(0, pm.hitFlash - dt);
          if (pm.hp <= 0) {
            cp.burst(pm.x, pm.y, '#fb7185', 12);
            sfx.splat();
            pigMinions.splice(i, 1);
            continue;
          }
          const ang = Math.atan2(py - pm.y, px - pm.x);
          pm.x += Math.cos(ang) * 80 * dt;
          pm.y += Math.sin(ang) * 80 * dt;
          if (invuln <= 0 && Math.hypot(pm.x - px, pm.y - py) < 20) {
            if (!g.tryAbsorbArmorHit?.()) {
              lives--;
              sfx.hit();
            }
            invuln = 1.65;
            cp.burst(px, py, '#fb7185', 14);
          }
        }
      } else if (invulnStandCd <= 0 && phase >= 2 && pigMinions.length === 0) {
        invulnStandCd = 24.0;
        invulnStandTimer = LEVEL_TARGETS.finalBossInvulnSec;
        bossAction = 'invuln_stand';
        pigMinions.length = 0;
        for (let k = 0; k < 5; k++) {
          const ang = (k / 5) * Math.PI * 2;
          pigMinions.push({
            id: nextMinionId++,
            x: bx + Math.cos(ang) * 110,
            y: by + Math.sin(ang) * 110 + 60,
            hp: 1,
            maxHp: 1,
            hitFlash: 0,
          });
        }
        speakOnBoss('мои свинки атакуют тебя');
        sfx.bossWarning();
      }

      // Build combat targets (Armored Pig minions + pig minions + Sumo Boss Mouse)
      const combatTargets: WeaponTarget[] = [
        ...minions.map((m) => ({
          id: m.id,
          x: m.x,
          y: m.y,
          r: m.chieftain ? 25 : 20,
          onHit(dmg: number, hx: number, hy: number) {
            m.hp -= dmg;
            m.hitFlash = 0.14;
            cp.burst(hx, hy, '#fbbf24', 7);
          },
        })),
        ...pigMinions.map((pm) => ({
          id: 8000 + pm.id,
          x: pm.x,
          y: pm.y,
          r: 18,
          onHit(dmg: number, hx: number, hy: number) {
            pm.hp -= dmg;
            pm.hitFlash = 0.14;
            cp.burst(hx, hy, '#f472b6', 6);
          },
        })),
        {
          id: 99999,
          x: bx,
          y: by,
          r: 76,
          isBoss: true,
          onHit(dmg: number, hx: number, hy: number) {
            if (invulnStandTimer > 0) {
              sfx.knock();
              cp.burst(hx, hy, '#38bdf8', 7);
              return;
            }
            const bossDmg = Math.max(2, Math.round(dmg * 5.2));
            sfx.splat();
            cp.burst(hx, hy, '#f97316', 10);
            damageBoss(bossDmg, g);
          },
        },
      ];

      syncCombatAssistants(
        weaponCombat,
        { ...g, particles: cp },
        px,
        py,
        dt,
        combatTargets,
        () => {
          lives = Math.min(maxLives, lives + 1);
        }
      );

      // Action fires equipped Shop Weapon!
      if ((isActionPressed(input) || isActionHeld(input)) && weaponCd <= 0) {
        let aimTx = bx;
        let aimTy = by;
        if (input.pointerDown && Math.hypot(ptr.x - px, ptr.y - py) > 42) {
          aimTx = ptr.x;
          aimTy = ptr.y;
        } else {
          let nearM: BossMinion | null = null;
          let nearDist = 220;
          for (const m of minions) {
            const d = Math.hypot(m.x - px, m.y - py);
            if (d < nearDist) {
              nearDist = d;
              nearM = m;
            }
          }
          if (nearM) {
            aimTx = nearM.x;
            aimTy = nearM.y;
          }
        }
        const used = fireEquippedWeapon(
          weaponCombat,
          g,
          px,
          py - 18,
          aimTx - px,
          aimTy - py,
          combatTargets,
          { beamLength: 920 }
        );
        weaponCd = getWeaponFireCooldown(used);
      }

      updateWeaponCombat(weaponCombat, dt, worldW, worldH, combatTargets, cp, g.shake);
      if (done || bossHp <= 0) return;

      for (let i = minions.length - 1; i >= 0; i--) {
        if (minions[i].hp <= 0) {
          cp.burst(minions[i].x, minions[i].y, '#fb7185', 16);
          sfx.explosion();
          minions.splice(i, 1);
        }
      }

      // Cover walls also block player projectiles
      for (let i = weaponCombat.projectiles.length - 1; i >= 0; i--) {
        const ps = weaponCombat.projectiles[i];
        const blocked = coverWalls.some(
          (w) => w.rise > 0.4 && circleRectIntersect(ps.x, ps.y, 6, w.x, w.y, w.w, w.h)
        );
        if (blocked) {
          cp.burst(ps.x, ps.y, '#d6d3d1', 5);
          weaponCombat.projectiles.splice(i, 1);
        }
      }

      if (queuedExtraWaves > 0) {
        secondWaveTimer -= dt;
        if (secondWaveTimer <= 0) {
          queuedExtraWaves--;
          secondWaveTimer = phase === 3 ? 0.48 : 0.56;
          triggerStompShockwave(g);
        }
      }

      // Sky Giant Food Bombardment (cannot be blocked by shield — must dodge!)
      for (let i = skyDrops.length - 1; i >= 0; i--) {
        const sd = skyDrops[i];
        sd.timer -= dt;
        if (sd.timer <= 0) {
          sfx.hit();
          g.shake.add(0.36);
          cp.burst(sd.x, sd.y, '#fb923c', 16);
          if (invuln <= 0 && Math.hypot(px - sd.x, py - sd.y) < 36) {
            if (!g.tryAbsorbArmorHit?.()) {
              lives--;
              sfx.hit();
            }
            invuln = 1.65;
            cp.burst(px, py, '#fb7185', 14);
          }
          skyDrops.splice(i, 1);
        }
      }

      // Towering Slow Heavy Sumo Boss AI (eased for mobile)
      actionTimer -= dt;
      activeBeams = [];

      if (bossAction === 'patrol') {
        const spd = phase === 1 ? 62 : phase === 2 ? 74 : 86;
        bx += bossDir * spd * dt;
        walkCycle += spd * dt * 0.14;
        if (bx < 120) {
          bx = 120;
          bossDir = 1;
        } else if (bx > worldW - 120) {
          bx = worldW - 120;
          bossDir = -1;
        }
        stompJumpY = Math.sin(walkCycle) * 2.5;

        if (invulnStandCd <= 0) {
          bossAction = 'invuln_stand';
          invulnStandTimer = LEVEL_TARGETS.finalBossInvulnSec;
          actionTimer = LEVEL_TARGETS.finalBossInvulnSec;
          invulnStandCd = phase === 3 ? 22.0 : 25.0;
          speakOnBoss('непробиваемая броня мыши');
          sfx.phaseShift();
          g.shake.add(0.45);
        } else if (actionTimer <= 0) {
          const slot = cycleStep % 8;
          cycleStep++;
          if (slot === 0) {
            bossAction = 'throw_windup';
            actionTimer = phase === 3 ? 0.58 : 0.68;
            pendingThrowKind = foodCycle[throwIdx % foodCycle.length];
            throwIdx++;
          } else if (slot === 1) {
            bossAction = 'brawl_cards';
            actionTimer = 0.65;
            speakOnBoss('посмотри на эти картинки бравл старс');
          } else if (slot === 2) {
            bossAction = 'stomp_windup';
            stompLegSide = stompLegSide === 1 ? -1 : 1;
            actionTimer = phase === 3 ? 0.9 : 1.05;
            sfx.knock();
          } else if (slot === 3) {
            bossAction = 'spiral_orb_nova';
            actionTimer = 0.68;
            sfx.laser();
          } else if (slot === 4) {
            bossAction = 'charge_windup';
            chargeStartX = bx;
            chargeStartY = by;
            chargeTargetX = Math.max(115, Math.min(worldW - 115, px));
            chargeTargetY = Math.max(335, Math.min(worldH - 125, py));
            actionTimer = phase === 3 ? 0.95 : 1.1;
            sfx.knock();
          } else if (slot === 5) {
            bossAction = 'laser_prepare';
            actionTimer = phase === 3 ? 1.55 : 1.75;
            laserSweepTime = 0;
            spawnCoverWalls(g);
            sfx.laser();
          } else if (slot === 6) {
            bossAction = 'food_barrage';
            barrageWaveCount = phase === 3 ? 3 : 2;
            barrageTimer = 0.3;
            actionTimer = phase === 3 ? 1.75 : 1.35;
            sfx.knock();
          } else {
            bossAction = 'sky_bombard';
            actionTimer = 0.72;
            const dropCount = phase === 1 ? 3 : phase === 2 ? 4 : 5;
            const kinds: SkyDrop['kind'][] = ['burger', 'pizza', 'drumstick'];
            for (let d = 0; d < dropCount; d++) {
              skyDrops.push({
                x: d === 0 ? px : 76 + Math.random() * (worldW - 152),
                y: d === 0 ? py : 290 + Math.random() * (worldH - 350),
                timer: 1.35 + d * 0.16,
                kind: kinds[d % kinds.length],
              });
            }
            sfx.knock();
          }
        }
      } else if (bossAction === 'invuln_stand') {
        stompJumpY = 0;
        if (invulnSparkCd <= 0) {
          invulnSparkCd = 1.45;
          const ringCount = phase >= 2 ? 7 : 5;
          for (let k = 0; k < ringCount; k++) {
            const ang = (k / ringCount) * Math.PI * 2 + elapsed * 0.6;
            projectiles.push({
              x: bx + Math.cos(ang) * 44,
              y: by + Math.sin(ang) * 44,
              vx: Math.cos(ang) * 150,
              vy: Math.sin(ang) * 150,
              kind: 'brawl_card',
              cardVariant: k % 3,
              r: 20,
              rot: 0,
              vrot: 4.2,
            });
          }
          sfx.throwKnife();
        }
        if (actionTimer <= 0 || invulnStandTimer <= 0) {
          invulnStandTimer = 0;
          bossAction = 'patrol';
          actionTimer = 1.15;
        }
      } else if (bossAction === 'brawl_cards') {
        stompJumpY = 0;
        if (actionTimer <= 0) {
          const count = phase === 1 ? 3 : phase === 2 ? 5 : 6;
          const baseAng = Math.atan2(py - by, px - bx);
          for (let k = 0; k < count; k++) {
            const ang = baseAng + (k - (count - 1) / 2) * 0.26;
            const spd = phase === 1 ? 185 : phase === 2 ? 205 : 225;
            projectiles.push({
              x: bx + (k - (count - 1) / 2) * 14,
              y: by + 26,
              vx: Math.cos(ang) * spd,
              vy: Math.sin(ang) * spd,
              kind: 'brawl_card',
              cardVariant: k % 3,
              r: 21,
              rot: 0,
              vrot: (k % 2 === 0 ? 1 : -1) * 5.2,
            });
          }
          sfx.throwKnife();
          bossSquashX = 1.15;
          bossSquashY = 0.87;
          bossAction = 'patrol';
          actionTimer = phase === 1 ? 1.25 : 1.05;
        }
      } else if (bossAction === 'spiral_orb_nova') {
        stompJumpY = 0;
        if (actionTimer <= 0) {
          const count = phase === 1 ? 6 : phase === 2 ? 8 : 10;
          for (let k = 0; k < count; k++) {
            const ang = (k / count) * Math.PI * 2 + elapsed * 0.9;
            const spd = phase === 1 ? 155 : 175;
            projectiles.push({
              x: bx,
              y: by + 16,
              vx: Math.cos(ang) * spd,
              vy: Math.sin(ang) * spd,
              kind: k % 2 === 0 ? 'bigcheese' : 'pizza',
              r: 22,
              rot: 0,
              vrot: 4.5,
            });
          }
          sfx.laser();
          bossAction = 'patrol';
          actionTimer = phase === 1 ? 1.25 : 1.05;
        }
      } else if (bossAction === 'throw_windup') {
        stompJumpY = 0;
        if (actionTimer <= 0) {
          const pSpd = phase === 1 ? 185 : phase === 2 ? 205 : 225;
          const count = phase === 1 ? 2 : phase === 2 ? 3 : 4;
          if (pendingThrowKind === 'brawl_card') {
            speakOnBoss('посмотри на эти картинки бравл старс');
          }
          for (let k = 0; k < count; k++) {
            const ang =
              Math.atan2(py - (by + 20), px - bx) + (k - (count - 1) / 2) * 0.3;
            projectiles.push({
              x: bx + (k - (count - 1) / 2) * 18,
              y: by + 26,
              vx: Math.cos(ang) * pSpd,
              vy: Math.sin(ang) * pSpd,
              kind: pendingThrowKind,
              cardVariant: k % 3,
              r: pendingThrowKind === 'brawl_card' ? 21 : 27,
              rot: 0,
              vrot: (k % 2 === 0 ? 1 : -1) * 4.2,
            });
          }
          sfx.throwKnife();
          bossSquashX = 1.16;
          bossSquashY = 0.86;
          bossAction = 'patrol';
          actionTimer = phase === 1 ? 1.25 : phase === 2 ? 1.1 : 0.95;
        }
      } else if (bossAction === 'stomp_windup') {
        const dur = phase === 3 ? 0.9 : 1.05;
        const prog = Math.max(0, Math.min(1, 1 - actionTimer / dur));
        stompJumpY = -Math.sin(prog * Math.PI * 0.65) * 28;
        bossSquashX = 0.92;
        bossSquashY = 1.12;
        if (actionTimer <= 0) {
          triggerStompShockwave(g);
          queuedExtraWaves = phase === 3 ? 1 : 0;
          secondWaveTimer = phase === 3 ? 0.48 : 0.56;
          bossAction = 'stomp_slam';
          actionTimer = 0.48;
        }
      } else if (bossAction === 'stomp_slam') {
        stompJumpY = 0;
        if (actionTimer <= 0) {
          bossAction = 'patrol';
          actionTimer = phase === 1 ? 1.25 : phase === 2 ? 1.1 : 0.95;
        }
      } else if (bossAction === 'charge_windup') {
        bossSquashX = 1.15;
        bossSquashY = 0.86;
        if (actionTimer <= 0) {
          bossAction = 'belly_charge';
          actionTimer = 0.62;
          sfx.jump();
        }
      } else if (bossAction === 'belly_charge') {
        const t = 1 - Math.max(0, actionTimer) / 0.62;
        bx = chargeStartX + (chargeTargetX - chargeStartX) * t;
        by = chargeStartY + (chargeTargetY - chargeStartY) * t;
        if (invuln <= 0 && Math.hypot(px - bx, py - by) < 64) {
          if (!g.tryAbsorbArmorHit?.()) {
            lives--;
            sfx.hit();
          }
          invuln = 1.65;
          g.shake.add(0.48);
          cp.burst(px, py, '#fb7185', 16);
        }
        if (actionTimer <= 0) {
          triggerStompShockwave(g);
          bossAction = 'charge_return';
          actionTimer = 0.58;
        }
      } else if (bossAction === 'charge_return') {
        const t = 1 - Math.max(0, actionTimer) / 0.58;
        bx = chargeTargetX + (chargeStartX - chargeTargetX) * t;
        by = chargeTargetY + (172 - chargeTargetY) * t;
        if (actionTimer <= 0) {
          by = 172;
          bossAction = 'patrol';
          actionTimer = phase === 1 ? 1.25 : 1.05;
        }
      } else if (bossAction === 'food_barrage') {
        bx += (worldW * 0.5 - bx) * Math.min(1, dt * 3);
        barrageTimer -= dt;
        if (barrageTimer <= 0 && barrageWaveCount > 0) {
          barrageWaveCount--;
          barrageTimer = 0.58;
          const kinds: FoodKind[] = ['burger', 'pizza', 'drumstick', 'bigcheese', 'brawl_card'];
          const fanAngles = [-0.45, 0, 0.45];
          for (let f = 0; f < fanAngles.length; f++) {
            const ang = Math.PI * 0.5 + fanAngles[f];
            const spd = phase === 3 ? 200 : 180;
            const kind = kinds[(barrageWaveCount + f) % kinds.length];
            projectiles.push({
              x: bx + (f - 1) * 24,
              y: by + 32,
              vx: Math.cos(ang) * spd,
              vy: Math.sin(ang) * spd,
              kind,
              cardVariant: f % 3,
              r: kind === 'brawl_card' ? 21 : 27,
              rot: 0,
              vrot: (f % 2 === 0 ? 1 : -1) * 4,
            });
          }
          sfx.throwKnife();
        }
        if (actionTimer <= 0) {
          bossAction = 'patrol';
          actionTimer = 1.2;
        }
      } else if (bossAction === 'sky_bombard') {
        bossSquashX = 1.18;
        bossSquashY = 0.85;
        if (actionTimer <= 0) {
          bossAction = 'patrol';
          actionTimer = phase === 3 ? 1.05 : 1.25;
        }
      } else if (bossAction === 'laser_prepare') {
        bx += (worldW * 0.5 - bx) * Math.min(1, dt * 3.2);
        stompJumpY = 0;
        if (actionTimer <= 0) {
          bossAction = 'laser_fire';
          actionTimer = phase === 3 ? 2.25 : 1.95;
          laserSweepTime = 0;
          sfx.laser();
        }
      } else if (bossAction === 'laser_fire') {
        laserSweepTime += dt;
        const eyes = getEyePositions();
        const sweepAmp = phase === 1 ? 0.65 : phase === 2 ? 0.74 : 0.82;
        const sweepSpeed = phase === 3 ? 1.75 : 1.5;
        const sweepAngle =
          Math.PI * 0.5 + Math.sin(laserSweepTime * sweepSpeed) * sweepAmp;
        const beamSpread = 0.045;

        const leftBeam = computeLaserBeam(
          eyes.left.x,
          eyes.left.y,
          sweepAngle + beamSpread,
          980
        );
        const rightBeam = computeLaserBeam(
          eyes.right.x,
          eyes.right.y,
          sweepAngle - beamSpread,
          980
        );

        activeBeams = [
          { x1: eyes.left.x, y1: eyes.left.y, x2: leftBeam.x2, y2: leftBeam.y2 },
          { x1: eyes.right.x, y1: eyes.right.y, x2: rightBeam.x2, y2: rightBeam.y2 },
        ];

        for (const beamResult of [leftBeam, rightBeam]) {
          if (beamResult.hitWall) {
            beamResult.hitWall.hitGlow = 1;
            if (Math.random() < 0.45) {
              cp.spawn(
                beamResult.x2,
                beamResult.y2,
                (Math.random() - 0.5) * 140,
                -40 - Math.random() * 80,
                phase >= 2 ? '#38bdf8' : '#fbbf24',
                4,
                0.26,
                0
              );
            }
          }
        }

        const beamHitDist = phase >= 2 ? 20 : 14;
        if (invuln <= 0) {
          for (const beam of activeBeams) {
            const dist = pointToSegmentDist(px, py, beam.x1, beam.y1, beam.x2, beam.y2);
            if (dist < beamHitDist) {
              if (!g.tryAbsorbArmorHit?.()) {
                lives--;
                sfx.hit();
              }
              invuln = 1.75;
              g.shake.add(0.48);
              cp.burst(px, py, phase >= 2 ? '#38bdf8' : '#fb7185', 16);
              break;
            }
          }
        }

        if (actionTimer <= 0) {
          activeBeams = [];
          for (const w of coverWalls) w.retracting = true;
          bossAction = 'laser_recover';
          actionTimer = 0.6;
        }
      } else if (bossAction === 'laser_recover') {
        if (actionTimer <= 0) {
          bossAction = 'patrol';
          actionTimer = phase === 1 ? 1.25 : phase === 2 ? 1.1 : 0.95;
        }
      }

      for (let i = projectiles.length - 1; i >= 0; i--) {
        const pr = projectiles[i];
        pr.x += pr.vx * dt;
        pr.y += pr.vy * dt;
        pr.rot += pr.vrot * dt;

        let blockedByWall = false;
        for (const w of coverWalls) {
          if (w.rise > 0.4 && circleRectIntersect(pr.x, pr.y, pr.r * 0.75, w.x, w.y, w.w, w.h)) {
            w.hitGlow = 0.7;
            cp.burst(pr.x, pr.y, '#fde68a', 7);
            projectiles.splice(i, 1);
            blockedByWall = true;
            break;
          }
        }
        if (blockedByWall) continue;

        const distToPlayer = Math.hypot(pr.x - px, pr.y - py);
        const attackCategory = pr.kind === 'brawl_card' ? 'brawl_card' : 'food';
        if (distToPlayer < pr.r + 20 && canBossShieldBlock(bossShield, attackCategory)) {
          projectiles.splice(i, 1);
          sfx.armorBlock();
          cp.burst(pr.x, pr.y, '#7dd3fc', 10);
          continue;
        }
        if (invuln <= 0 && distToPlayer < pr.r + 6) {
          if (!g.tryAbsorbArmorHit?.()) {
            lives--;
            sfx.hit();
          }
          invuln = 1.65;
          projectiles.splice(i, 1);
          g.shake.add(0.45);
          cp.burst(px, py, '#fb7185', 14);
          continue;
        }

        if (
          pr.x < -55 ||
          pr.x > worldW + 55 ||
          pr.y < -55 ||
          pr.y > worldH + 55
        ) {
          projectiles.splice(i, 1);
        }
      }

      for (let i = shockwaves.length - 1; i >= 0; i--) {
        const sw = shockwaves[i];
        sw.r += sw.speed * dt;
        if (!sw.hitPlayer && invuln <= 0) {
          const dist = Math.hypot(px - sw.cx, py - sw.cy);
          if (Math.abs(dist - sw.r) < 12) {
            sw.hitPlayer = true;
            if (canBossShieldBlock(bossShield, 'shockwave')) {
              bossShield.blockedCount++;
              sfx.armorBlock();
              cp.burst(px, py, '#7dd3fc', 12);
            } else {
              if (!g.tryAbsorbArmorHit?.()) {
                lives--;
                sfx.hit();
              }
              invuln = 1.65;
              g.shake.add(0.42);
              cp.burst(px, py, '#fb7185', 12);
            }
          }
        }
        if (sw.r > sw.maxR) shockwaves.splice(i, 1);
      }

      if (lives <= 0) {
        done = true;
        g.callbacks.onLose(
          Math.round((bossMaxHp - bossHp) * 35),
          `Могучий Лорд Мышь устоял Осталось ${Math.ceil(bossHp)} HP`
        );
        return;
      }

      g.callbacks.onHudUpdate({
        score: Math.round(bossMaxHp - bossHp),
        target: bossMaxHp,
        progressLabel: `Лорд Мышь ${Math.round((bossHp / bossMaxHp) * 100)}%`,
        hp: lives,
        maxHp: maxLives,
        bossHp: Math.ceil(bossHp),
        bossMaxHp,
        bossPhase: phase,
        shieldActive: bossShield.activeTimer > 0,
        shieldCooldownRatio: getBossShieldCooldownRatio(bossShield),
      });
    },
    render(c, g) {
      const quakeDx = floorQuakeTimer > 0 ? Math.sin(elapsed * 75) * 4.5 : 0;
      const quakeDy = floorQuakeTimer > 0 ? Math.cos(elapsed * 68) * 3.5 : 0;

      c.save();
      c.translate(-cam.x + quakeDx, -cam.y + quakeDy);

      // Anor Londo Gothic Cathedral Hall floor, stained rose windows, carpet & iron braziers
      drawGothicCathedralHall(c, worldW, worldH, elapsed, phase, floorQuakeTimer > 0);

      // Glowing Stomp Floor Fissure Cracks
      for (const fc of floorCracks) {
        c.save();
        c.globalAlpha = Math.min(0.85, fc.life / 1.5);
        c.strokeStyle = '#fb923c';
        c.lineWidth = 2.8;
        c.beginPath();
        c.moveTo(fc.x - 46, fc.y + 8);
        c.lineTo(fc.x - 16, fc.y - 4);
        c.lineTo(fc.x, fc.y + 6);
        c.lineTo(fc.x + 20, fc.y - 6);
        c.lineTo(fc.x + 48, fc.y + 10);
        c.stroke();
        c.restore();
      }

      if (phase === 4) {
        const glow = c.createRadialGradient(
          worldW * 0.5,
          worldH * 0.54,
          10,
          worldW * 0.5,
          worldH * 0.54,
          240
        );
        glow.addColorStop(0, 'rgba(251, 113, 133, 0.35)');
        glow.addColorStop(1, 'transparent');
        c.fillStyle = glow;
        c.fillRect(0, 0, worldW, worldH);

        c.strokeStyle = '#fcd34d';
        c.lineWidth = 4;
        for (const s of cageShards) {
          c.save();
          c.translate(s.x, s.y);
          c.rotate(s.rot);
          c.beginPath();
          c.moveTo(0, -s.len / 2);
          c.lineTo(0, s.len / 2);
          c.stroke();
          c.restore();
        }

        if (bx < worldW + 140 && by > -140) {
          c.save();
          c.translate(bx, by);
          c.rotate(bossSpin);
          c.scale(bossScale, bossScale);
          drawNakedFatLordMouse(c, 0, 0, 1.15, 3, elapsed, { raging: true });
          c.restore();
        }

        const hop = Math.abs(Math.sin(finaleTimer * 10)) * 7;
        const girlMoving = Math.abs(px - (worldW * 0.5 - 32)) > 4 || hop > 1;
        const simonMoving = Math.abs(simonX - (worldW * 0.5 + 32)) > 4 || hop > 1;
        drawHumanoidAvatar(c, px, py - hop, 1.15, g.profile, {
          walkPhase: finaleTimer * 1.4,
          moving: girlMoving,
        });
        drawNpcHumanoidAvatar(c, simonX, simonY - hop, 1.15, 'simon', '#2563eb', '#fbbf24', {
          walkPhase: finaleTimer * 1.4 + 0.5,
          moving: simonMoving,
          hideLabel: true,
        });

        if (Math.abs(simonX - px) < 90) {
          drawHeartShape(c, (px + simonX) / 2, py - 42 - hop * 0.5, 24, '#fb7185');
        }

        for (const h of hearts) {
          c.globalAlpha = Math.max(0, h.life / h.maxLife);
          drawHeartShape(c, h.x, h.y, h.size, h.color);
        }
        c.globalAlpha = 1;
        c.restore();
        return;
      }

      // Simon in brass cage at top of Dojo Hall
      const cageR = 17;
      drawCharacterAvatarOnCanvas(c, cageX, cageY, cageR, 'simon', {
        ringColor: '#fbbf24',
      });
      c.strokeStyle = '#f59e0b';
      c.lineWidth = 2.6;
      c.strokeRect(
        cageX - cageR - 5,
        cageY - cageR - 5,
        (cageR + 5) * 2,
        (cageR + 5) * 2
      );
      for (let b = -2; b <= 2; b++) {
        c.beginPath();
        c.moveTo(cageX + b * (cageR * 0.42), cageY - cageR - 5);
        c.lineTo(cageX + b * (cageR * 0.42), cageY + cageR + 5);
        c.stroke();
      }

      // Belly charge lane warning
      if (bossAction === 'charge_windup') {
        c.save();
        c.strokeStyle = 'rgba(251, 113, 133, 0.72)';
        c.lineWidth = 44;
        c.lineCap = 'round';
        c.beginPath();
        c.moveTo(chargeStartX, chargeStartY);
        c.lineTo(chargeTargetX, chargeTargetY);
        c.stroke();
        c.strokeStyle = '#fde047';
        c.lineWidth = 3;
        c.setLineDash([8, 8]);
        c.stroke();
        c.restore();
      }

      // Sky Giant Food Bombardment landing targets + huge falling burgers/pizzas/drumsticks
      for (const sd of skyDrops) {
        c.save();
        c.strokeStyle = 'rgba(251, 113, 133, 0.85)';
        c.fillStyle = 'rgba(251, 113, 133, 0.22)';
        c.lineWidth = 2.5;
        c.beginPath();
        c.arc(sd.x, sd.y, 40, 0, Math.PI * 2);
        c.fill();
        c.stroke();
        if (sd.timer < 0.45) {
          const dropY = sd.y - sd.timer * 720;
          if (sd.kind === 'burger') drawGiantBurger(c, sd.x, dropY, 26, elapsed * 4);
          else if (sd.kind === 'pizza') drawGiantPizzaSlice(c, sd.x, dropY, 26, elapsed * 4);
          else drawGiantDrumstick(c, sd.x, dropY, 26, elapsed * 4);
        }
        c.restore();
      }

      for (const sw of shockwaves) {
        const fade = Math.max(0.15, 1 - sw.r / sw.maxR);
        c.save();
        c.strokeStyle = `rgba(251, 113, 133, ${0.85 * fade})`;
        c.lineWidth = 8;
        c.beginPath();
        c.arc(sw.cx, sw.cy, sw.r, 0, Math.PI * 2);
        c.stroke();
        c.strokeStyle = `rgba(253, 224, 71, ${0.65 * fade})`;
        c.lineWidth = 2.5;
        c.beginPath();
        c.arc(sw.cx, sw.cy, Math.max(4, sw.r - 4), 0, Math.PI * 2);
        c.stroke();
        c.restore();
      }

      if (bossAction === 'stomp_windup') {
        const dur = phase === 3 ? 0.9 : 1.05;
        const prog = Math.max(0, Math.min(1, 1 - actionTimer / dur));
        c.save();
        c.strokeStyle = 'rgba(251, 191, 36, 0.85)';
        c.lineWidth = 3;
        c.setLineDash([8, 6]);
        c.beginPath();
        c.arc(bx, by + 56, 36 + prog * 56, 0, Math.PI * 2);
        c.stroke();
        c.restore();
      }

      for (const hh of healHearts) {
        drawHeartShape(c, hh.x, hh.y + Math.sin(elapsed * 5) * 3, 13, '#4ade80');
      }

      const shadowScale = Math.max(0.55, 1 + stompJumpY / 45);
      c.fillStyle = 'rgba(0, 0, 0, 0.4)';
      c.beginPath();
      c.ellipse(bx, by + 66, 76 * shadowScale, 18 * shadowScale, 0, 0, Math.PI * 2);
      c.fill();

      for (const w of coverWalls) {
        const drawH = w.h * w.rise;
        const drawY = w.y + (w.h - drawH);

        c.fillStyle = 'rgba(0,0,0,0.45)';
        c.beginPath();
        c.roundRect(w.x - 3, w.y + w.h - 4, w.w + 6, 10, 5);
        c.fill();

        const wg = c.createLinearGradient(w.x, drawY, w.x, drawY + drawH);
        wg.addColorStop(0, w.hitGlow > 0.1 ? '#fef08a' : '#785a50');
        wg.addColorStop(0.28, '#4e3832');
        wg.addColorStop(1, '#2b1d1b');
        c.fillStyle = wg;
        c.strokeStyle = w.hitGlow > 0.1 ? '#fbbf24' : '#d6a377';
        c.lineWidth = 2.5;
        c.beginPath();
        c.roundRect(w.x, drawY, w.w, drawH, 7);
        c.fill();
        c.stroke();

        if (w.rise > 0.5) {
          c.strokeStyle = 'rgba(254, 243, 199, 0.2)';
          c.lineWidth = 1.5;
          c.beginPath();
          c.moveTo(w.x + w.w * 0.33, drawY + 4);
          c.lineTo(w.x + w.w * 0.33, drawY + drawH - 4);
          c.moveTo(w.x + w.w * 0.66, drawY + 4);
          c.lineTo(w.x + w.w * 0.66, drawY + drawH - 4);
          c.stroke();
        }
      }

      if (bossAction === 'laser_prepare') {
        const prepDur = phase === 3 ? 1.55 : 1.75;
        const chargeProg = Math.max(0, Math.min(1, 1 - actionTimer / prepDur));
        const eyes = getEyePositions();
        c.save();
        c.strokeStyle = `rgba(251, 113, 133, ${0.35 + chargeProg * 0.5})`;
        c.lineWidth = 2;
        c.setLineDash([7, 7]);
        for (const eye of [eyes.left, eyes.right]) {
          const preview = computeLaserBeam(eye.x, eye.y, Math.PI * 0.5, 920);
          c.beginPath();
          c.moveTo(eye.x, eye.y);
          c.lineTo(preview.x2, preview.y2);
          c.stroke();
        }
        c.restore();

        c.fillStyle = 'rgba(254, 243, 199, 0.92)';
        c.font = '800 14px Manrope, sans-serif';
        c.textAlign = 'center';
        const hintX = Math.max(cam.x + 110, Math.min(cam.x + g.width - 110, worldW * 0.5));
        c.fillText('ПРЯЧЬСЯ ЗА СТЕНУ', hintX, 294);
      }

      for (const pm of pigMinions) {
        drawPigCharacter(c, pm.x, pm.y, {
          pose: 'hindlegs',
          walkPhase: elapsed * 12,
          angry: true,
          hitFlash: pm.hitFlash > 0,
          hp: pm.hp,
          maxHp: pm.maxHp,
        });
      }

      for (const m of minions) {
        if (!m.chieftain && m.id % 2 === 0) {
          drawWolfEnemy(
            c,
            m.x,
            m.y,
            elapsed,
            m.hitFlash > 0,
            m.x < px ? 1 : -1,
            Math.ceil(m.hp),
            m.maxHp
          );
        } else {
          drawArmoredPig(
            c,
            m.x,
            m.y,
            elapsed,
            m.hitFlash > 0,
            m.hp,
            m.maxHp,
            m.chieftain
          );
        }
      }

      const stompDur = phase === 3 ? 0.9 : 1.05;
      const footLift =
        bossAction === 'stomp_windup'
          ? Math.min(1, Math.max(0, (stompDur - actionTimer) / 0.42)) * 22
          : 0;
      const prepDur = phase === 3 ? 1.55 : 1.75;
      const eyeCharge =
        bossAction === 'laser_prepare' ? 1 - actionTimer / prepDur : 0;

      c.save();
      c.translate(bx, by + stompJumpY);
      c.scale(bossSquashX, bossSquashY);
      drawNakedFatLordMouse(
        c,
        0,
        0,
        (phase === 3 ? 1.12 : 1) * 1.15,
        phase,
        elapsed,
        {
          hitFlash: bossHitFlash > 0,
          stompOffset: -footLift * 0.45,
          raging:
            phase === 3 ||
            bossAction === 'laser_fire' ||
            bossAction === 'belly_charge',
          invulnerable: invulnStandTimer > 0,
          action: bossAction,
        }
      );
      c.restore();

      if (invulnStandTimer > 0) {
        c.save();
        c.fillStyle = '#e0f2fe';
        c.strokeStyle = '#0284c7';
        c.lineWidth = 2;
        c.font = '900 12px Manrope, sans-serif';
        c.textAlign = 'center';
        c.fillText(`НЕУЯЗВИМ ${invulnStandTimer.toFixed(1)}с`, bx, by - 96);
        c.restore();
      }

      if (eyeCharge > 0 || bossAction === 'laser_fire') {
        const eyes = getEyePositions();
        const glowAlpha = bossAction === 'laser_fire' ? 1 : Math.min(1, eyeCharge);
        const orbR = bossAction === 'laser_fire' ? (phase >= 2 ? 10 : 7) : 3.5 + glowAlpha * 5.5;
        const isBlue = phase >= 2;
        for (const eye of [eyes.left, eyes.right]) {
          const eg = c.createRadialGradient(eye.x, eye.y, 1, eye.x, eye.y, orbR * 2.5);
          eg.addColorStop(0, isBlue ? '#e0f2fe' : '#fef08a');
          eg.addColorStop(0.5, isBlue ? `rgba(56, 189, 248, ${0.9 * glowAlpha})` : `rgba(244, 63, 94, ${0.85 * glowAlpha})`);
          eg.addColorStop(1, 'transparent');
          c.fillStyle = eg;
          c.beginPath();
          c.arc(eye.x, eye.y, orbR * 2.5, 0, Math.PI * 2);
          c.fill();
        }
      }

      if (phaseTransitionTimer > 0) {
        const pProg = 1 - phaseTransitionTimer / 1.2;
        c.save();
        c.strokeStyle =
          phase === 3
            ? `rgba(239, 68, 68, ${(1 - pProg).toFixed(2)})`
            : `rgba(56, 189, 248, ${(1 - pProg).toFixed(2)})`;
        c.lineWidth = 7;
        c.beginPath();
        c.arc(bx, by, 45 + pProg * 230, 0, Math.PI * 2);
        c.stroke();
        c.restore();
      }

      // Strict On-Boss Speech Bubble anchored cleanly beside Lord Mouse head within visible viewport
      if (speechTimer > 0 && introTimer <= 0) {
        const bubbleSide: 'left' | 'right' = bx > cam.x + g.width * 0.5 ? 'left' : 'right';
        const anchorShift = bubbleSide === 'left' ? -24 : 24;
        drawBossSpeechBubble(c, bx + anchorShift, by - 58, activeSpeech, worldW, {
          speakerName: 'Лорд Мышь',
          accentColor: '#fb7185',
          alpha: Math.min(1, speechTimer * 2),
          preferSide: bubbleSide,
          minX: cam.x + 12,
          maxX: cam.x + g.width - 12,
          minY: cam.y + 46,
        });
      }

      if (bossAction === 'throw_windup') {
        const hx = bx + 68;
        const hy = by - 32;
        if (pendingThrowKind === 'burger') drawGiantBurger(c, hx, hy, 22, elapsed);
        else if (pendingThrowKind === 'pizza') drawGiantPizzaSlice(c, hx, hy, 22, elapsed * 3);
        else if (pendingThrowKind === 'drumstick') drawGiantDrumstick(c, hx, hy, 22, elapsed * 3);
        else if (pendingThrowKind === 'brawl_card') drawBrawlPhotoCard(c, hx, hy, 18, elapsed * 3, 0);
        else if (pendingThrowKind === 'gold_cheese') drawCuteCheeseWedge(c, hx, hy, 18, elapsed * 3);
        else drawCuteCheeseWedge(c, hx, hy, 24, elapsed * 3);
      }

      for (const beam of activeBeams) {
        const isBlueLaser = phase >= 2;
        c.save();
        c.lineCap = 'round';
        c.strokeStyle = isBlueLaser ? 'rgba(2, 132, 199, 0.48)' : 'rgba(244, 63, 94, 0.45)';
        c.lineWidth = isBlueLaser ? 36 : 18;
        c.beginPath();
        c.moveTo(beam.x1, beam.y1);
        c.lineTo(beam.x2, beam.y2);
        c.stroke();
        c.strokeStyle = isBlueLaser ? '#38bdf8' : '#fb7185';
        c.lineWidth = isBlueLaser ? 18 : 9;
        c.stroke();
        c.strokeStyle = isBlueLaser ? '#e0f2fe' : '#fef9c3';
        c.lineWidth = isBlueLaser ? 7 : 3.5;
        c.stroke();

        c.fillStyle = isBlueLaser ? '#e0f2fe' : '#fef08a';
        c.beginPath();
        c.arc(beam.x2, beam.y2, (isBlueLaser ? 11 : 7) + Math.sin(elapsed * 30) * 2, 0, Math.PI * 2);
        c.fill();
        c.restore();
      }

      for (const mo of minionOrbs) {
        c.fillStyle = '#fb7185';
        c.beginPath();
        c.arc(mo.x, mo.y, mo.r, 0, Math.PI * 2);
        c.fill();
        c.fillStyle = '#fef08a';
        c.beginPath();
        c.arc(mo.x, mo.y, mo.r * 0.45, 0, Math.PI * 2);
        c.fill();
      }

      renderWeaponCombat(c, weaponCombat, elapsed);

      for (const pr of projectiles) {
        if (pr.kind === 'brawl_card') {
          drawBrawlPhotoCard(c, pr.x, pr.y, pr.r, pr.rot, pr.cardVariant ?? 0);
        } else if (pr.kind === 'gold_cheese') {
          c.strokeStyle = '#fde047';
          c.lineWidth = 3;
          c.beginPath();
          c.arc(pr.x, pr.y, pr.r + 4, 0, Math.PI * 2);
          c.stroke();
          drawCuteCheeseWedge(c, pr.x, pr.y, pr.r, pr.rot);
        } else if (pr.kind === 'burger') {
          drawGiantBurger(c, pr.x, pr.y, pr.r, pr.rot);
        } else if (pr.kind === 'pizza') {
          drawGiantPizzaSlice(c, pr.x, pr.y, pr.r, pr.rot);
        } else if (pr.kind === 'drumstick') {
          drawGiantDrumstick(c, pr.x, pr.y, pr.r, pr.rot);
        } else {
          c.strokeStyle = 'rgba(244, 63, 94, 0.72)';
          c.lineWidth = 3;
          c.beginPath();
          c.arc(pr.x, pr.y, pr.r + 3, 0, Math.PI * 2);
          c.stroke();
          drawCuteCheeseWedge(c, pr.x, pr.y, pr.r, pr.rot);
        }
      }

      c.fillStyle = 'rgba(0,0,0,0.32)';
      c.beginPath();
      c.ellipse(px, py + 19, 16, 6, 0, 0, Math.PI * 2);
      c.fill();

      drawHumanoidAvatar(c, px, py, 0.96, g.profile, {
        walkPhase,
        moving: playerMoving,
        hitFlash: invuln > 0 && Math.floor(invuln * 14) % 2 === 0,
      });

      drawDetailedBossShield(c, px, py, elapsed, bossShield);

      c.restore();

      if (introTimer > 0) {
        drawBossIntroBanner(
          c,
          g.width,
          g.height,
          introTimer,
          2.25,
          'БОСС',
          'ЛОРД МЫШЬ · ВЛАДЫКА ЦИТАДЕЛИ',
          '#fb7185'
        );
      }
    },
  };
}

