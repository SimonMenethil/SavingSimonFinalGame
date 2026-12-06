import { CHARACTERS } from '../../data/characters';
import { sfx } from '../../utils/audio';
import {
  drawCharacterAvatarOnCanvas,
  drawPlayerAvatarOnCanvas,
} from '../../utils/avatarRenderer';
import {
  drawArcaneEnemyShip,
  drawBossIntroBanner,
  drawBossSpeechBubble,
  drawBrazier,
  drawCartoonBomb,
  drawChitinScarab,
  drawCobblestoneFloor,
  drawCrystalGem,
  drawDetailedCentipedeSegment,
  drawDetailedBossShield,
  drawDetailedSpiderEnemy,
  drawHeartShape,
  drawHeavyBrute,
  drawHumanoidAvatar,
  drawHumanoidEnemy,
  drawKnightEnemy,
  drawPlayerMiniShip,
  drawStarShape,
  drawVoidBatImp,
} from './art';
import {
  buildMinecartWave,
  canBossShieldBlock,
  createBossShieldState,
  createCamera,
  getBossShieldCooldownRatio,
  getMoveAxis,
  getNextSpiderMove,
  isActionHeld,
  isActionPressed,
  isShieldPressed,
  MinecartHazardKind,
  SPIDER_BOSS_CONFIG,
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
  renderWeaponCombat,
  syncCombatAssistants,
  updateWeaponCombat,
  WeaponTarget,
} from './weapons';

// 6. BLADE DASH ARENA (1280x1040 Wide Dojo Courtyard: Exact 100 Escalating Enemies, Full-Power Kill-Evolving Dashes & Tier Colors at 16/32/48 Kills)
export function createBladeDashGame(ctx: MiniGameContext): MiniGameInstance {
  const worldW = 1280;
  const worldH = 1040;
  const targetKills = 100;
  let kills = 0;
  let px = worldW / 2;
  let py = worldH * 0.62;
  const cam = createCamera(worldW, worldH, ctx.width, ctx.height, px - ctx.width * 0.5, py - ctx.height * 0.5);
  let walkPhase = 0;
  let isMoving = false;
  let dashTimer = 0;
  let dashCd = 0;
  let dashVx = 0;
  let dashVy = 0;
  let dashDurCurrent = 0.22;
  let slashArcTimer = 0;
  let slashArcMax = 0.26;
  let slashAngle = -Math.PI / 2;
  let slashRadiusCurrent = 52;
  let lastDirX = 0;
  let lastDirY = -1;
  let slowTimer = 0;
  const maxLives = 5;
  let lives = maxLives;
  let invuln = 0;
  let hyperGuardTimer = 0;
  let barrierReady = false;
  let barrierRechargeProgress = 0;
  let lastTier = 0;
  let upgradeBannerTimer = 0;
  let upgradeBannerTitle = '';
  let upgradeBannerSub = '';
  let elapsed = 0;
  let spawnTimer = 0.95;
  let done = false;

  const combat = createWeaponCombat();

  const TIER_THEMES = [
    {
      name: 'ЗАКАЛКА',
      banner: 'БАЗОВЫЙ КЛИНОК',
      primary: '#fde047',
      secondary: '#fb923c',
      core: '#fffbeb',
      glow: 'rgba(253, 224, 71, 0.55)',
      shield: 'rgba(253, 224, 71, 0.34)',
    },
    {
      name: 'ЛАЗУРЬ I',
      banner: 'УСИЛЕНИЕ I · 16 УБИЙСТВ: ЛАЗУРНЫЙ ВИХРЬ',
      primary: '#38bdf8',
      secondary: '#22d3ee',
      core: '#ecfeff',
      glow: 'rgba(56, 189, 248, 0.68)',
      shield: 'rgba(56, 189, 248, 0.45)',
    },
    {
      name: 'АМЕТИСТ II',
      banner: 'УСИЛЕНИЕ II · 32 УБИЙСТВА: АМЕТИСТОВЫЙ ШТОРМ',
      primary: '#c084fc',
      secondary: '#e879f9',
      core: '#fdf4ff',
      glow: 'rgba(192, 132, 252, 0.78)',
      shield: 'rgba(192, 132, 252, 0.55)',
    },
    {
      name: 'СОЛНЦЕ III',
      banner: 'УСИЛЕНИЕ III · 48 УБИЙСТВ: БАГРОВОЕ СОЛНЦЕ',
      primary: '#fb7185',
      secondary: '#fde047',
      core: '#fff1f2',
      glow: 'rgba(251, 113, 133, 0.88)',
      shield: 'rgba(251, 113, 133, 0.65)',
    },
  ] as const;

  function getTier(k: number): 0 | 1 | 2 | 3 {
    if (k >= 48) return 3;
    if (k >= 32) return 2;
    if (k >= 16) return 1;
    return 0;
  }

  function getDashStats(k: number) {
    const tier = getTier(k);
    const dashSpeed = 760 + k * 5 + tier * 55;
    const dashDur = 0.22 + tier * 0.025 + k * 0.0005;
    const dashCooldown = Math.max(0.15, 0.24 - tier * 0.028);
    const slashRadius = 50 + k * 0.65 + tier * 9;
    const hyperLinger = 0.12 + k * 0.009 + tier * 0.12;
    const rechargeThreshold = tier >= 3 ? 4 : tier === 2 ? 6 : 8;
    return {
      tier,
      dashSpeed,
      dashDur,
      dashCooldown,
      slashRadius,
      hyperLinger,
      rechargeThreshold,
    };
  }

  interface AfterImage {
    x: number;
    y: number;
    life: number;
    maxLife: number;
    angle: number;
    tier: 0 | 1 | 2 | 3;
  }
  interface DashRing {
    x: number;
    y: number;
    r: number;
    maxR: number;
    life: number;
    maxLife: number;
    tier: 0 | 1 | 2 | 3;
  }
  const afterimages: AfterImage[] = [];
  const dashRings: DashRing[] = [];

  type EnemyKind =
    | 'swordsman'
    | 'archer'
    | 'brute'
    | 'charger'
    | 'spider'
    | 'big_spider'
    | 'knight'
    | 'bomber';
  interface ArenaEnemy {
    id: number;
    x: number;
    y: number;
    vx: number;
    vy: number;
    hp: number;
    maxHp: number;
    kind: EnemyKind;
    state: 'move' | 'windup' | 'charge' | 'ko';
    stateTimer: number;
    aimX: number;
    aimY: number;
    walkPhase: number;
    hitFlash: number;
    dashedThisSwing: boolean;
  }
  interface EnemyBolt {
    x: number;
    y: number;
    vx: number;
    vy: number;
    kind: 'bolt' | 'web';
  }
  interface ArcBomb {
    sx: number;
    sy: number;
    tx: number;
    ty: number;
    t: number;
    dur: number;
  }
  interface BruteShockwave {
    x: number;
    y: number;
    r: number;
    maxR: number;
    hit: boolean;
  }
  let nextEnemyId = 1;
  const enemies: ArenaEnemy[] = [];
  const enemyBolts: EnemyBolt[] = [];
  const arcBombs: ArcBomb[] = [];
  const slamWaves: BruteShockwave[] = [];

  function shuffleGroup(arr: EnemyKind[]): EnemyKind[] {
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  }

  // Exact 100-enemy escalating roster: weak mobs first, heavies & elites swarm heavily as kills climb
  const enemyQueue: EnemyKind[] = [
    // Wave 1 (24 light enemies)
    ...shuffleGroup([
      'swordsman', 'swordsman', 'swordsman', 'swordsman', 'swordsman', 'swordsman',
      'swordsman', 'swordsman', 'swordsman', 'swordsman', 'swordsman', 'swordsman',
      'swordsman', 'swordsman', 'archer', 'archer', 'archer', 'archer', 'archer',
      'charger', 'charger', 'charger', 'charger', 'charger',
    ]),
    // Wave 2 (26 intermediate enemies: spiders & bombers enter)
    ...shuffleGroup([
      'swordsman', 'swordsman', 'swordsman', 'swordsman', 'swordsman', 'swordsman',
      'archer', 'archer', 'archer', 'archer', 'archer',
      'charger', 'charger', 'charger', 'charger', 'charger',
      'spider', 'spider', 'spider', 'spider', 'spider', 'spider',
      'bomber', 'bomber', 'bomber', 'bomber',
    ]),
    // Wave 3 (26 heavy squad: brutes, knights & first giant spiders)
    ...shuffleGroup([
      'spider', 'spider', 'spider', 'spider', 'spider', 'spider',
      'bomber', 'bomber', 'bomber', 'bomber', 'bomber',
      'brute', 'brute', 'brute', 'brute', 'brute', 'brute', 'brute',
      'knight', 'knight', 'knight', 'knight', 'knight',
      'big_spider', 'big_spider', 'big_spider',
    ]),
    // Wave 4 (24 elite finale: knights, giant spiders, brutes & bombers)
    ...shuffleGroup([
      'knight', 'knight', 'knight', 'knight', 'knight', 'knight', 'knight',
      'big_spider', 'big_spider', 'big_spider', 'big_spider', 'big_spider', 'big_spider', 'big_spider',
      'brute', 'brute', 'brute', 'brute', 'brute', 'brute',
      'bomber', 'bomber', 'bomber', 'bomber',
    ]),
  ];

  function spawnEnemyFromQueue() {
    const kind = enemyQueue.shift();
    if (!kind) return;
    const edge = Math.floor(Math.random() * 4);
    let x = worldW / 2;
    let y = 76;
    if (edge === 0) {
      x = 64 + Math.random() * (worldW - 128);
      y = 74;
    } else if (edge === 1) {
      x = 64 + Math.random() * (worldW - 128);
      y = worldH - 48;
    } else if (edge === 2) {
      x = 48;
      y = 95 + Math.random() * (worldH - 180);
    } else {
      x = worldW - 48;
      y = 95 + Math.random() * (worldH - 180);
    }
    const maxHp =
      kind === 'knight' || kind === 'big_spider' || kind === 'brute'
        ? 3
        : kind === 'spider' || kind === 'bomber'
        ? 2
        : 1;
    enemies.push({
      id: nextEnemyId++,
      x,
      y,
      vx: 0,
      vy: 0,
      hp: maxHp,
      maxHp,
      kind,
      state: 'move',
      stateTimer: 1.1 + Math.random() * 0.9,
      aimX: 0,
      aimY: 1,
      walkPhase: Math.random() * 4,
      hitFlash: 0,
      dashedThisSwing: false,
    });
  }

  // Calm opening: start with 4 light enemies
  for (let i = 0; i < 4; i++) spawnEnemyFromQueue();

  function registerKill(g: MiniGameContext) {
    kills++;
    const stats = getDashStats(kills);
    const theme = TIER_THEMES[stats.tier];

    if (stats.tier > lastTier) {
      lastTier = stats.tier;
      barrierReady = true;
      barrierRechargeProgress = 0;
      hyperGuardTimer = Math.max(hyperGuardTimer, 1.45);
      upgradeBannerTimer = 2.6;
      upgradeBannerTitle = theme.banner;
      upgradeBannerSub =
        stats.tier === 1
          ? 'Дальность рывка и атаки увеличена · Гипер-барьер активен!'
          : stats.tier === 2
          ? 'Атаки режут бомбы в воздухе · Мощный гипер-щит!'
          : 'Максимум дистанции вихря и солнечная гипер-защита!';
      sfx.phaseShift();
      g.shake.add(0.45);
      g.particles.burst(px - cam.x, py - cam.y, theme.primary, 28, 220, 4);
      dashRings.push({
        x: px,
        y: py,
        r: 20,
        maxR: 135,
        life: 0.48,
        maxLife: 0.48,
        tier: stats.tier,
      });
    } else if (stats.tier >= 1 && !barrierReady) {
      barrierRechargeProgress++;
      if (barrierRechargeProgress >= stats.rechargeThreshold) {
        barrierReady = true;
        barrierRechargeProgress = 0;
        sfx.runeSuccess();
        g.particles.burst(px - cam.x, py - cam.y, theme.secondary, 14, 150, 3);
      }
    }
  }

  return {
    update(dt, input, g) {
      if (done) return;
      elapsed += dt;
      invuln = Math.max(0, invuln - dt);
      hyperGuardTimer = Math.max(0, hyperGuardTimer - dt);
      upgradeBannerTimer = Math.max(0, upgradeBannerTimer - dt);
      dashTimer = Math.max(0, dashTimer - dt);
      dashCd = Math.max(0, dashCd - dt);
      slashArcTimer = Math.max(0, slashArcTimer - dt);
      slowTimer = Math.max(0, slowTimer - dt);
      isMoving = false;

      const dashStats = getDashStats(kills);
      const activeTheme = TIER_THEMES[dashStats.tier];

      const ptr = toWorldCoords(cam, input.pointerX, input.pointerY);
      const move = getMoveAxis(input);
      if (Math.hypot(move.x, move.y) > 0.1) {
        const len = Math.hypot(move.x, move.y);
        lastDirX = move.x / len;
        lastDirY = move.y / len;
      }

      const triggerDash =
        input.actionButtonJustPressed ||
        input.justPressedKeys.has('Space') ||
        input.pointerJustPressed;
      if (triggerDash && dashCd <= 0) {
        let dirX = lastDirX;
        let dirY = lastDirY;
        if (input.pointerJustPressed) {
          const dx = ptr.x - px;
          const dy = ptr.y - py;
          const d = Math.hypot(dx, dy);
          if (d > 8) {
            dirX = dx / d;
            dirY = dy / d;
            lastDirX = dirX;
            lastDirY = dirY;
          }
        }
        for (const e of enemies) e.dashedThisSwing = false;

        dashVx = dirX * dashStats.dashSpeed;
        dashVy = dirY * dashStats.dashSpeed;
        dashDurCurrent = dashStats.dashDur;
        dashTimer = dashStats.dashDur;
        dashCd = dashStats.dashCooldown;
        slashArcMax = dashStats.dashDur + 0.08;
        slashArcTimer = slashArcMax;
        slashRadiusCurrent = dashStats.slashRadius;
        hyperGuardTimer = Math.max(
          hyperGuardTimer,
          dashStats.dashDur + dashStats.hyperLinger
        );
        slashAngle = Math.atan2(dirY, dirX);
        sfx.slice();
        g.particles.burst(
          px - cam.x,
          py - cam.y,
          activeTheme.primary,
          12 + dashStats.tier * 4,
          190 + dashStats.tier * 35,
          3.5
        );
        dashRings.push({
          x: px,
          y: py,
          r: 14,
          maxR: dashStats.slashRadius + 16,
          life: 0.28,
          maxLife: 0.28,
          tier: dashStats.tier,
        });
      }

      const moveSpd = slowTimer > 0 ? 195 : 292 + dashStats.tier * 12;
      if (dashTimer > 0) {
        px += dashVx * dt;
        py += dashVy * dt;
        isMoving = true;
        walkPhase += dt * 3.4;
        afterimages.push({
          x: px,
          y: py,
          life: 0.24 + dashStats.tier * 0.04,
          maxLife: 0.24 + dashStats.tier * 0.04,
          angle: slashAngle,
          tier: dashStats.tier,
        });
      } else if (Math.hypot(move.x, move.y) > 0.05) {
        px += move.x * moveSpd * dt;
        py += move.y * moveSpd * dt;
        isMoving = true;
        walkPhase += dt;
      } else if (input.pointerDown) {
        const dx = ptr.x - px;
        const dy = ptr.y - py;
        const d = Math.hypot(dx, dy);
        if (d > 8) {
          const step = Math.min(d, moveSpd * dt);
          px += (dx / d) * step;
          py += (dy / d) * step;
          lastDirX = dx / d;
          lastDirY = dy / d;
          isMoving = true;
          walkPhase += dt;
        }
      }

      px = Math.max(36, Math.min(worldW - 36, px));
      py = Math.max(68, Math.min(worldH - 36, py));
      updateCamera(cam, px, py, dt);

      for (let i = afterimages.length - 1; i >= 0; i--) {
        afterimages[i].life -= dt;
        if (afterimages[i].life <= 0) afterimages.splice(i, 1);
      }
      for (let i = dashRings.length - 1; i >= 0; i--) {
        dashRings[i].life -= dt;
        if (dashRings[i].life <= 0) dashRings.splice(i, 1);
      }

      // Escalating spawning strictly out of the 100-enemy queue
      const maxActiveOnScreen =
        kills >= 75 ? 13 : kills >= 48 ? 11 : kills >= 25 ? 9 : kills >= 10 ? 7 : 6;
      const spawnInterval =
        kills >= 75 ? 0.5 : kills >= 48 ? 0.62 : kills >= 25 ? 0.76 : 0.94;
      spawnTimer -= dt;
      if (
        spawnTimer <= 0 &&
        enemyQueue.length > 0 &&
        enemies.length < maxActiveOnScreen
      ) {
        spawnTimer = spawnInterval;
        spawnEnemyFromQueue();
      }

      const targets: WeaponTarget[] = enemies
        .filter((e) => e.state !== 'ko')
        .map((e) => ({
          id: e.id,
          x: e.x,
          y: e.y,
          r: e.kind === 'brute' || e.kind === 'big_spider' || e.kind === 'knight' ? 26 : 20,
          onHit(dmg) {
            e.hp -= dmg;
            e.hitFlash = 0.14;
            if (e.hp <= 0 && e.state !== 'ko') {
              registerKill(g);
              e.state = 'ko';
              e.stateTimer = 0.25;
              e.vx = (e.x - px) * 4;
              e.vy = (e.y - py) * 4;
              sfx.pickup();
              g.particles.burst(e.x - cam.x, e.y - cam.y, activeTheme.primary, 12);
            }
          },
        }));

      const camParticles: MiniGameContext['particles'] = {
        ...g.particles,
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

      syncCombatAssistants(combat, g, px, py, dt, targets, () => {
        lives = Math.min(maxLives, lives + 1);
      });
      updateWeaponCombat(combat, dt, worldW, worldH, targets, camParticles, g.shake);

      const takeDashArenaHit = () => {
        if (hyperGuardTimer > 0) return;
        if (barrierReady) {
          barrierReady = false;
          barrierRechargeProgress = 0;
          invuln = 0.95;
          sfx.shieldParry();
          g.shake.add(0.25);
          g.particles.burst(px - cam.x, py - cam.y, activeTheme.secondary, 20, 190, 3.5);
          dashRings.push({
            x: px,
            y: py,
            r: 18,
            maxR: 92,
            life: 0.32,
            maxLife: 0.32,
            tier: dashStats.tier,
          });
          return;
        }
        if (!g.tryAbsorbArmorHit?.()) {
          lives--;
          sfx.hit();
        }
        invuln = 1.15;
        g.shake.add(0.42);
        g.particles.burst(px - cam.x, py - cam.y, '#fb7185', 14);
      };

      const lateRamp = kills >= 75 ? 1.24 : kills >= 48 ? 1.15 : kills >= 25 ? 1.06 : 1.0;

      for (let i = enemies.length - 1; i >= 0; i--) {
        const e = enemies[i];
        e.hitFlash = Math.max(0, e.hitFlash - dt);

        if (e.state === 'ko') {
          e.x += e.vx * dt;
          e.y += e.vy * dt;
          e.stateTimer -= dt;
          if (e.stateTimer <= 0) enemies.splice(i, 1);
          continue;
        }

        const dx = px - e.x;
        const dy = py - e.y;
        const d = Math.max(1, Math.hypot(dx, dy));

        if (e.kind === 'spider' || e.kind === 'big_spider') {
          const isBig = e.kind === 'big_spider';
          const weave = Math.sin(elapsed * 4.5 + e.walkPhase) * 0.68;
          const dirX = dx / d + (-dy / d) * weave;
          const dirY = dy / d + (dx / d) * weave;
          const n = Math.hypot(dirX, dirY) || 1;
          const spd = (isBig ? 122 : 108) * lateRamp;
          e.x += (dirX / n) * spd * dt;
          e.y += (dirY / n) * spd * dt;
          e.aimX = dx / d;
          e.aimY = dy / d;
          e.walkPhase += dt * 1.4;
          e.stateTimer -= dt;
          if (e.stateTimer <= 0 && d < 360) {
            e.stateTimer = isBig ? 2.0 : 2.45;
            const spreadArr = isBig ? [-0.22, 0, 0.22] : [0];
            for (const sp of spreadArr) {
              const a = Math.atan2(dy, dx) + sp;
              enemyBolts.push({
                x: e.x,
                y: e.y,
                vx: Math.cos(a) * 230,
                vy: Math.sin(a) * 230,
                kind: 'web',
              });
            }
            sfx.throwKnife();
          }
        } else if (e.kind === 'bomber') {
          const desiredDist = 240;
          const moveSign = d > desiredDist + 30 ? 1 : d < desiredDist - 30 ? -0.6 : 0;
          const strafe = Math.sin(elapsed * 1.7 + e.walkPhase) * 0.45;
          e.x += ((dx / d) * moveSign + (-dy / d) * strafe) * 68 * dt;
          e.y += ((dy / d) * moveSign + (dx / d) * strafe) * 68 * dt;
          e.aimX = dx / d;
          e.aimY = dy / d;
          e.walkPhase += dt;
          e.stateTimer -= dt;
          if (e.stateTimer <= 0 && arcBombs.length < 5) {
            e.stateTimer = 2.75 + Math.random() * 0.85;
            arcBombs.push({
              sx: e.x,
              sy: e.y - 8,
              tx: Math.max(50, Math.min(worldW - 50, px + (Math.random() - 0.5) * 48)),
              ty: Math.max(80, Math.min(worldH - 50, py + (Math.random() - 0.5) * 48)),
              t: 0,
              dur: 1.15,
            });
            sfx.jump();
          }
        } else if (e.kind === 'knight') {
          e.stateTimer -= dt;
          e.aimX = dx / d;
          e.aimY = dy / d;
          if (e.state === 'move') {
            e.x += (dx / d) * 80 * lateRamp * dt;
            e.y += (dy / d) * 80 * lateRamp * dt;
            e.walkPhase += dt;
            if (e.stateTimer <= 0 && d < 230) {
              e.state = 'windup';
              e.stateTimer = 0.58;
              sfx.knock();
            }
          } else if (e.state === 'windup') {
            if (e.stateTimer <= 0) {
              e.state = 'charge';
              e.stateTimer = 0.34;
              e.vx = e.aimX * 345;
              e.vy = e.aimY * 345;
            }
          } else if (e.state === 'charge') {
            e.x += e.vx * dt;
            e.y += e.vy * dt;
            e.walkPhase += dt * 2.2;
            if (e.stateTimer <= 0) {
              e.state = 'move';
              e.stateTimer = 1.75;
            }
          }
        } else if (e.kind === 'swordsman') {
          e.x += (dx / d) * 86 * lateRamp * dt;
          e.y += (dy / d) * 86 * lateRamp * dt;
          e.aimX = dx / d;
          e.aimY = dy / d;
          e.walkPhase += dt;
        } else if (e.kind === 'archer') {
          const desiredDist = 195;
          const moveSign = d > desiredDist + 24 ? 1 : d < desiredDist - 24 ? -0.65 : 0;
          const strafe = Math.sin(elapsed * 1.9 + e.walkPhase) * 0.5;
          e.x += ((dx / d) * moveSign + (-dy / d) * strafe) * 72 * dt;
          e.y += ((dy / d) * moveSign + (dx / d) * strafe) * 72 * dt;
          e.aimX = dx / d;
          e.aimY = dy / d;
          e.walkPhase += dt;
          e.stateTimer -= dt;
          if (e.stateTimer <= 0) {
            e.stateTimer = 2.45 + Math.random() * 0.7;
            enemyBolts.push({
              x: e.x + (dx / d) * 14,
              y: e.y + (dy / d) * 14,
              vx: (dx / d) * 225,
              vy: (dy / d) * 225,
              kind: 'bolt',
            });
            sfx.throwKnife();
          }
        } else if (e.kind === 'brute') {
          e.stateTimer -= dt;
          e.aimX = dx / d;
          e.aimY = dy / d;
          if (e.state === 'move') {
            e.x += (dx / d) * 55 * lateRamp * dt;
            e.y += (dy / d) * 55 * lateRamp * dt;
            e.walkPhase += dt;
            if (e.stateTimer <= 0 && d < 150) {
              e.state = 'windup';
              e.stateTimer = 0.7;
              sfx.knock();
            }
          } else if (e.state === 'windup') {
            if (e.stateTimer <= 0) {
              slamWaves.push({ x: e.x, y: e.y, r: 18, maxR: 96, hit: false });
              sfx.hit();
              g.shake.add(0.3);
              g.particles.burst(e.x - cam.x, e.y - cam.y, '#fb7185', 14);
              e.state = 'move';
              e.stateTimer = 2.15;
            }
          }
        } else {
          e.stateTimer -= dt;
          if (e.state === 'move') {
            e.x += (dx / d) * 70 * lateRamp * dt;
            e.y += (dy / d) * 70 * lateRamp * dt;
            e.aimX = dx / d;
            e.aimY = dy / d;
            e.walkPhase += dt;
            if (e.stateTimer <= 0 && d < 250) {
              e.state = 'windup';
              e.stateTimer = 0.72;
              sfx.knock();
            }
          } else if (e.state === 'windup') {
            if (e.stateTimer <= 0) {
              e.state = 'charge';
              e.stateTimer = 0.4;
              e.vx = e.aimX * 335;
              e.vy = e.aimY * 335;
            }
          } else if (e.state === 'charge') {
            e.x += e.vx * dt;
            e.y += e.vy * dt;
            e.walkPhase += dt * 2.5;
            if (e.stateTimer <= 0) {
              e.state = 'move';
              e.stateTimer = 1.6;
            }
          }
        }

        e.x = Math.max(36, Math.min(worldW - 36, e.x));
        e.y = Math.max(68, Math.min(worldH - 36, e.y));

        const hitDist = Math.hypot(e.x - px, e.y - py);
        const heavyBonus =
          e.kind === 'brute' || e.kind === 'big_spider' || e.kind === 'knight' ? 8 : 0;
        const activeSlash = dashTimer > 0 || slashArcTimer > slashArcMax * 0.45;
        if (activeSlash && !e.dashedThisSwing && hitDist < slashRadiusCurrent + heavyBonus) {
          e.dashedThisSwing = true;
          const cleaveDmg = dashStats.tier >= 3 ? 2 : 1;
          e.hp -= cleaveDmg;
          e.hitFlash = 0.14;
          if (e.hp <= 0) {
            registerKill(g);
            e.state = 'ko';
            e.stateTimer = 0.25;
            e.vx = (e.x - px) * 5;
            e.vy = (e.y - py) * 5;
            sfx.pickup();
            g.hitstop(0.024);
            g.shake.add(0.22);
            g.particles.burst(e.x - cam.x, e.y - cam.y, activeTheme.primary, 15);
          } else {
            e.x = Math.max(36, Math.min(worldW - 36, e.x + (e.x - px) * 0.45));
            e.y = Math.max(68, Math.min(worldH - 36, e.y + (e.y - py) * 0.45));
            sfx.knock();
            g.particles.burst(e.x - cam.x, e.y - cam.y, activeTheme.secondary, 10);
          }
          continue;
        }

        if (
          dashTimer <= 0 &&
          hyperGuardTimer <= 0 &&
          invuln <= 0 &&
          hitDist < (e.kind === 'brute' || e.kind === 'big_spider' ? 32 : 25)
        ) {
          takeDashArenaHit();
        }
      }

      // Arcing bombs tossed upward by bomber soldiers (Tier 2+ dashes slice & defuse bombs mid-air!)
      for (let i = arcBombs.length - 1; i >= 0; i--) {
        const ab = arcBombs[i];
        ab.t += dt;
        const p = Math.min(1, ab.t / ab.dur);
        const bx = ab.sx + (ab.tx - ab.sx) * p;
        const by = ab.sy + (ab.ty - ab.sy) * p;
        if (
          dashStats.tier >= 2 &&
          (dashTimer > 0 || hyperGuardTimer > 0) &&
          Math.hypot(bx - px, by - py) < slashRadiusCurrent
        ) {
          sfx.shieldParry();
          g.particles.burst(bx - cam.x, by - cam.y, activeTheme.primary, 14);
          arcBombs.splice(i, 1);
          continue;
        }
        if (ab.t >= ab.dur) {
          sfx.bombExplosion();
          g.shake.add(0.3);
          g.particles.burst(ab.tx - cam.x, ab.ty - cam.y, '#fb923c', 18);
          slamWaves.push({ x: ab.tx, y: ab.ty, r: 12, maxR: 60, hit: false });
          if (
            dashTimer <= 0 &&
            hyperGuardTimer <= 0 &&
            invuln <= 0 &&
            Math.hypot(px - ab.tx, py - ab.ty) < 46
          ) {
            takeDashArenaHit();
          }
          arcBombs.splice(i, 1);
        }
      }

      for (let i = enemyBolts.length - 1; i >= 0; i--) {
        const b = enemyBolts[i];
        b.x += b.vx * dt;
        b.y += b.vy * dt;
        const d = Math.hypot(b.x - px, b.y - py);
        if ((dashTimer > 0 || hyperGuardTimer > 0) && d < slashRadiusCurrent * 0.72) {
          g.particles.burst(b.x - cam.x, b.y - cam.y, activeTheme.primary, 9);
          sfx.knock();
          enemyBolts.splice(i, 1);
          continue;
        }
        if (d < 18) {
          if (hyperGuardTimer > 0) {
            g.particles.burst(b.x - cam.x, b.y - cam.y, activeTheme.secondary, 8);
            enemyBolts.splice(i, 1);
            continue;
          }
          if (b.kind === 'web') slowTimer = 1.45;
          if (invuln <= 0) takeDashArenaHit();
          enemyBolts.splice(i, 1);
          continue;
        }
        if (b.x < -30 || b.x > worldW + 30 || b.y < -30 || b.y > worldH + 30) {
          enemyBolts.splice(i, 1);
        }
      }

      for (let i = slamWaves.length - 1; i >= 0; i--) {
        const sw = slamWaves[i];
        sw.r += 235 * dt;
        if (!sw.hit && dashTimer <= 0 && hyperGuardTimer <= 0 && invuln <= 0) {
          const dist = Math.hypot(px - sw.x, py - sw.y);
          if (Math.abs(dist - sw.r) < 13) {
            sw.hit = true;
            takeDashArenaHit();
          }
        }
        if (sw.r >= sw.maxR) slamWaves.splice(i, 1);
      }

      if (lives <= 0) {
        done = true;
        g.callbacks.onLose(kills * 50, 'Стража окружила в зале клинков');
        return;
      }
      if (kills >= targetKills && enemies.length === 0) {
        done = true;
        g.callbacks.onWin(2100 + lives * 160);
        return;
      }

      g.callbacks.onHudUpdate({
        score: kills,
        target: targetKills,
        progressLabel: `${kills}/${targetKills} · ${activeTheme.name}`,
        hp: lives,
        maxHp: maxLives,
      });
    },
    render(c, g) {
      const dashStats = getDashStats(kills);
      const activeTheme = TIER_THEMES[dashStats.tier];

      c.save();
      c.translate(-cam.x, -cam.y);

      // Richly Decorated Dojo Courtyard Arena Map (1280 x 1040)
      c.fillStyle = '#2d1c19';
      c.fillRect(0, 0, worldW, worldH);

      c.strokeStyle = 'rgba(253, 186, 116, 0.1)';
      c.lineWidth = 1.5;
      for (let x = 28; x < worldW; x += 56) {
        c.beginPath();
        c.moveTo(x, 42);
        c.lineTo(x, worldH - 16);
        c.stroke();
      }
      for (let y = 58; y < worldH; y += 56) {
        c.beginPath();
        c.moveTo(16, y);
        c.lineTo(worldW - 16, y);
        c.stroke();
      }

      // Woven Dojo Tatami Quadrants
      for (const [tx, ty] of [
        [95, 130],
        [worldW - 275, 130],
        [95, worldH - 270],
        [worldW - 275, worldH - 270],
      ]) {
        c.fillStyle = 'rgba(77, 90, 55, 0.36)';
        c.strokeStyle = 'rgba(251, 191, 36, 0.25)';
        c.lineWidth = 2;
        c.beginPath();
        c.roundRect(tx, ty, 180, 130, 8);
        c.fill();
        c.stroke();
      }

      // Royal Crimson-Gold Courtyard Runner & Center Crest
      c.fillStyle = 'rgba(159, 18, 57, 0.26)';
      c.fillRect(worldW / 2 - 54, 46, 108, worldH - 78);
      c.strokeStyle = 'rgba(251, 191, 36, 0.3)';
      c.lineWidth = 2;
      c.strokeRect(worldW / 2 - 54, 46, 108, worldH - 78);

      c.strokeStyle = 'rgba(251, 191, 36, 0.26)';
      c.lineWidth = 3;
      c.beginPath();
      c.arc(worldW / 2, worldH * 0.5, 108, 0, Math.PI * 2);
      c.stroke();
      c.beginPath();
      c.arc(worldW / 2, worldH * 0.5, 68, 0, Math.PI * 2);
      c.stroke();

      // Perimeter Stone Battlements & Brazier Pillars
      c.strokeStyle = '#78350f';
      c.lineWidth = 16;
      c.strokeRect(8, 8, worldW - 16, worldH - 16);
      c.strokeStyle = '#d97706';
      c.lineWidth = 2;
      c.strokeRect(16, 16, worldW - 32, worldH - 32);

      // Decorative katana weapon racks along upper wall
      for (const rx of [220, worldW - 290]) {
        c.fillStyle = '#5c3322';
        c.fillRect(rx, 24, 70, 12);
        c.strokeStyle = '#e2e8f0';
        c.lineWidth = 2;
        c.beginPath();
        c.moveTo(rx + 8, 28);
        c.lineTo(rx + 62, 28);
        c.moveTo(rx + 12, 33);
        c.lineTo(rx + 58, 33);
        c.stroke();
      }

      for (const [bx, by] of [
        [44, 66],
        [worldW / 2, 52],
        [worldW - 44, 66],
        [44, worldH / 2],
        [worldW - 44, worldH / 2],
        [44, worldH - 44],
        [worldW - 44, worldH - 44],
      ]) {
        const flicker = 24 + Math.sin(elapsed * 9 + bx + by) * 4;
        const fg = c.createRadialGradient(bx, by, 2, bx, by, flicker);
        fg.addColorStop(0, 'rgba(253, 224, 71, 0.45)');
        fg.addColorStop(1, 'transparent');
        c.fillStyle = fg;
        c.beginPath();
        c.arc(bx, by, flicker, 0, Math.PI * 2);
        c.fill();

        c.fillStyle = '#57534e';
        c.strokeStyle = '#fbbf24';
        c.lineWidth = 2;
        c.beginPath();
        c.arc(bx, by, 11, 0, Math.PI * 2);
        c.fill();
        c.stroke();
        c.fillStyle = '#fb923c';
        c.beginPath();
        c.arc(bx, by, 5, 0, Math.PI * 2);
        c.fill();
      }

      // Drifting sakura petals
      c.fillStyle = 'rgba(249, 168, 212, 0.42)';
      for (let p = 0; p < 14; p++) {
        const sx = (p * 117 + elapsed * 28) % worldW;
        const sy = (p * 89 + elapsed * 18 + Math.sin(elapsed * 2 + p) * 14) % worldH;
        c.beginPath();
        c.ellipse(sx, sy, 4, 2.2, elapsed + p, 0, Math.PI * 2);
        c.fill();
      }

      // Expanding dash sonic rings in current tier color
      for (const ring of dashRings) {
        const t = Math.max(0, ring.life / ring.maxLife);
        const rTheme = TIER_THEMES[ring.tier];
        const currR = ring.r + (ring.maxR - ring.r) * (1 - t);
        c.save();
        c.globalAlpha = t * 0.85;
        c.strokeStyle = rTheme.primary;
        c.lineWidth = 4.5 + ring.tier * 1.2;
        c.beginPath();
        c.arc(ring.x, ring.y, currR, 0, Math.PI * 2);
        c.stroke();
        c.strokeStyle = rTheme.core;
        c.lineWidth = 1.6;
        c.beginPath();
        c.arc(ring.x, ring.y, currR * 0.86, 0, Math.PI * 2);
        c.stroke();
        c.restore();
      }

      // Detailed directional dash afterimages & blade streaks colored by upgrade tier
      for (const a of afterimages) {
        const alpha = Math.max(0, a.life / a.maxLife);
        const aTheme = TIER_THEMES[a.tier];
        c.save();
        c.translate(a.x, a.y);
        c.rotate(a.angle);
        c.globalAlpha = alpha * 0.65;

        // Tapered speed ribbon
        const grad = c.createLinearGradient(-34, 0, 14, 0);
        grad.addColorStop(0, 'transparent');
        grad.addColorStop(0.5, aTheme.secondary);
        grad.addColorStop(1, aTheme.core);
        c.fillStyle = grad;
        c.beginPath();
        c.moveTo(14, 0);
        c.lineTo(-28, -14 - a.tier * 2);
        c.lineTo(-18, 0);
        c.lineTo(-28, 14 + a.tier * 2);
        c.closePath();
        c.fill();

        // Inner ghostly core silhouette
        c.fillStyle = aTheme.primary;
        c.beginPath();
        c.arc(0, 0, 12 + a.tier * 1.5, 0, Math.PI * 2);
        c.fill();
        c.restore();
      }

      for (const sw of slamWaves) {
        c.save();
        c.globalAlpha = Math.max(0.15, 1 - sw.r / sw.maxR);
        c.strokeStyle = '#fb7185';
        c.lineWidth = 6;
        c.beginPath();
        c.arc(sw.x, sw.y, sw.r, 0, Math.PI * 2);
        c.stroke();
        c.restore();
      }

      for (const b of enemyBolts) {
        if (b.kind === 'web') {
          c.fillStyle = '#e879f9';
          c.strokeStyle = '#fdf4ff';
          c.lineWidth = 1.5;
          c.beginPath();
          c.arc(b.x, b.y, 7, 0, Math.PI * 2);
          c.fill();
          c.stroke();
        } else {
          const ang = Math.atan2(b.vy, b.vx);
          c.save();
          c.translate(b.x, b.y);
          c.rotate(ang);
          c.fillStyle = '#f472b6';
          c.beginPath();
          c.moveTo(10, 0);
          c.lineTo(-7, -4);
          c.lineTo(-7, 4);
          c.closePath();
          c.fill();
          c.restore();
        }
      }

      for (const e of enemies) {
        c.save();
        if (e.state === 'ko') c.globalAlpha = Math.max(0, e.stateTimer * 4);
        if (e.kind === 'charger' && e.state === 'windup') {
          c.strokeStyle = 'rgba(251, 113, 133, 0.72)';
          c.lineWidth = 3;
          c.setLineDash([7, 6]);
          c.beginPath();
          c.moveTo(e.x, e.y);
          c.lineTo(e.x + e.aimX * 190, e.y + e.aimY * 190);
          c.stroke();
          c.setLineDash([]);
        } else if (e.kind === 'brute' && e.state === 'windup') {
          c.strokeStyle = 'rgba(251, 113, 133, 0.75)';
          c.lineWidth = 2.5;
          c.setLineDash([6, 5]);
          c.beginPath();
          c.arc(e.x, e.y, 88 * (1 - e.stateTimer / 0.7), 0, Math.PI * 2);
          c.stroke();
          c.setLineDash([]);
        }

        if (e.kind === 'spider') {
          drawDetailedSpiderEnemy(c, e.x, e.y, e.walkPhase, 1.08, e.hitFlash > 0);
        } else if (e.kind === 'big_spider') {
          drawDetailedSpiderEnemy(c, e.x, e.y, e.walkPhase, 1.48, e.hitFlash > 0);
        } else if (e.kind === 'knight') {
          drawKnightEnemy(
            c,
            e.x,
            e.y,
            'paladin',
            e.walkPhase,
            Math.atan2(e.aimY, e.aimX),
            e.hitFlash > 0,
            e.hp,
            e.maxHp
          );
        } else if (e.kind === 'bomber') {
          drawHumanoidEnemy(c, e.x, e.y, {
            coatColor: '#9a3412',
            trimColor: '#fde047',
            visorColor: '#fb923c',
            weapon: 'none',
            facingAngle: Math.atan2(e.aimY, e.aimX),
            walkPhase: e.walkPhase,
            hitFlash: e.hitFlash > 0,
          });
          drawCartoonBomb(c, e.x + 12, e.y - 10, 9, elapsed);
        } else if (e.kind === 'brute') {
          drawHeavyBrute(c, e.x, e.y, {
            coatColor: '#7c2d12',
            trimColor: '#fbbf24',
            walkPhase: e.walkPhase,
            hitFlash: e.hitFlash > 0,
            windup: e.state === 'windup' ? 1 - e.stateTimer / 0.7 : 0,
            hp: e.hp,
            maxHp: e.maxHp,
          });
        } else if (e.kind === 'archer') {
          drawHumanoidEnemy(c, e.x, e.y, {
            coatColor: '#7e22ce',
            trimColor: '#f472b6',
            visorColor: '#f472b6',
            weapon: 'crossbow',
            facingAngle: Math.atan2(e.aimY, e.aimX),
            walkPhase: e.walkPhase,
            hitFlash: e.hitFlash > 0,
          });
        } else if (e.kind === 'charger') {
          drawHumanoidEnemy(c, e.x, e.y, {
            coatColor: '#be123c',
            trimColor: '#fde047',
            visorColor: '#fef08a',
            weapon: 'spear',
            facingAngle: Math.atan2(e.aimY, e.aimX),
            walkPhase: e.walkPhase,
            hitFlash: e.hitFlash > 0,
            windup: e.state === 'windup' ? 1 : 0,
          });
        } else {
          drawHumanoidEnemy(c, e.x, e.y, {
            coatColor: '#c2410c',
            trimColor: '#fed7aa',
            weapon: 'sword',
            facingAngle: Math.atan2(e.aimY, e.aimX),
            walkPhase: e.walkPhase,
            hitFlash: e.hitFlash > 0,
          });
        }
        c.restore();
      }

      // Arcing bombs tossed high upward with ground landing ring
      for (const ab of arcBombs) {
        const p = Math.min(1, ab.t / ab.dur);
        const bx = ab.sx + (ab.tx - ab.sx) * p;
        const arcH = Math.sin(p * Math.PI) * 145;
        const by = ab.sy + (ab.ty - ab.sy) * p - arcH;
        c.strokeStyle = `rgba(251, 113, 133, ${(0.3 + p * 0.6).toFixed(2)})`;
        c.lineWidth = 2.4;
        c.setLineDash([5, 5]);
        c.beginPath();
        c.arc(ab.tx, ab.ty, 44 * (0.4 + p * 0.6), 0, Math.PI * 2);
        c.stroke();
        c.setLineDash([]);
        c.fillStyle = 'rgba(0,0,0,0.35)';
        c.beginPath();
        c.ellipse(bx, ab.sy + (ab.ty - ab.sy) * p, 10, 5, 0, 0, Math.PI * 2);
        c.fill();
        drawCartoonBomb(c, bx, by, 10 + Math.sin(p * Math.PI) * 3, elapsed * 2);
      }

      renderWeaponCombat(c, combat, elapsed);

      // Persistent Hyper-Defense Rune Shield & Orbiting Shards around Hero
      if (dashStats.tier >= 1 || hyperGuardTimer > 0 || kills >= 4) {
        const shieldR = 30 + dashStats.tier * 3.5;
        c.save();
        c.translate(px, py);
        if (hyperGuardTimer > 0) {
          c.fillStyle = activeTheme.shield;
          c.beginPath();
          c.arc(0, 0, shieldR + 5, 0, Math.PI * 2);
          c.fill();
        }
        c.strokeStyle = hyperGuardTimer > 0 || barrierReady ? activeTheme.primary : activeTheme.glow;
        c.lineWidth = hyperGuardTimer > 0 ? 3 : 1.8;
        c.setLineDash(barrierReady ? [] : [8, 6]);
        c.beginPath();
        c.arc(0, 0, shieldR, 0, Math.PI * 2);
        c.stroke();
        c.setLineDash([]);

        const shardCount = 1 + dashStats.tier;
        for (let s = 0; s < shardCount; s++) {
          const sa = elapsed * (2.6 + dashStats.tier * 0.7) + (s * Math.PI * 2) / shardCount;
          const sx = Math.cos(sa) * shieldR;
          const sy = Math.sin(sa) * shieldR;
          c.fillStyle = barrierReady || hyperGuardTimer > 0 ? activeTheme.core : activeTheme.primary;
          c.save();
          c.translate(sx, sy);
          c.rotate(sa + Math.PI / 4);
          c.fillRect(-3.5, -3.5, 7, 7);
          c.restore();
        }
        c.restore();
      }

      // Multi-Layer Color-Shifting Whirlwind Slash & Dash Blade Animation
      if (slashArcTimer > 0) {
        const prog = Math.max(0, Math.min(1, slashArcTimer / slashArcMax));
        const sweepSpan = 1.05 + dashStats.tier * 0.42; // expands cleanly toward full whirlwind by Tier 3
        const spinOffset = (1 - prog) * (1.2 + dashStats.tier * 0.9);
        const outerR = slashRadiusCurrent;
        c.save();
        c.translate(px, py);
        c.rotate(slashAngle);

        // Speed lines behind dash vector
        c.strokeStyle = activeTheme.secondary;
        c.globalAlpha = prog * 0.8;
        c.lineWidth = 2.4;
        for (const ly of [-18, -8, 8, 18]) {
          c.beginPath();
          c.moveTo(-18, ly);
          c.lineTo(-42 - dashStats.tier * 12, ly * 1.1);
          c.stroke();
        }

        // Outer luminous crescent slash aura
        c.globalAlpha = prog * 0.72;
        c.strokeStyle = activeTheme.glow;
        c.lineWidth = 14 + dashStats.tier * 3;
        c.lineCap = 'round';
        c.beginPath();
        c.arc(0, 0, outerR, -sweepSpan, sweepSpan);
        c.stroke();

        // Main razor blade wave in tier primary color
        c.globalAlpha = prog * 0.95;
        c.strokeStyle = activeTheme.primary;
        c.lineWidth = 7 + dashStats.tier * 1.5;
        c.beginPath();
        c.arc(0, 0, outerR - 3, -sweepSpan * 0.96, sweepSpan * 0.96);
        c.stroke();

        // White-hot inner blade edge
        c.strokeStyle = activeTheme.core;
        c.lineWidth = 2.6;
        c.beginPath();
        c.arc(0, 0, outerR + 3, -sweepSpan * 0.85, sweepSpan * 0.85);
        c.stroke();

        // Additional swirling whirlwind arcs unlocked at Tier 1, 2, 3
        for (let w = 1; w <= dashStats.tier; w++) {
          const arcRot = spinOffset + (w * Math.PI * 2) / (dashStats.tier + 1);
          c.save();
          c.rotate(arcRot);
          c.globalAlpha = prog * 0.82;
          c.strokeStyle = w % 2 === 1 ? activeTheme.secondary : activeTheme.primary;
          c.lineWidth = 4.5;
          c.beginPath();
          c.arc(0, 0, outerR * (0.72 + w * 0.08), -0.95, 0.95);
          c.stroke();
          // Blade tip streak
          c.fillStyle = activeTheme.core;
          c.beginPath();
          c.arc(
            Math.cos(0.95) * outerR * (0.72 + w * 0.08),
            Math.sin(0.95) * outerR * (0.72 + w * 0.08),
            4,
            0,
            Math.PI * 2
          );
          c.fill();
          c.restore();
        }

        c.restore();
      }

      drawHumanoidAvatar(c, px, py, 0.96, g.profile, {
        walkPhase,
        moving: isMoving,
        hitFlash: invuln > 0 && Math.floor(invuln * 14) % 2 === 0,
      });

      c.restore();

      // Screen-space Top-Left Evolution & Hyper-Defense Status Chip
      c.save();
      c.fillStyle = 'rgba(30, 18, 16, 0.78)';
      c.strokeStyle = activeTheme.primary;
      c.lineWidth = 1.6;
      c.beginPath();
      c.roundRect(12, 12, 184, 42, 11);
      c.fill();
      c.stroke();
      c.fillStyle = activeTheme.primary;
      c.font = '800 10px Manrope, sans-serif';
      c.textAlign = 'left';
      c.textBaseline = 'top';
      c.fillText(`КЛИНОК: ${activeTheme.name}`, 22, 18);
      c.fillStyle = '#fffaf2';
      c.font = '700 10px Manrope, sans-serif';
      const guardText = barrierReady
        ? 'ГИПЕР-ЩИТ ГОТОВ'
        : dashStats.tier >= 1
        ? `ЩИТ ${barrierRechargeProgress}/${dashStats.rechargeThreshold}`
        : `ДО УР.I: ${Math.max(0, 16 - kills)} уб.`;
      c.fillText(
        `ДИСТ. ${Math.round(dashStats.slashRadius)} · ${guardText}`,
        22,
        34
      );
      c.restore();

      // Evolution Milestone Banner at 16, 32, and 48 Kills
      if (upgradeBannerTimer > 0) {
        c.save();
        c.globalAlpha = Math.min(1, upgradeBannerTimer * 1.8);
        const bw = Math.min(g.width - 28, 344);
        const bx = (g.width - bw) / 2;
        const by = 68;
        c.fillStyle = 'rgba(26, 15, 22, 0.9)';
        c.strokeStyle = activeTheme.primary;
        c.lineWidth = 2.5;
        c.beginPath();
        c.roundRect(bx, by, bw, 52, 14);
        c.fill();
        c.stroke();
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        c.fillStyle = activeTheme.primary;
        c.font = '800 12px Manrope, sans-serif';
        c.fillText(upgradeBannerTitle, g.width / 2, by + 18);
        c.fillStyle = '#fffaf2';
        c.font = '700 10px Manrope, sans-serif';
        c.fillText(upgradeBannerSub, g.width / 2, by + 37);
        c.restore();
      }
    },
  };
}

// 7. SPELL PARRY — WIDER 4-WAVE DARK ARCANE SIEGE WITH PLAYER MINI SHIP, LEVIATHANS, CENTIPEDES & SMALL ENEMIES (SPIDERS, VOID BATS, SCARABS)
export function createSpellParryGame(ctx: MiniGameContext): MiniGameInstance {
  const worldW = 1120;
  const worldH = 680;
  const totalWaves = 4;
  let wave = 1;
  let defeated = 0;

  type EnemyKind = 'mage' | 'golem' | 'warlock' | 'behemoth';
  type SmallKind = 'spider' | 'bat' | 'scarab';

  const waveRosters: Record<
    number,
    { ships: EnemyKind[]; centipedes: { segs: number; y: number; dir: number; scale: number }[]; smalls: SmallKind[] }
  > = {
    1: {
      ships: ['mage', 'golem', 'behemoth', 'golem', 'warlock'],
      centipedes: [{ segs: 7, y: 232, dir: 1, scale: 1.18 }],
      smalls: ['spider', 'bat', 'scarab', 'spider'],
    },
    2: {
      ships: ['warlock', 'golem', 'behemoth', 'golem', 'behemoth', 'warlock'],
      centipedes: [{ segs: 9, y: 232, dir: -1, scale: 1.36 }],
      smalls: ['bat', 'spider', 'scarab', 'bat', 'spider', 'scarab'],
    },
    3: {
      ships: ['golem', 'behemoth', 'warlock', 'behemoth', 'golem', 'behemoth', 'warlock'],
      centipedes: [
        { segs: 8, y: 214, dir: 1, scale: 1.48 },
        { segs: 6, y: 272, dir: -1, scale: 1.32 },
      ],
      smalls: ['spider', 'bat', 'scarab', 'bat', 'spider', 'scarab', 'spider', 'bat'],
    },
    4: {
      ships: ['behemoth', 'golem', 'behemoth', 'behemoth', 'golem', 'behemoth', 'warlock', 'behemoth'],
      centipedes: [
        { segs: 10, y: 210, dir: -1, scale: 1.66 },
        { segs: 8, y: 276, dir: 1, scale: 1.48 },
      ],
      smalls: ['scarab', 'bat', 'spider', 'bat', 'scarab', 'spider', 'bat', 'scarab', 'spider', 'bat'],
    },
  };

  const totalTargets = Object.values(waveRosters).reduce(
    (sum, r) =>
      sum +
      r.ships.length +
      r.centipedes.reduce((cs, c) => cs + c.segs, 0) +
      r.smalls.length,
    0
  );

  let px = worldW / 2;
  let py = worldH - 104;
  const cam = createCamera(worldW, worldH, ctx.width, ctx.height, px - ctx.width * 0.5, 0);
  let shieldTimer = 0;
  let shieldAge = 0;
  let shieldCd = 0;
  const maxLives = 5;
  let lives = maxLives;
  let invuln = 0;
  let elapsed = 0;
  let waveBannerTimer = 1.05;
  let done = false;

  const combat = createWeaponCombat();

  interface SiegeEnemy {
    id: number;
    x: number;
    y: number;
    vx: number;
    hp: number;
    maxHp: number;
    kind: EnemyKind;
    avatarId: 'dionis' | 'muzhlan' | 'polyana' | 'meff' | 'zeus';
    shootTimer: number;
    warnTimer: number;
    hitFlash: number;
  }

  interface SmallSiegeEnemy {
    id: number;
    kind: SmallKind;
    x: number;
    y: number;
    baseY: number;
    vx: number;
    hp: number;
    phase: number;
    shootTimer: number;
    hitFlash: number;
  }

  interface CentipedeSeg {
    id: number;
    x: number;
    y: number;
    hitFlash: number;
  }
  interface Centipede {
    segments: CentipedeSeg[];
    vx: number;
    vy: number;
    shootTimer: number;
    phase: number;
    scale: number;
  }

  let nextTargetId = 1;
  const enemies: SiegeEnemy[] = [];
  const smallEnemies: SmallSiegeEnemy[] = [];
  const centipedes: Centipede[] = [];
  const avatarPool: Array<'dionis' | 'muzhlan' | 'polyana' | 'meff' | 'zeus'> = [
    'dionis',
    'muzhlan',
    'polyana',
    'meff',
    'zeus',
  ];

  function spawnCentipede(segCount: number, yStart: number, dir: number, scale: number) {
    const segments: CentipedeSeg[] = [];
    const startX = dir > 0 ? 84 : worldW - 84;
    const spacing = 24 * scale;
    for (let s = 0; s < segCount; s++) {
      segments.push({
        id: nextTargetId++,
        x: startX - dir * s * spacing,
        y: yStart,
        hitFlash: 0,
      });
    }
    centipedes.push({
      segments,
      vx: dir * (124 + wave * 18),
      vy: 0,
      shootTimer: 1.2,
      phase: Math.random() * Math.PI * 2,
      scale,
    });
  }

  function spawnWave(w: number) {
    enemies.length = 0;
    smallEnemies.length = 0;
    centipedes.length = 0;
    waveBannerTimer = 1.15;
    const roster = waveRosters[w] ?? waveRosters[4];
    const specs = roster.ships;
    specs.forEach((kind, idx) => {
      const cols = specs.length;
      const x = 90 + (idx / Math.max(1, cols - 1)) * (worldW - 180);
      const y = 102 + (idx % 2) * 56;
      const maxHp =
        kind === 'behemoth' ? 4 : kind === 'golem' ? 3 : kind === 'warlock' ? 2 : 1;
      enemies.push({
        id: nextTargetId++,
        x,
        y,
        vx:
          (idx % 2 === 0 ? 1 : -1) *
          (kind === 'behemoth' ? 28 : kind === 'golem' ? 38 : 58),
        hp: maxHp,
        maxHp,
        kind,
        avatarId: avatarPool[(idx + w) % avatarPool.length],
        shootTimer: 0.75 + idx * 0.3,
        warnTimer: 0,
        hitFlash: 0,
      });
    });

    roster.centipedes.forEach((cpSpec) => {
      spawnCentipede(cpSpec.segs, cpSpec.y, cpSpec.dir, cpSpec.scale);
    });

    roster.smalls.forEach((sk, idx) => {
      const count = roster.smalls.length;
      const x = 110 + (idx / Math.max(1, count - 1)) * (worldW - 220);
      const baseY = 175 + (idx % 3) * 44;
      smallEnemies.push({
        id: nextTargetId++,
        kind: sk,
        x,
        y: baseY,
        baseY,
        vx: (idx % 2 === 0 ? 1 : -1) * (sk === 'bat' ? 125 : sk === 'scarab' ? 98 : 84),
        hp: 1,
        phase: idx * 0.9 + w,
        shootTimer: 1.1 + idx * 0.32,
        hitFlash: 0,
      });
    });
  }
  spawnWave(1);

  interface SpellOrb {
    x: number;
    y: number;
    vx: number;
    vy: number;
    parried: boolean;
    perfect: boolean;
    r: number;
  }
  const orbs: SpellOrb[] = [];

  return {
    update(dt, input, g) {
      if (done) return;
      elapsed += dt;
      invuln = Math.max(0, invuln - dt);
      shieldTimer = Math.max(0, shieldTimer - dt);
      if (shieldTimer > 0) shieldAge += dt;
      else shieldAge = 0;
      shieldCd = Math.max(0, shieldCd - dt);
      waveBannerTimer = Math.max(0, waveBannerTimer - dt);

      const ptr = toWorldCoords(cam, input.pointerX, input.pointerY);
      const move = getMoveAxis(input);
      if (Math.hypot(move.x, move.y) > 0.05) {
        px += move.x * 345 * dt;
        py += move.y * 345 * dt;
      } else if (input.pointerDown) {
        const dx = ptr.x - px;
        const dy = ptr.y - py;
        const d = Math.hypot(dx, dy);
        if (d > 6) {
          const step = Math.min(d, 350 * dt);
          px += (dx / d) * step;
          py += (dy / d) * step;
        }
      }
      px = Math.max(32, Math.min(worldW - 32, px));
      py = Math.max(332, Math.min(worldH - 36, py));
      updateCamera(cam, px, py - 265, dt);

      const spellTargets: WeaponTarget[] = [
        ...enemies.map((en) => ({
          id: en.id,
          x: en.x,
          y: en.y,
          r: en.kind === 'behemoth' ? 42 : en.kind === 'golem' ? 34 : 28,
          onHit(dmg: number) {
            en.hp -= dmg;
            en.hitFlash = 0.14;
          },
        })),
        ...smallEnemies.map((sm) => ({
          id: sm.id,
          x: sm.x,
          y: sm.y,
          r: 20,
          onHit(dmg: number) {
            sm.hp -= dmg;
            sm.hitFlash = 0.14;
          },
        })),
      ];
      for (const cp of centipedes) {
        for (const seg of cp.segments) {
          spellTargets.push({
            id: seg.id,
            x: seg.x,
            y: seg.y,
            r: 20 * cp.scale,
            onHit() {
              if (seg.x < -500) return;
              seg.hitFlash = 0.2;
              defeated++;
              seg.x = -9999;
            },
          });
        }
      }

      const camParticles: MiniGameContext['particles'] = {
        ...g.particles,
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
      syncCombatAssistants(combat, g, px, py, dt, spellTargets, () => {
        lives = Math.min(maxLives, lives + 1);
      });
      updateWeaponCombat(combat, dt, worldW, worldH, spellTargets, camParticles, g.shake);
      for (let j = enemies.length - 1; j >= 0; j--) {
        if (enemies[j].hp <= 0) {
          defeated++;
          enemies.splice(j, 1);
          sfx.pickup();
        }
      }
      for (let sj = smallEnemies.length - 1; sj >= 0; sj--) {
        if (smallEnemies[sj].hp <= 0) {
          defeated++;
          smallEnemies.splice(sj, 1);
          sfx.pickup();
        }
      }
      for (let ci = centipedes.length - 1; ci >= 0; ci--) {
        const cp = centipedes[ci];
        cp.segments = cp.segments.filter((s) => s.x > -500);
        if (cp.segments.length === 0) centipedes.splice(ci, 1);
      }

      if (isActionPressed(input) && shieldCd <= 0) {
        shieldTimer = 0.44;
        shieldAge = 0;
        shieldCd = 0.24;
        sfx.slice();
        g.particles.burst(px - cam.x, py - 24 - cam.y, '#fde047', 6, 120, 3);
      }

      for (const sm of smallEnemies) {
        sm.hitFlash = Math.max(0, sm.hitFlash - dt);
        sm.x += sm.vx * dt;
        sm.y = sm.baseY + Math.sin(elapsed * (sm.kind === 'bat' ? 4.8 : 3.2) + sm.phase) * 26;
        if (sm.x < 42) {
          sm.x = 42;
          sm.vx = Math.abs(sm.vx);
        } else if (sm.x > worldW - 42) {
          sm.x = worldW - 42;
          sm.vx = -Math.abs(sm.vx);
        }
        sm.shootTimer -= dt;
        if (sm.shootTimer <= 0) {
          sm.shootTimer = 2.0 + Math.random() * 1.1;
          const activeHostile = orbs.filter((o) => !o.parried).length;
          if (activeHostile < 15) {
            const ang = Math.atan2(py - sm.y, px - sm.x);
            const spd = sm.kind === 'bat' ? 255 : 225;
            orbs.push({
              x: sm.x,
              y: sm.y + 12,
              vx: Math.cos(ang) * spd,
              vy: Math.sin(ang) * spd,
              parried: false,
              perfect: false,
              r: 8.5,
            });
          }
        }
      }

      for (const cp of centipedes) {
        if (cp.segments.length === 0) continue;
        const head = cp.segments[0];
        head.x += cp.vx * dt;
        head.y += Math.sin(elapsed * 3.4 + cp.phase) * 34 * dt;
        head.y = Math.max(178, Math.min(300, head.y));
        if (head.x < 38) {
          head.x = 38;
          cp.vx = Math.abs(cp.vx);
          head.y = Math.min(290, head.y + 12);
        } else if (head.x > worldW - 38) {
          head.x = worldW - 38;
          cp.vx = -Math.abs(cp.vx);
          head.y = Math.min(290, head.y + 12);
        }

        const spacing = 24 * cp.scale;
        for (let s = 1; s < cp.segments.length; s++) {
          const prev = cp.segments[s - 1];
          const seg = cp.segments[s];
          seg.hitFlash = Math.max(0, seg.hitFlash - dt);
          const dx = prev.x - seg.x;
          const dy = prev.y - seg.y;
          const dist = Math.hypot(dx, dy);
          if (dist > spacing && dist > 0.01) {
            const pull = dist - spacing;
            seg.x += (dx / dist) * pull;
            seg.y += (dy / dist) * pull;
          }
        }
        head.hitFlash = Math.max(0, head.hitFlash - dt);

        cp.shootTimer -= dt;
        if (cp.shootTimer <= 0) {
          cp.shootTimer = Math.max(1.1, 2.0 - cp.segments.length * 0.08);
          const activeHostile = orbs.filter((o) => !o.parried).length;
          if (activeHostile < 12) {
            const ang = Math.atan2(py - head.y, px - head.x);
            orbs.push({
              x: head.x,
              y: head.y + 14,
              vx: Math.cos(ang) * 245,
              vy: Math.sin(ang) * 245,
              parried: false,
              perfect: false,
              r: 10,
            });
          }
        }
      }

      for (const en of enemies) {
        en.hitFlash = Math.max(0, en.hitFlash - dt);
        en.x += en.vx * dt;
        if (en.x < 48) {
          en.x = 48;
          en.vx = Math.abs(en.vx);
        } else if (en.x > worldW - 48) {
          en.x = worldW - 48;
          en.vx = -Math.abs(en.vx);
        }

        en.shootTimer -= dt;
        if (en.shootTimer <= 0.45 && en.shootTimer > 0) {
          en.warnTimer = 0.45 - en.shootTimer;
        }
        if (en.shootTimer <= 0) {
          en.warnTimer = 0;
          en.shootTimer =
            en.kind === 'behemoth'
              ? 2.25 + Math.random() * 0.75
              : en.kind === 'golem'
              ? 2.4 + Math.random() * 0.9
              : en.kind === 'warlock'
              ? 1.9 + Math.random() * 0.85
              : 2.2 + Math.random();
          const activeHostile = orbs.filter((o) => !o.parried).length;
          if (activeHostile < 14) {
            const baseAng = Math.atan2(py - en.y, px - en.x);
            if (en.kind === 'behemoth') {
              for (const off of [-0.36, -0.12, 0.12, 0.36]) {
                orbs.push({
                  x: en.x,
                  y: en.y + 24,
                  vx: Math.cos(baseAng + off) * 235,
                  vy: Math.sin(baseAng + off) * 235,
                  parried: false,
                  perfect: false,
                  r: 13,
                });
              }
            } else if (en.kind === 'golem') {
              for (const off of [-0.26, 0, 0.26]) {
                orbs.push({
                  x: en.x,
                  y: en.y + 18,
                  vx: Math.cos(baseAng + off) * 225,
                  vy: Math.sin(baseAng + off) * 225,
                  parried: false,
                  perfect: false,
                  r: 11,
                });
              }
            } else {
              orbs.push({
                x: en.x,
                y: en.y + 16,
                vx: Math.cos(baseAng) * (en.kind === 'warlock' ? 275 : 230),
                vy: Math.sin(baseAng) * (en.kind === 'warlock' ? 275 : 230),
                parried: false,
                perfect: false,
                r: 10,
              });
            }
          }
        }
      }

      for (let i = orbs.length - 1; i >= 0; i--) {
        const o = orbs[i];
        o.x += o.vx * dt;
        o.y += o.vy * dt;

        if (o.x < 16 || o.x > worldW - 16) {
          o.vx = -o.vx;
          o.x = Math.max(16, Math.min(worldW - 16, o.x));
        }

        if (o.parried) {
          let hitSomething = false;
          for (let sj = smallEnemies.length - 1; sj >= 0 && !hitSomething; sj--) {
            const sm = smallEnemies[sj];
            if (Math.hypot(o.x - sm.x, o.y - sm.y) < 25) {
              hitSomething = true;
              sm.hp -= o.perfect ? 2 : 1;
              sm.hitFlash = 0.16;
              orbs.splice(i, 1);
              if (sm.hp <= 0) {
                defeated++;
                smallEnemies.splice(sj, 1);
                sfx.pickup();
                g.shake.add(0.22);
                g.particles.burst(sm.x - cam.x, sm.y - cam.y, '#c084fc', 16);
              }
              break;
            }
          }

          for (let ci = centipedes.length - 1; ci >= 0 && !hitSomething; ci--) {
            const cp = centipedes[ci];
            for (let si = 0; si < cp.segments.length; si++) {
              const seg = cp.segments[si];
              if (Math.hypot(o.x - seg.x, o.y - seg.y) < 22 * cp.scale + 4) {
                hitSomething = true;
                orbs.splice(i, 1);
                g.particles.burst(seg.x - cam.x, seg.y - cam.y, '#fbbf24', 15);
                g.shake.add(0.24);
                g.hitstop(0.025);

                const removeCount = o.perfect && cp.segments.length > 1 ? 2 : 1;
                const before = cp.segments.slice(0, si);
                const after = cp.segments.slice(si + removeCount);
                defeated += Math.min(removeCount, cp.segments.length - si);
                centipedes.splice(ci, 1);

                if (before.length > 0) {
                  centipedes.push({
                    segments: before,
                    vx: cp.vx,
                    vy: 0,
                    shootTimer: 1.05,
                    phase: cp.phase,
                    scale: cp.scale,
                  });
                }
                if (after.length > 0) {
                  centipedes.push({
                    segments: after,
                    vx: -cp.vx,
                    vy: 0,
                    shootTimer: 1.2,
                    phase: cp.phase + 1.5,
                    scale: cp.scale,
                  });
                }
                if (before.length === 0 && after.length === 0) sfx.pickup();
                else sfx.knock();
                break;
              }
            }
          }

          for (let j = enemies.length - 1; j >= 0 && !hitSomething; j--) {
            const en = enemies[j];
            const hitR = en.kind === 'behemoth' ? 44 : en.kind === 'golem' ? 35 : 30;
            if (Math.hypot(o.x - en.x, o.y - en.y) < hitR) {
              hitSomething = true;
              const dmg = o.perfect ? 2 : 1;
              en.hp -= dmg;
              en.hitFlash = 0.16;
              orbs.splice(i, 1);
              if (en.hp <= 0) {
                defeated++;
                enemies.splice(j, 1);
                sfx.pickup();
                g.shake.add(0.32);
                g.hitstop(0.03);
                g.particles.burst(en.x - cam.x, en.y - cam.y, '#fbbf24', 20);
              } else {
                sfx.knock();
                g.shake.add(0.2);
                g.particles.burst(en.x - cam.x, en.y - cam.y, '#38bdf8', 12);
              }
              break;
            }
          }
          if (hitSomething) continue;
        } else {
          const dist = Math.hypot(o.x - px, o.y - py);
          if (shieldTimer > 0 && dist < 52) {
            o.parried = true;
            o.perfect = shieldAge <= 0.18;

            const candidates: { x: number; y: number }[] = [
              ...enemies.map((en) => ({ x: en.x, y: en.y })),
              ...smallEnemies.map((sm) => ({ x: sm.x, y: sm.y })),
            ];
            for (const cp of centipedes) {
              for (const seg of cp.segments) candidates.push({ x: seg.x, y: seg.y });
            }
            const target =
              candidates.length > 0
                ? candidates.reduce((best, t) =>
                    Math.hypot(t.x - px, t.y - py) < Math.hypot(best.x - px, best.y - py)
                      ? t
                      : best
                  )
                : { x: worldW / 2, y: 90 };

            const ang = Math.atan2(target.y - o.y, target.x - o.x);
            const spd = o.perfect ? 610 : 510;
            o.vx = Math.cos(ang) * spd;
            o.vy = Math.sin(ang) * spd;
            sfx.runeSuccess();
            g.particles.burst(o.x - cam.x, o.y - cam.y, o.perfect ? '#fef08a' : '#fde047', o.perfect ? 18 : 11);
            continue;
          }
          if (invuln <= 0 && dist < 21) {
            if (!g.tryAbsorbArmorHit?.()) {
              lives--;
              sfx.hit();
            }
            invuln = 1.1;
            orbs.splice(i, 1);
            g.shake.add(0.45);
            g.particles.burst(px - cam.x, py - cam.y, '#fb7185', 14);
            continue;
          }
        }

        if (o.y < -30 || o.y > worldH + 30) orbs.splice(i, 1);
      }

      const remainingSegs = centipedes.reduce((acc, c) => acc + c.segments.length, 0);
      if (enemies.length === 0 && remainingSegs === 0 && smallEnemies.length === 0) {
        if (wave < totalWaves) {
          wave++;
          orbs.length = 0;
          spawnWave(wave);
        } else {
          done = true;
          g.callbacks.onWin(1950 + lives * 170);
          return;
        }
      }

      if (lives <= 0) {
        done = true;
        g.callbacks.onLose(defeated * 65, 'Мрачные многоножки и левиафаны пробили щит');
        return;
      }

      g.callbacks.onHudUpdate({
        score: defeated,
        target: totalTargets,
        progressLabel: `Волна ${wave}/${totalWaves} · ${defeated}/${totalTargets}`,
        hp: lives,
        maxHp: maxLives,
      });
    },
    render(c, g) {
      c.save();
      c.translate(-cam.x, -cam.y);

      // Ominous Dark Arcane Courtyard Cobblestone Floor & Ritual Runes
      drawCobblestoneFloor(c, worldW, worldH, 0, {
        base: '#160b11',
        tileA: 'rgba(190, 18, 60, 0.05)',
        tileB: 'rgba(0, 0, 0, 0.28)',
        seam: 'rgba(244, 114, 182, 0.085)',
        seedOffset: 17,
      });

      // Double glowing summoning ritual rings & perimeter stone border
      c.strokeStyle = 'rgba(225, 29, 72, 0.24)';
      c.lineWidth = 3;
      c.beginPath();
      c.arc(worldW / 2, worldH * 0.54, 200, 0, Math.PI * 2);
      c.stroke();
      c.setLineDash([12, 9]);
      c.strokeStyle = 'rgba(251, 191, 36, 0.2)';
      c.lineWidth = 2;
      c.beginPath();
      c.arc(worldW / 2, worldH * 0.54, 155, 0, Math.PI * 2);
      c.stroke();
      c.setLineDash([]);

      c.strokeStyle = '#3c1e2a';
      c.lineWidth = 14;
      c.strokeRect(7, 7, worldW - 14, worldH - 14);
      for (const [bx, by] of [
        [44, 52],
        [worldW - 44, 52],
        [44, worldH - 44],
        [worldW - 44, worldH - 44],
        [44, worldH * 0.5],
        [worldW - 44, worldH * 0.5],
      ]) {
        drawBrazier(c, bx, by, elapsed, '#f43f5e', 'rgba(244, 63, 94, 0.34)');
      }

      // Detailed Darker Exoskeleton Centipedes escalating in scale per wave
      for (const cp of centipedes) {
        if (cp.segments.length > 1) {
          c.strokeStyle = '#4c0519';
          c.lineWidth = 12 * cp.scale;
          c.lineCap = 'round';
          c.lineJoin = 'round';
          c.beginPath();
          c.moveTo(cp.segments[0].x, cp.segments[0].y);
          for (let s = 1; s < cp.segments.length; s++) {
            c.lineTo(cp.segments[s].x, cp.segments[s].y);
          }
          c.stroke();
        }
        for (let s = cp.segments.length - 1; s >= 0; s--) {
          const seg = cp.segments[s];
          const segAngle =
            s === 0
              ? cp.vx >= 0
                ? 0
                : Math.PI
              : Math.atan2(cp.segments[s - 1].y - seg.y, cp.segments[s - 1].x - seg.x);
          drawDetailedCentipedeSegment(
            c,
            seg.x,
            seg.y,
            s,
            segAngle,
            cp.scale,
            elapsed,
            seg.hitFlash > 0
          );
        }
      }

      for (const sm of smallEnemies) {
        const isFlashed = sm.hitFlash > 0;
        if (sm.kind === 'spider') {
          drawDetailedSpiderEnemy(c, sm.x, sm.y, elapsed + sm.phase, 1.05, isFlashed);
        } else if (sm.kind === 'bat') {
          drawVoidBatImp(c, sm.x, sm.y, elapsed + sm.phase, 1.05, isFlashed);
        } else {
          drawChitinScarab(c, sm.x, sm.y, elapsed + sm.phase, 1.05, isFlashed);
        }
      }

      for (const en of enemies) {
        if (en.warnTimer > 0) {
          c.strokeStyle = 'rgba(251, 191, 36, 0.72)';
          c.lineWidth = 2.5;
          c.beginPath();
          c.arc(en.x, en.y, 26 + Math.sin(elapsed * 20) * 3, 0, Math.PI * 2);
          c.stroke();
        }
        drawArcaneEnemyShip(
          c,
          en.x,
          en.y,
          en.kind === 'behemoth'
            ? 'behemoth'
            : en.kind === 'golem'
            ? 'carrier'
            : en.kind === 'warlock'
            ? 'warlock'
            : 'scout',
          elapsed,
          en.hitFlash > 0,
          en.hp,
          en.maxHp
        );
      }

      for (const o of orbs) {
        c.fillStyle = o.perfect ? '#fef08a' : o.parried ? '#fde047' : '#fb7185';
        c.beginPath();
        c.arc(o.x, o.y, o.r + (o.perfect ? 2 : 0), 0, Math.PI * 2);
        c.fill();
        c.strokeStyle = '#fffbeb';
        c.lineWidth = 2;
        c.stroke();
      }

      renderWeaponCombat(c, combat, elapsed);

      if (shieldTimer > 0) {
        const isPerfectWindow = shieldAge <= 0.18;
        c.strokeStyle = isPerfectWindow ? '#fef08a' : '#fbbf24';
        c.lineWidth = isPerfectWindow ? 9 : 7;
        c.lineCap = 'round';
        c.beginPath();
        c.arc(px, py, 42, Math.PI * 1.08, Math.PI * 1.92);
        c.stroke();
        c.fillStyle = 'rgba(251, 191, 36, 0.2)';
        c.beginPath();
        c.arc(px, py, 40, Math.PI * 1.08, Math.PI * 1.92);
        c.fill();
      } else {
        c.strokeStyle = 'rgba(253, 224, 71, 0.25)';
        c.lineWidth = 2;
        c.beginPath();
        c.arc(px, py, 34, Math.PI * 1.2, Math.PI * 1.8);
        c.stroke();
      }

      drawPlayerMiniShip(c, px, py, 1.06, g.profile, {
        time: elapsed,
        hitFlash: invuln > 0 && Math.floor(invuln * 14) % 2 === 0,
        shieldActive: shieldTimer > 0,
      });

      c.restore();

      if (waveBannerTimer > 0) {
        c.save();
        c.globalAlpha = Math.min(1, waveBannerTimer * 2);
        c.fillStyle = 'rgba(43, 28, 24, 0.88)';
        c.strokeStyle = '#f472b6';
        c.lineWidth = 2.5;
        c.beginPath();
        c.roundRect(g.width / 2 - 96, 304, 192, 44, 14);
        c.fill();
        c.stroke();
        c.fillStyle = '#fbcfe8';
        c.font = '800 15px Manrope, sans-serif';
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        c.fillText(`ВОЛНА ${wave} ИЗ ${totalWaves}`, g.width / 2, 326);
        c.restore();
      }
    },
  };
}

// 8. MINECART RUSH (18-GEM CRYSTAL CAVERN: Smooth rail switching without accidental jumps, joystick/swipe/keyboard support, 4 hearts)
export function createMinecartRushGame(ctx: MiniGameContext): MiniGameInstance {
  const targetGems = 18;
  const maxLives = 4;
  let gems = 0;
  let lane = 1; // 0, 1, 2
  const railYs = [ctx.height * 0.36, ctx.height * 0.56, ctx.height * 0.76];
  let cartY = railYs[1];
  let cartTilt = 0;
  let jumpZ = 0;
  let jumpVz = 0;
  let jumpBuffer = 0;
  const cartX = 96;
  let lives = maxLives;
  let invuln = 0;
  let elapsed = 0;
  let scrollDist = 0;
  let spawnTimer = 0.85;
  let sparkTimer = 0;
  let rowIndex = 0;
  let done = false;

  // Input state tracking so swipes & W/ArrowUp NEVER trigger accidental jumps
  let pressStartX = 0;
  let pressStartY = 0;
  let swipedDuringPress = false;
  let stickAxisDir: -1 | 0 | 1 = 0;
  let stickRepeatTimer = 0;

  interface AllyCart {
    avatarId: 'depro' | 'sahiko' | 'omlet' | 'benzi';
    name: string;
    color: string;
    lane: number;
    x: number;
    y: number;
    alive: boolean;
    falling: boolean;
    vy: number;
    rot: number;
    explodeAtGem: number;
    explodeAtSec: number;
    lines: string[];
    deathLine: string;
    speech: string;
    speechTimer: number;
    nextSpeakCd: number;
  }

  const allies: AllyCart[] = [
    {
      avatarId: 'depro',
      name: 'Депро',
      color: '#f59e0b',
      lane: 0,
      x: cartX + 82,
      y: railYs[0],
      alive: true,
      falling: false,
      vy: 0,
      rot: 0,
      explodeAtGem: 3,
      explodeAtSec: 10,
      lines: ['Погнали за Симоном!', 'Какие быстрые рельсы!', 'Впереди обрыв!'],
      deathLine: 'Ой в меня прилетело!',
      speech: 'Погнали за Симоном!',
      speechTimer: 2.2,
      nextSpeakCd: 5.6,
    },
    {
      avatarId: 'sahiko',
      name: 'Сахико',
      color: '#f472b6',
      lane: 2,
      x: cartX + 124,
      y: railYs[2],
      alive: true,
      falling: false,
      vy: 0,
      rot: 0,
      explodeAtGem: 7,
      explodeAtSec: 19,
      lines: ['Держись крепче!', 'Спаси Симона!', 'Удачи на повороте!'],
      deathLine: 'Не сбавляй ход!',
      speech: 'Держись крепче!',
      speechTimer: 2.2,
      nextSpeakCd: 6.4,
    },
    {
      avatarId: 'omlet',
      name: 'Омлет',
      color: '#facc15',
      lane: 0,
      x: cartX + 166,
      y: railYs[0],
      alive: true,
      falling: false,
      vy: 0,
      rot: 0,
      explodeAtGem: 11,
      explodeAtSec: 28,
      lines: ['Вперёд не тормози!', 'Кто бросил вагонетку?!', 'Почти доехали...'],
      deathLine: 'Мои колёса отвалились!',
      speech: 'Вперёд не тормози!',
      speechTimer: 0,
      nextSpeakCd: 3.0,
    },
    {
      avatarId: 'benzi',
      name: 'Бензи',
      color: '#fdba74',
      lane: 2,
      x: cartX + 206,
      y: railYs[2],
      alive: true,
      falling: false,
      vy: 0,
      rot: 0,
      explodeAtGem: 15,
      explodeAtSec: 36,
      lines: ['Симон ждёт тебя!', 'Ещё чуть-чуть!', 'Осторожно обрыв рельс!'],
      deathLine: 'Дальше ты одна!',
      speech: 'Симон ждёт тебя!',
      speechTimer: 0,
      nextSpeakCd: 3.5,
    },
  ];

  interface TrackEntity {
    x: number;
    lane: number;
    kind: 'gem' | MinecartHazardKind;
    collected?: boolean;
  }
  const entities: TrackEntity[] = [];

  function spawnWaveRow() {
    const plan = buildMinecartWave(rowIndex, gems);
    rowIndex++;
    if (plan.gemLane !== null) {
      entities.push({ x: ctx.width + 64, lane: plan.gemLane, kind: 'gem' });
    }
    for (let i = 0; i < plan.hazards.length; i++) {
      const h = plan.hazards[i];
      entities.push({
        x: ctx.width + 72,
        lane: h.lane,
        kind: h.kind,
      });
    }
  }
  spawnWaveRow();

  return {
    update(dt, input, g) {
      if (done) return;
      elapsed += dt;
      invuln = Math.max(0, invuln - dt);
      const speed = Math.min(355, 220 + elapsed * 2.4 + gems * 4.5);
      scrollDist += speed * dt;

      // Track pointer press vs swipe so swiping between rails never causes an accidental jump
      if (input.pointerJustPressed) {
        pressStartX = input.pointerX;
        pressStartY = input.pointerY;
        swipedDuringPress = false;
      }
      if (input.pointerDown) {
        const dragDist = Math.hypot(input.pointerX - pressStartX, input.pointerY - pressStartY);
        if (dragDist > 16 || input.swipeDir !== null) {
          swipedDuringPress = true;
        }
      }

      // Virtual joystick vertical rail switching (edge-triggered + gentle repeat)
      let stickStep: -1 | 0 | 1 = 0;
      if (input.virtualMoveY < -0.55) {
        if (stickAxisDir !== -1 || stickRepeatTimer <= 0) {
          stickStep = -1;
          stickAxisDir = -1;
          stickRepeatTimer = 0.28;
        }
      } else if (input.virtualMoveY > 0.55) {
        if (stickAxisDir !== 1 || stickRepeatTimer <= 0) {
          stickStep = 1;
          stickAxisDir = 1;
          stickRepeatTimer = 0.28;
        }
      } else if (Math.abs(input.virtualMoveY) < 0.35) {
        stickAxisDir = 0;
        stickRepeatTimer = 0;
      }
      if (stickRepeatTimer > 0) stickRepeatTimer = Math.max(0, stickRepeatTimer - dt);

      const moveUp =
        input.justPressedKeys.has('ArrowUp') ||
        input.justPressedKeys.has('KeyW') ||
        input.swipeDir === 'up' ||
        stickStep === -1;

      const moveDown =
        input.justPressedKeys.has('ArrowDown') ||
        input.justPressedKeys.has('KeyS') ||
        input.swipeDir === 'down' ||
        stickStep === 1;

      if (moveUp) {
        if (lane > 0) {
          lane--;
          sfx.knock();
        }
      } else if (moveDown) {
        if (lane < 2) {
          lane++;
          sfx.knock();
        }
      }

      // Explicit jump inputs only (Space, Enter, Jump button, or a clean tap without swipe)
      const explicitJump =
        input.actionButtonJustPressed ||
        input.justPressedKeys.has('Space') ||
        input.justPressedKeys.has('Enter') ||
        (input.pointerJustReleased && !swipedDuringPress);

      if (explicitJump) {
        jumpBuffer = 0.14;
      } else if (jumpBuffer > 0) {
        jumpBuffer = Math.max(0, jumpBuffer - dt);
      }

      if (jumpBuffer > 0 && jumpZ <= 1) {
        jumpVz = 540;
        jumpBuffer = 0;
        sfx.jump();
        g.particles.burst(cartX, cartY, '#fbbf24', 7);
      }

      if (jumpZ > 0 || jumpVz > 0) {
        jumpVz -= 1220 * dt;
        jumpZ += jumpVz * dt;
        if (jumpZ <= 0) {
          jumpZ = 0;
          jumpVz = 0;
        }
      }

      const prevCartY = cartY;
      cartY += (railYs[lane] - cartY) * Math.min(1, dt * 18);
      const dyVel = (cartY - prevCartY) / Math.max(0.001, dt);
      const targetTilt = Math.max(-0.22, Math.min(0.22, dyVel * 0.00035 - jumpVz * 0.00028));
      cartTilt += (targetTilt - cartTilt) * Math.min(1, dt * 14);

      // Rail sparks fly from minecart wheels at high speed!
      sparkTimer -= dt;
      if (jumpZ <= 1 && sparkTimer <= 0) {
        sparkTimer = Math.max(0.06, 0.15 - (speed - 220) * 0.00035);
        g.particles.spawn(
          cartX - 18,
          cartY + 11,
          -130 - Math.random() * 60,
          -25 - Math.random() * 40,
          '#fde047',
          2.6,
          0.25,
          220
        );
      }

      // Update companion minecart riders (smooth wheel hum instead of jarring vertical bounce)
      for (let ai = 0; ai < allies.length; ai++) {
        const ally = allies[ai];
        if (ally.speechTimer > 0) ally.speechTimer -= dt;
        if (!ally.alive) {
          if (ally.falling) {
            ally.vy += 680 * dt;
            ally.y += ally.vy * dt;
            ally.x -= 160 * dt;
            ally.rot += dt * 7;
            if (ally.y > g.height + 60) ally.falling = false;
          }
          continue;
        }

        const targetX = Math.min(
          g.width - 54,
          cartX + 84 + ai * 42 + Math.sin(elapsed * 1.6 + ai) * 10
        );
        ally.x += (targetX - ally.x) * Math.min(1, dt * 4);
        ally.y = railYs[ally.lane] + Math.sin(elapsed * 7 + ai * 2) * 0.5;

        ally.nextSpeakCd -= dt;
        if (ally.nextSpeakCd <= 0) {
          ally.nextSpeakCd = 5.5 + Math.random() * 4;
          ally.speech = ally.lines[Math.floor(Math.random() * ally.lines.length)];
          ally.speechTimer = 2.4;
          sfx.npcSpeak();
        }

        if (gems >= ally.explodeAtGem || elapsed >= ally.explodeAtSec) {
          ally.alive = false;
          ally.falling = true;
          ally.vy = -240;
          ally.speech = ally.deathLine;
          ally.speechTimer = 2.4;
          sfx.explosion();
          g.shake.add(0.28);
          g.particles.burst(ally.x, ally.y, '#fb7185', 20);
        }
      }

      spawnTimer -= dt;
      if (spawnTimer <= 0) {
        spawnTimer = Math.max(0.92, 1.38 - elapsed * 0.004 - gems * 0.012);
        spawnWaveRow();
      }

      for (let i = entities.length - 1; i >= 0; i--) {
        const ent = entities[i];
        ent.x -= speed * dt;

        const sameRail = ent.lane === lane;
        const dx = Math.abs(ent.x - cartX);

        if (ent.kind === 'gem' && !ent.collected && sameRail && dx < 38 && jumpZ < 70) {
          ent.collected = true;
          gems++;
          sfx.pickup();
          g.particles.burst(cartX, cartY - jumpZ, '#38bdf8', 14);
          entities.splice(i, 1);
          if (gems >= targetGems) {
            done = true;
            g.callbacks.onWin(1750 + lives * 160);
            return;
          }
          continue;
        }

        if (sameRail && invuln <= 0) {
          const hitBomb = ent.kind === 'bombCart' && dx < 21 && jumpZ < 20;
          const hitGap = ent.kind === 'gap' && dx < 18 && jumpZ < 10;
          if (hitBomb || hitGap) {
            if (!g.tryAbsorbArmorHit?.()) {
              lives--;
              sfx.hit();
            }
            invuln = 1.6;
            g.shake.add(0.4);
            g.particles.burst(cartX, cartY - jumpZ, '#fb7185', 16);
            entities.splice(i, 1);
            if (lives <= 0) {
              done = true;
              g.callbacks.onLose(gems * 95, 'Вагонетка сошла с рельсов');
              return;
            }
            continue;
          }
        }

        if (ent.x < -75) entities.splice(i, 1);
      }

      g.callbacks.onHudUpdate({
        score: gems,
        target: targetGems,
        progressLabel: `${gems}/${targetGems}`,
        hp: lives,
        maxHp: maxLives,
      });
    },
    render(c, g) {
      // Layered rock cavern ceiling & floor silhouettes
      c.fillStyle = '#180c0f';
      c.fillRect(0, 0, g.width, 62);
      c.fillRect(0, g.height - 44, g.width, 44);

      // Glowing amber/cyan crystal clusters embedded in background rock walls
      const rockShift = -(scrollDist * 0.25) % 160;
      for (let rx = rockShift - 160; rx < g.width + 160; rx += 160) {
        c.fillStyle = 'rgba(56, 189, 248, 0.22)';
        c.beginPath();
        c.moveTo(rx + 28, 62);
        c.lineTo(rx + 36, 92);
        c.lineTo(rx + 46, 62);
        c.fill();
        c.fillStyle = 'rgba(251, 191, 36, 0.22)';
        c.beginPath();
        c.moveTo(rx + 100, g.height - 44);
        c.lineTo(rx + 110, g.height - 76);
        c.lineTo(rx + 120, g.height - 44);
        c.fill();
      }

      // Scrolling Wooden Mine Support Timber Frames & Hanging Lanterns
      const archShift = -(scrollDist * 0.48) % 150;
      for (let x = archShift - 150; x < g.width + 150; x += 150) {
        c.fillStyle = 'rgba(120, 53, 15, 0.34)';
        c.fillRect(x, 60, 16, g.height - 104);
        c.fillRect(x, 60, 150, 14);
        const lx = x + 75 + Math.sin(elapsed * 3.5 + x) * 3;
        c.fillStyle = 'rgba(253, 224, 71, 0.22)';
        c.beginPath();
        c.arc(lx, 90, 20, 0, Math.PI * 2);
        c.fill();
        c.fillStyle = '#fef08a';
        c.fillRect(lx - 4, 78, 8, 12);
      }

      // Speed wind lines
      const curSpd = Math.min(355, 220 + elapsed * 2.4 + gems * 4.5);
      if (curSpd > 270) {
        c.strokeStyle = 'rgba(254, 243, 199, 0.14)';
        c.lineWidth = 1.5;
        for (let s = 0; s < 5; s++) {
          const sx = (((s * 97 - scrollDist * 1.4) % g.width) + g.width) % g.width;
          const sy = 110 + s * 95;
          c.beginPath();
          c.moveTo(sx, sy);
          c.lineTo(sx + 34, sy);
          c.stroke();
        }
      }

      // 3 Stone Mine Rails & Wooden Sleepers + Active Rail Highlight
      for (let r = 0; r < 3; r++) {
        const ry = railYs[r];
        if (r === lane) {
          c.fillStyle = 'rgba(251, 191, 36, 0.08)';
          c.fillRect(0, ry - 24, g.width, 46);
        }
        c.fillStyle = '#5c3322';
        const sleeperShift = -(scrollDist % 28);
        for (let sx = sleeperShift; sx < g.width + 28; sx += 28) {
          c.fillRect(sx, ry + 8, 8, 12);
        }
        c.strokeStyle = r === lane ? '#fde68a' : '#d6d3d1';
        c.lineWidth = r === lane ? 4 : 3.5;
        c.beginPath();
        c.moveTo(0, ry + 11);
        c.lineTo(g.width, ry + 11);
        c.stroke();
      }

      // Incoming off-screen hazard indicators on the right edge
      for (const ent of entities) {
        if (ent.kind !== 'gem' && ent.x > g.width - 6 && ent.x < g.width + 85) {
          const ry = railYs[ent.lane];
          const pulse = 0.55 + Math.sin(elapsed * 18) * 0.35;
          c.save();
          c.globalAlpha = pulse;
          c.fillStyle = '#fb7185';
          c.beginPath();
          c.arc(g.width - 18, ry - 6, 10, 0, Math.PI * 2);
          c.fill();
          c.fillStyle = '#fffaf2';
          c.font = '800 13px Manrope, sans-serif';
          c.textAlign = 'center';
          c.textBaseline = 'middle';
          c.fillText('!', g.width - 18, ry - 5);
          c.restore();
        }
      }

      for (const ent of entities) {
        const ry = railYs[ent.lane];
        if (ent.kind === 'gap') {
          // True broken rail chasm cutting through the track with wooden end-stops
          c.fillStyle = '#180c0f';
          c.fillRect(ent.x - 24, ry + 5, 48, 20);
          c.fillStyle = '#78350f';
          c.fillRect(ent.x - 28, ry + 4, 5, 16);
          c.fillRect(ent.x + 23, ry + 4, 5, 16);
          c.fillStyle = '#fb7185';
          c.fillRect(ent.x - 28, ry + 4, 5, 5);
          c.fillRect(ent.x + 23, ry + 4, 5, 5);
        } else if (ent.kind === 'gem') {
          drawCrystalGem(c, ent.x, ry - 16, 14, elapsed * 5);
        } else {
          // Explosive enemy minecart riding directly on the rail with wheels and fuse spark
          c.fillStyle = '#4c1d24';
          c.strokeStyle = '#fb7185';
          c.lineWidth = 2.4;
          c.beginPath();
          c.moveTo(ent.x - 22, ry - 18);
          c.lineTo(ent.x + 22, ry - 18);
          c.lineTo(ent.x + 17, ry + 5);
          c.lineTo(ent.x - 17, ry + 5);
          c.closePath();
          c.fill();
          c.stroke();
          // Dynamite sticks inside cart
          c.fillStyle = '#ef4444';
          c.fillRect(ent.x - 9, ry - 24, 6, 8);
          c.fillRect(ent.x - 1, ry - 25, 6, 9);
          c.fillRect(ent.x + 7, ry - 23, 5, 7);
          c.fillStyle = '#fde047';
          c.beginPath();
          c.arc(ent.x + 2, ry - 28, 3.2 + Math.sin(elapsed * 20) * 1.1, 0, Math.PI * 2);
          c.fill();
          // Minecart wheels sitting on rail
          c.fillStyle = '#44403c';
          c.beginPath();
          c.arc(ent.x - 11, ry + 8, 4.5, 0, Math.PI * 2);
          c.arc(ent.x + 11, ry + 8, 4.5, 0, Math.PI * 2);
          c.fill();
        }
      }

      // Companion Allied Minecarts (and falling derailed carts)
      for (const ally of allies) {
        if (!ally.alive && !ally.falling) continue;
        c.save();
        c.globalAlpha = ally.falling ? 1 : 0.85;
        c.translate(ally.x, ally.y);
        c.rotate(ally.rot);
        drawCharacterAvatarOnCanvas(c, 0, -16, 13, ally.avatarId, {
          ringColor: ally.color,
          hideLabel: true,
        });
        c.fillStyle = '#78350f';
        c.strokeStyle = ally.color;
        c.lineWidth = 2;
        c.beginPath();
        c.moveTo(-19, -9);
        c.lineTo(19, -9);
        c.lineTo(15, 7);
        c.lineTo(-15, 7);
        c.closePath();
        c.fill();
        c.stroke();
        c.fillStyle = '#44403c';
        c.beginPath();
        c.arc(-10, 9, 4.5, 0, Math.PI * 2);
        c.arc(10, 9, 4.5, 0, Math.PI * 2);
        c.fill();
        c.restore();

        if (ally.speechTimer > 0) {
          drawBossSpeechBubble(c, ally.x, ally.y - 36, ally.speech, g.width, {
            speakerName: ally.name,
            accentColor: ally.color,
            alpha: Math.min(1, ally.speechTimer * 2),
          });
        }
      }

      // Minecart Warm Headlight Cone
      const drawY = cartY - jumpZ;
      const cone = c.createLinearGradient(cartX + 20, drawY - 4, cartX + 170, drawY - 4);
      cone.addColorStop(0, 'rgba(253, 224, 71, 0.3)');
      cone.addColorStop(1, 'transparent');
      c.fillStyle = cone;
      c.beginPath();
      c.moveTo(cartX + 20, drawY - 6);
      c.lineTo(cartX + 175, drawY - 34);
      c.lineTo(cartX + 175, drawY + 22);
      c.closePath();
      c.fill();

      // Ground shadow under cart
      c.fillStyle = 'rgba(0,0,0,0.32)';
      c.beginPath();
      c.ellipse(cartX, cartY + 13, Math.max(10, 22 - jumpZ * 0.1), 6, 0, 0, Math.PI * 2);
      c.fill();

      // Player Minecart + Avatar with smooth banking tilt
      c.save();
      c.translate(cartX, drawY);
      c.rotate(cartTilt);

      drawPlayerAvatarOnCanvas(c, 0, -18, 16, g.profile, {
        hitFlash: invuln > 0 && Math.floor(invuln * 14) % 2 === 0,
      });

      // Detailed Riveted Minecart Body
      c.fillStyle = '#b45309';
      c.strokeStyle = '#fde047';
      c.lineWidth = 2.5;
      c.beginPath();
      c.moveTo(-24, -10);
      c.lineTo(24, -10);
      c.lineTo(19, 8);
      c.lineTo(-19, 8);
      c.closePath();
      c.fill();
      c.stroke();
      c.fillStyle = '#fde047';
      c.fillRect(21, -6, 5, 6); // Front lamp

      for (const wx of [-13, 13]) {
        c.fillStyle = '#44403c';
        c.beginPath();
        c.arc(wx, 10, 5.5, 0, Math.PI * 2);
        c.fill();
        c.strokeStyle = '#fde047';
        c.lineWidth = 1.5;
        c.stroke();
      }
      c.restore();
    },
  };
}

// 9. GRAPPLE HOOK CANYON (22 Runes + Infinite Procedural Ceiling Anchors + Smooth Swing Physics + Updrafts)
export function createGrappleCanyonGame(ctx: MiniGameContext): MiniGameInstance {
  const targetRunes = 22;
  let runes = 0;
  let worldX = 0;
  let py = ctx.height * 0.34;
  let vx = 195;
  let vy = -80;
  let lives = 3;
  let invuln = 0;
  let elapsed = 0;
  let done = false;
  const screenPx = 115;

  interface Anchor {
    x: number;
    y: number;
    kind: 'normal' | 'golden' | 'crumble';
    crumbleTimer: number;
    broken: boolean;
  }
  interface SkyRune {
    x: number;
    y: number;
    collected: boolean;
  }
  interface Saw {
    x: number;
    y: number;
    amp: number;
    phase: number;
  }
  interface Updraft {
    x: number;
    w: number;
  }

  const anchors: Anchor[] = [];
  const skyRunes: SkyRune[] = [];
  const saws: Saw[] = [];
  const updrafts: Updraft[] = [];

  let spawnIdx = 0;
  let nextAnchorX = 195;
  function ensureHorizonGenerated(aheadWorldX: number) {
    while (nextAnchorX < aheadWorldX) {
      const i = spawnIdx++;
      const ax = nextAnchorX;
      const ay = 90 + (i % 3) * 32;
      const kind: Anchor['kind'] = i % 4 === 1 ? 'golden' : i % 7 === 6 ? 'crumble' : 'normal';
      anchors.push({ x: ax, y: ay, kind, crumbleTimer: 0, broken: false });
      skyRunes.push({
        x: ax + 78,
        y: 210 + (i % 2) * 58,
        collected: false,
      });
      if (i > 1 && i % 3 === 1) {
        saws.push({
          x: ax + 90,
          y: 448,
          amp: 42,
          phase: i * 0.9,
        });
      }
      if (i % 4 === 2) {
        updrafts.push({ x: ax + 45, w: 78 });
      }
      nextAnchorX += 155 + (i % 2) * 20;
    }
  }
  ensureHorizonGenerated(2200);

  let hookedAnchor: Anchor | null = null;
  let ropeLen = 145;

  function findCandidateAnchor(playerWorldX: number): Anchor | null {
    let best: Anchor | null = null;
    let bestDist = 375;
    for (const a of anchors) {
      if (a.broken || a.x < playerWorldX - 65) continue;
      const d = Math.hypot(a.x - playerWorldX, a.y - py);
      if (d < bestDist) {
        bestDist = d;
        best = a;
      }
    }
    return best;
  }

  return {
    update(dt, input, g) {
      if (done) return;
      elapsed += dt;
      invuln = Math.max(0, invuln - dt);

      const holding = isActionHeld(input);
      const playerWorldX = worldX + screenPx;

      if (hookedAnchor && hookedAnchor.kind === 'crumble') {
        hookedAnchor.crumbleTimer += dt;
        if (hookedAnchor.crumbleTimer >= 1.55) {
          hookedAnchor.broken = true;
          g.particles.burst(screenPx + (hookedAnchor.x - playerWorldX), hookedAnchor.y, '#a8a29e', 14);
          sfx.knock();
          hookedAnchor = null;
        }
      }

      if (holding && !hookedAnchor) {
        const best = findCandidateAnchor(playerWorldX);
        if (best) {
          hookedAnchor = best;
          ropeLen = Math.max(96, Math.min(220, Math.hypot(best.x - playerWorldX, best.y - py)));
          if (best.kind === 'golden') {
            vx = Math.min(315, vx + 45);
            sfx.runeSuccess();
            g.particles.burst(screenPx, py, '#fde047', 10);
          } else {
            sfx.knock();
          }
        }
      } else if (!holding && hookedAnchor) {
        const boost = hookedAnchor.kind === 'golden' ? 42 : 22;
        vx = Math.max(190, Math.min(315, vx + boost));
        vy = Math.min(-220, vy - 115);
        hookedAnchor = null;
        sfx.jump();
      }

      for (const up of updrafts) {
        if (Math.abs(playerWorldX - up.x) < up.w / 2) {
          vy -= 490 * dt;
        }
      }

      if (hookedAnchor) {
        vy += 495 * dt;
        const nextWorldX = playerWorldX + vx * dt;
        let nextPy = py + vy * dt;

        const dx = nextWorldX - hookedAnchor.x;
        const dy = nextPy - hookedAnchor.y;
        const d = Math.hypot(dx, dy);
        if (d > ropeLen && d > 0.01) {
          const nx = dx / d;
          const ny = dy / d;
          const clampedX = hookedAnchor.x + nx * ropeLen;
          nextPy = hookedAnchor.y + ny * ropeLen;
          const radialVel = vx * nx + vy * ny;
          if (radialVel > 0) {
            vx -= radialVel * nx;
            vy -= radialVel * ny;
          }
          vx = Math.max(190, Math.min(315, vx + 55 * dt));
          worldX = clampedX - screenPx;
        } else {
          worldX += vx * dt;
        }
        py = nextPy;
      } else {
        vy = Math.min(280, vy + 405 * dt);
        vx = Math.max(178, vx - 16 * dt);
        worldX += vx * dt;
        py += vy * dt;
      }

      if (py < 36) {
        py = 36;
        vy = Math.max(0, vy);
      }
      if (py > g.height - 26) {
        lives--;
        hookedAnchor = null;
        py = g.height * 0.36;
        vy = -240;
        vx = 185;
        invuln = 1.4;
        sfx.hit();
        g.shake.add(0.4);
      }

      const curWorldX = worldX + screenPx;
      ensureHorizonGenerated(curWorldX + g.width + 650);
      for (const sr of skyRunes) {
        if (sr.collected) continue;
        const dist = Math.hypot(sr.x - curWorldX, sr.y - py);
        if (dist < 82 && dist > 1) {
          sr.x += ((curWorldX - sr.x) / dist) * 240 * dt;
          sr.y += ((py - sr.y) / dist) * 240 * dt;
        }
        if (dist < 46) {
          sr.collected = true;
          runes++;
          sfx.pickup();
          g.particles.burst(screenPx, py, '#fde047', 14);
        }
      }

      if (invuln <= 0) {
        for (const s of saws) {
          const sy = s.y + Math.sin(elapsed * 1.9 + s.phase) * s.amp;
          if (Math.hypot(s.x - curWorldX, sy - py) < 21) {
            if (!g.tryAbsorbArmorHit?.()) {
              lives--;
              sfx.hit();
            }
            invuln = 1.35;
            g.shake.add(0.4);
            g.particles.burst(screenPx, py, '#fb7185', 14);
            break;
          }
        }
      }

      if (lives <= 0) {
        done = true;
        g.callbacks.onLose(runes * 95, 'Падение в закатный каньон');
        return;
      }
      if (runes >= targetRunes) {
        done = true;
        g.callbacks.onWin(1600 + lives * 150);
        return;
      }

      g.callbacks.onHudUpdate({
        score: runes,
        target: targetRunes,
        progressLabel: `${runes}/${targetRunes}`,
        hp: lives,
        maxHp: 3,
      });
    },
    render(c, g) {
      const playerWorldX = worldX + screenPx;

      // Rich sunset canyon background gradient + distant sunlit mesas
      const sky = c.createLinearGradient(0, 0, 0, g.height);
      sky.addColorStop(0, '#3a1d24');
      sky.addColorStop(0.55, '#582927');
      sky.addColorStop(1, '#261417');
      c.fillStyle = sky;
      c.fillRect(0, 0, g.width, g.height);

      // Glowing sunset sun orb
      c.fillStyle = 'rgba(253, 224, 71, 0.16)';
      c.beginPath();
      c.arc(g.width * 0.72, 130, 68, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = 'rgba(251, 146, 60, 0.24)';
      c.beginPath();
      c.arc(g.width * 0.72, 130, 44, 0, Math.PI * 2);
      c.fill();

      // Parallax canyon cliffs & spires
      c.fillStyle = 'rgba(180, 83, 9, 0.18)';
      for (let i = 0; i < 6; i++) {
        const rx =
          (((i * 140 - worldX * 0.18) % (g.width + 180)) + g.width + 180) %
            (g.width + 180) -
          90;
        c.beginPath();
        c.moveTo(rx - 95, g.height);
        c.lineTo(rx - 22, g.height - 190 - (i % 3) * 45);
        c.lineTo(rx + 26, g.height - 185 - (i % 2) * 50);
        c.lineTo(rx + 95, g.height);
        c.fill();
      }

      // Distant gliding canyon birds
      c.strokeStyle = 'rgba(254, 243, 199, 0.42)';
      c.lineWidth = 1.6;
      for (let b = 0; b < 4; b++) {
        const bx = (((b * 130 - elapsed * 24 - worldX * 0.08) % (g.width + 80)) + g.width + 80) % (g.width + 80) - 40;
        const by = 82 + b * 24 + Math.sin(elapsed * 4 + b) * 4;
        c.beginPath();
        c.moveTo(bx - 7, by - 3);
        c.quadraticCurveTo(bx - 2, by + 2, bx, by);
        c.quadraticCurveTo(bx + 2, by + 2, bx + 7, by - 3);
        c.stroke();
      }

      // Thermal wind updraft streams
      for (const up of updrafts) {
        const sx = screenPx + (up.x - playerWorldX);
        if (sx < -60 || sx > g.width + 60) continue;
        c.fillStyle = 'rgba(125, 211, 252, 0.09)';
        c.fillRect(sx - up.w / 2, 110, up.w, g.height - 110);
        c.strokeStyle = 'rgba(186, 230, 253, 0.38)';
        c.lineWidth = 1.5;
        for (let r = 0; r < 3; r++) {
          const ry = g.height - ((elapsed * 140 + r * 140) % (g.height - 130));
          c.beginPath();
          c.moveTo(sx - 12 + r * 12, ry);
          c.lineTo(sx - 12 + r * 12, ry - 26);
          c.stroke();
        }
      }

      // Glowing Fireflies in the canyon dusk
      for (let f = 0; f < 10; f++) {
        const fx = (((f * 97 - worldX * 0.4) % g.width) + g.width) % g.width;
        const fy = 150 + ((f * 53) % 360) + Math.sin(elapsed * 3 + f) * 8;
        c.fillStyle = `rgba(253, 224, 71, ${(0.35 + Math.sin(elapsed * 5 + f) * 0.25).toFixed(2)})`;
        c.beginPath();
        c.arc(fx, fy, 2.2, 0, Math.PI * 2);
        c.fill();
      }

      // Highlight next auto-target anchor with dotted aim preview line
      const candidate = !hookedAnchor ? findCandidateAnchor(playerWorldX) : null;
      if (candidate) {
        const cx = screenPx + (candidate.x - playerWorldX);
        c.strokeStyle = 'rgba(253, 224, 71, 0.45)';
        c.lineWidth = 2;
        c.setLineDash([6, 6]);
        c.beginPath();
        c.moveTo(screenPx, py);
        c.lineTo(cx, candidate.y);
        c.stroke();
        c.setLineDash([]);

        c.strokeStyle = 'rgba(253, 224, 71, 0.72)';
        c.lineWidth = 2;
        c.beginPath();
        c.arc(cx, candidate.y, 18 + Math.sin(elapsed * 10) * 2.5, 0, Math.PI * 2);
        c.stroke();
      }

      // Hanging Canyon Anchors & Lanterns
      for (const a of anchors) {
        if (a.broken) continue;
        const sx = screenPx + (a.x - playerWorldX);
        if (sx < -45 || sx > g.width + 45) continue;

        // Vertical ceiling support chain & glowing lantern
        c.strokeStyle = '#78350f';
        c.lineWidth = 3;
        c.beginPath();
        c.moveTo(sx, 0);
        c.lineTo(sx, a.y);
        c.stroke();

        const jitter = a.kind === 'crumble' && a.crumbleTimer > 0 ? Math.sin(elapsed * 40) * 2.5 : 0;
        c.fillStyle =
          a.kind === 'golden' ? '#fde047' : a.kind === 'crumble' ? '#a8a29e' : '#fbbf24';
        c.beginPath();
        c.arc(sx + jitter, a.y, a.kind === 'golden' ? 13 : 11, 0, Math.PI * 2);
        c.fill();
        c.strokeStyle = a.kind === 'crumble' ? '#fb7185' : '#fffbeb';
        c.lineWidth = 2.5;
        c.stroke();

        // Warm hanging lantern below every 2nd hook
        if (Math.round((a.x - 210) / 195) % 2 === 0) {
          c.fillStyle = 'rgba(251, 191, 36, 0.25)';
          c.beginPath();
          c.arc(sx + 16, a.y + 18, 14, 0, Math.PI * 2);
          c.fill();
          c.fillStyle = '#fef08a';
          c.fillRect(sx + 12, a.y + 12, 8, 11);
        }
      }

      // Segmented Metallic Grapple Chain Links!
      if (hookedAnchor && !hookedAnchor.broken) {
        const ax = screenPx + (hookedAnchor.x - playerWorldX);
        const ay = hookedAnchor.y;
        const dx = ax - screenPx;
        const dy = ay - py;
        const dist = Math.max(1, Math.hypot(dx, dy));
        const linkSteps = Math.max(4, Math.floor(dist / 12));
        for (let s = 0; s <= linkSteps; s++) {
          const t = s / linkSteps;
          const lx = screenPx + dx * t;
          const ly = py + dy * t;
          c.fillStyle = s % 2 === 0 ? '#fde047' : '#d6d3d1';
          c.beginPath();
          c.arc(lx, ly, 3.2, 0, Math.PI * 2);
          c.fill();
        }
      }

      for (const sr of skyRunes) {
        if (sr.collected) continue;
        const sx = screenPx + (sr.x - playerWorldX);
        if (sx < -30 || sx > g.width + 30) continue;
        drawCrystalGem(c, sx, sr.y, 13, elapsed * 5);
      }

      // Swinging Canyon Spiked Pendulums attached by chains
      for (const s of saws) {
        const sx = screenPx + (s.x - playerWorldX);
        if (sx < -45 || sx > g.width + 45) continue;
        const sy = s.y + Math.sin(elapsed * 1.9 + s.phase) * s.amp;
        c.strokeStyle = 'rgba(214, 211, 209, 0.35)';
        c.lineWidth = 2;
        c.beginPath();
        c.moveTo(sx, 0);
        c.lineTo(sx, sy);
        c.stroke();

        c.save();
        c.translate(sx, sy);
        c.rotate(elapsed * 5.5);
        c.fillStyle = '#fb7185';
        for (let k = 0; k < 8; k++) {
          const ang = (k * Math.PI) / 4;
          c.beginPath();
          c.moveTo(Math.cos(ang - 0.22) * 11, Math.sin(ang - 0.22) * 11);
          c.lineTo(Math.cos(ang) * 20, Math.sin(ang) * 20);
          c.lineTo(Math.cos(ang + 0.22) * 11, Math.sin(ang + 0.22) * 11);
          c.closePath();
          c.fill();
        }
        c.fillStyle = '#3b2322';
        c.beginPath();
        c.arc(0, 0, 11, 0, Math.PI * 2);
        c.fill();
        c.restore();
      }

      drawHumanoidAvatar(c, screenPx, py, 0.94, g.profile, {
        walkPhase: elapsed * 1.2,
        moving: !hookedAnchor,
        hitFlash: invuln > 0 && Math.floor(invuln * 14) % 2 === 0,
      });
    },
  };
}

// 10. BOSS #1: MASSIVE DETAILED 8-LEGGED SPIDER QUEEN POLYANA (960x680 Camera Arena, 200 HP, 10-move arsenal, 2 phases, Weapons.ts, 5 hearts, Humanoid Hero, On-Boss Speech!)
export function createSpiderBossGame(ctx: MiniGameContext): MiniGameInstance {
  const worldW = 960;
  const worldH = 680;
  const bossMaxHp: number = SPIDER_BOSS_CONFIG.maxHp;
  let bossHp: number = bossMaxHp;
  let phase: 1 | 2 = 1;
  let phaseTransitionTimer = 0;
  const maxLives = 7;
  let lives = 7;
  let invuln = 0;
  let hitFlash = 0;
  let elapsed = 0;
  let walkPhase = 0;
  let playerMoving = false;
  let done = false;

  let px = worldW / 2;
  let py = worldH - 122;
  const cam = createCamera(worldW, worldH, ctx.width, ctx.height, px - ctx.width * 0.5, (worldH - ctx.height) * 0.5);
  let fireCd = 0;

  let bx = worldW / 2;
  let by = 60;
  let bossDir = 1;
  let legCycle = 0;
  let introTimer = 2.25;
  let introWarnPlayed = false;
  let spiderState:
    | 'skitter'
    | 'web_shot'
    | 'cocoon'
    | 'pounce_windup'
    | 'pounce_slam'
    | 'venom_spiral_windup'
    | 'venom_spiral'
    | 'web_tether_windup'
    | 'web_tether_snap'
    | 'silk_prison'
    | 'leg_slam'
    | 'acid_rain'
    | 'brood_swarm'
    | 'flank_rush' = 'skitter';
  let stateTimer = 1.05;
  let cycleStep = 0;
  let pounceTargetX = worldW / 2;
  let pounceTargetY = worldH * 0.56;
  let pounceStartX = bx;
  let pounceStartY = by;
  let pounceChainLeft = 0;
  let spiralEmitTimer = 0;
  let spiralAngle = 0;
  let rushTargetX = worldW - 120;
  let rushShotTimer = 0;
  let rushPuddleTimer = 0;

  const bossQuotes = CHARACTERS.polyana.quotes;
  let quoteIdx = 0;
  let activeSpeech = bossQuotes[0];
  let speechTimer = 0;
  let speechCooldown = 2.8;

  function speakOnBoss(custom?: string) {
    activeSpeech = custom ?? bossQuotes[quoteIdx % bossQuotes.length];
    quoteIdx++;
    speechTimer = 4.6;
    speechCooldown = 7.2;
    sfx.npcSpeak();
  }

  interface WebOrb {
    x: number;
    y: number;
    vx: number;
    vy: number;
    targetY: number;
  }
  interface WebPuddle {
    x: number;
    y: number;
    r: number;
    life: number;
  }
  interface Cocoon {
    x: number;
    y: number;
    vx: number;
    vy: number;
    targetX: number;
    targetY: number;
    landed: boolean;
    hatchTimer: number;
  }
  interface Spiderling {
    x: number;
    y: number;
    hp: number;
    phase: number;
  }
  interface SilkNeedle {
    x: number;
    y: number;
    vx: number;
    vy: number;
    venom?: boolean;
  }
  interface WebTetherLine {
    x1: number;
    y1: number;
    x2: number;
    y2: number;
    active: boolean;
  }
  interface ShockRing {
    x: number;
    y: number;
    r: number;
    maxR: number;
    life: number;
    maxLife: number;
  }

  const weaponCombat = createWeaponCombat();
  const bossShield = createBossShieldState();
  const webOrbs: WebOrb[] = [];
  const webPuddles: WebPuddle[] = [];
  const cocoons: Cocoon[] = [];
  const spiderlings: Spiderling[] = [];
  const needles: SilkNeedle[] = [];
  const tetherLines: WebTetherLine[] = [];
  const shockRings: ShockRing[] = [];
  const healHearts: { x: number; y: number; life: number }[] = [];
  let healSpawnCd = 11.5;

  function spawnHealHeart(hx?: number, hy?: number) {
    if (healHearts.length >= 2) return;
    healHearts.push({
      x: hx ?? 120 + Math.random() * (worldW - 240),
      y: hy ?? 300 + Math.random() * (worldH - 380),
      life: 14,
    });
  }

  function distToSegment(
    px0: number,
    py0: number,
    x1: number,
    y1: number,
    x2: number,
    y2: number
  ): number {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const lenSq = dx * dx + dy * dy;
    if (lenSq < 1e-5) return Math.hypot(px0 - x1, py0 - y1);
    const t = Math.max(0, Math.min(1, ((px0 - x1) * dx + (py0 - y1) * dy) / lenSq));
    return Math.hypot(px0 - (x1 + t * dx), py0 - (y1 + t * dy));
  }

  function damageBoss(dmg: number, g: MiniGameContext, hitX = bx, hitY = by) {
    if (done) return;
    bossHp = Math.max(0, bossHp - dmg);
    hitFlash = 0.14;
    g.particles.burst(hitX - cam.x, hitY - cam.y, '#a16207', 10);
    if (bossHp <= SPIDER_BOSS_CONFIG.phase2Threshold && bossHp > 0 && phase === 1) {
      phase = 2;
      phaseTransitionTimer = 1.15;
      sfx.phaseShift();
      g.shake.add(0.55);
      g.particles.burst(bx - cam.x, by - cam.y, '#f472b6', 28);
      spawnHealHeart(worldW * 0.5, worldH * 0.62);
      speakOnBoss('тебе не нужно спасать его');
    }
    if (bossHp <= 0) {
      done = true;
      g.callbacks.onWin(3500 + lives * 250);
    }
  }

  function drawEightLeggedSpiderPolyana(
    c: CanvasRenderingContext2D,
    x: number,
    y: number,
    gait: number,
    flash: boolean,
    scale = 1,
    lift = 0,
    windupGlow = 0
  ) {
    const s = scale * 1.46;
    const bodyLift = -lift * 18;
    const p2 = phase === 2;
    const chitinDark = flash ? '#fffbeb' : p2 ? '#230516' : '#1b0615';
    const chitinMid = flash ? '#ffffff' : p2 ? '#7f1d1d' : '#581c45';
    const chitinAccent = flash ? '#fef08a' : p2 ? '#f43f5e' : '#db2777';
    const spineColor = flash ? '#ffffff' : p2 ? '#fda4af' : '#f9a8d4';
    const venomColor = p2 ? '#bef264' : '#84cc16';

    c.save();
    c.translate(x, y);
    c.scale(s, s);

    // Deep floor shadow (separates when leaping)
    c.fillStyle = 'rgba(8, 2, 10, 0.52)';
    c.beginPath();
    c.ellipse(0, 44 + lift * 12, 66 - lift * 10, 20 - lift * 4, 0, 0, Math.PI * 2);
    c.fill();

    c.save();
    c.translate(0, bodyLift);

    // Phase 2 arcane silk-halo + windup aura behind carapace
    if (p2 || windupGlow > 0) {
      const auraR = 64 + Math.sin(elapsed * 8) * 4 + windupGlow * 14;
      const aura = c.createRadialGradient(0, -8, 12, 0, -8, auraR);
      aura.addColorStop(0, p2 ? 'rgba(244, 63, 94, 0.36)' : 'rgba(244, 114, 182, 0.30)');
      aura.addColorStop(1, 'rgba(244, 63, 94, 0)');
      c.fillStyle = aura;
      c.beginPath();
      c.arc(0, -8, auraR, 0, Math.PI * 2);
      c.fill();

      if (p2) {
        c.strokeStyle = 'rgba(251, 113, 133, 0.34)';
        c.lineWidth = 1.4;
        c.beginPath();
        for (let i = 0; i < 8; i++) {
          const a = (i * Math.PI) / 4 + elapsed * 0.4;
          c.moveTo(0, -6);
          c.lineTo(Math.cos(a) * 62, -6 + Math.sin(a) * 62);
        }
        c.stroke();
      }
    }

    // 8 Articulated 3-Segment Chitinous Spider Legs (Coxa/Femur -> Patella/Tibia -> Metatarsus/Tarsus)
    const legSpecs = [
      { hipY: -12, fAng: -1.12, fLen: 36, tLen: 34, cLen: 20 },
      { hipY: -4, fAng: -0.58, fLen: 43, tLen: 38, cLen: 22 },
      { hipY: 4, fAng: -0.05, fLen: 45, tLen: 41, cLen: 24 },
      { hipY: 12, fAng: 0.48, fLen: 40, tLen: 42, cLen: 23 },
    ];

    for (const side of [-1, 1]) {
      for (let li = 0; li < legSpecs.length; li++) {
        const spec = legSpecs[li];
        const phaseOffset = li * 1.45 + (side > 0 ? Math.PI : 0);
        const swing = Math.sin(gait + phaseOffset) * 0.22;
        const stepLift = Math.max(0, Math.cos(gait + phaseOffset)) * 7;

        const hipX = side * 21;
        const hipY = spec.hipY;

        const fAng = spec.fAng + swing * 0.55;
        const kneeX = hipX + side * Math.cos(fAng) * spec.fLen;
        const kneeY = hipY + Math.sin(fAng) * spec.fLen - 16;

        const tAng = fAng + 1.05 + swing * 0.3;
        const ankleX = kneeX + side * Math.cos(tAng) * spec.tLen;
        const ankleY = kneeY + Math.sin(tAng) * spec.tLen + 8 - stepLift * 0.4;

        const tipX = ankleX + side * (8 + Math.sin(swing) * 3);
        const tipY = ankleY + spec.cLen - stepLift;

        // Per-foot grounded shadow spot
        c.fillStyle = 'rgba(8, 2, 10, 0.32)';
        c.beginPath();
        c.ellipse(tipX, tipY + 6 + lift * 12, 5.5, 2.5, 0, 0, Math.PI * 2);
        c.fill();

        // Leg drop shadow
        c.strokeStyle = 'rgba(8, 2, 10, 0.34)';
        c.lineCap = 'round';
        c.lineJoin = 'round';
        c.lineWidth = 10.5;
        c.beginPath();
        c.moveTo(hipX, hipY + 6);
        c.lineTo(kneeX, kneeY + 6);
        c.lineTo(ankleX, ankleY + 5);
        c.lineTo(tipX, tipY + 3);
        c.stroke();

        // Outer dark chitin armor segments (tapered thickness)
        c.strokeStyle = chitinDark;
        c.lineWidth = 9.8;
        c.beginPath();
        c.moveTo(hipX, hipY);
        c.lineTo(kneeX, kneeY);
        c.stroke();

        c.lineWidth = 7.4;
        c.beginPath();
        c.moveTo(kneeX, kneeY);
        c.lineTo(ankleX, ankleY);
        c.stroke();

        c.lineWidth = 5.2;
        c.beginPath();
        c.moveTo(ankleX, ankleY);
        c.lineTo(tipX, tipY);
        c.stroke();

        // Metallic inner ridge highlights across all 3 leg segments
        c.strokeStyle = chitinAccent;
        c.lineWidth = 3.2;
        c.beginPath();
        c.moveTo(hipX, hipY);
        c.lineTo(kneeX, kneeY);
        c.stroke();

        c.strokeStyle = chitinMid;
        c.lineWidth = 2.6;
        c.beginPath();
        c.moveTo(kneeX, kneeY);
        c.lineTo(ankleX, ankleY);
        c.stroke();

        c.strokeStyle = chitinAccent;
        c.lineWidth = 2.1;
        c.beginPath();
        c.moveTo(ankleX, ankleY);
        c.lineTo(tipX, tipY);
        c.stroke();

        // Protruding chitin spines along femur & tibia
        const fMidX = (hipX + kneeX) * 0.5;
        const fMidY = (hipY + kneeY) * 0.5;
        const tMidX = (kneeX + ankleX) * 0.5;
        const tMidY = (kneeY + ankleY) * 0.5;
        c.strokeStyle = spineColor;
        c.lineWidth = 1.9;
        c.beginPath();
        c.moveTo(fMidX, fMidY);
        c.lineTo(fMidX + side * 4, fMidY - 8);
        c.moveTo(tMidX, tMidY);
        c.lineTo(tMidX + side * 6, tMidY - 5);
        c.stroke();

        // Ornate armored joint cuffs (patella & tarsus)
        c.fillStyle = chitinDark;
        c.strokeStyle = spineColor;
        c.lineWidth = 1.6;
        c.beginPath();
        c.arc(kneeX, kneeY, 5.2, 0, Math.PI * 2);
        c.fill();
        c.stroke();

        c.fillStyle = p2 ? '#fde047' : '#fbcfe8';
        c.beginPath();
        c.arc(ankleX, ankleY, 3.6, 0, Math.PI * 2);
        c.fill();

        // Connected sharp curved tarsal claw
        c.fillStyle = spineColor;
        c.beginPath();
        c.arc(tipX, tipY, 2.3, 0, Math.PI * 2);
        c.fill();
        c.strokeStyle = flash ? '#ffffff' : '#fde047';
        c.lineWidth = 2.4;
        c.beginPath();
        c.moveTo(tipX, tipY);
        c.quadraticCurveTo(tipX + side * 3, tipY + 5, tipX - side * 1.5, tipY + 8);
        c.stroke();
      }
    }

    // Rear Spinnerets & shimmering silk filaments
    for (const side of [-1, 1]) {
      c.fillStyle = chitinDark;
      c.strokeStyle = chitinAccent;
      c.lineWidth = 1.5;
      c.beginPath();
      c.ellipse(side * 9, -62, 4.2, 7.2, side * 0.35, 0, Math.PI * 2);
      c.fill();
      c.stroke();
      c.strokeStyle = 'rgba(253, 242, 248, 0.38)';
      c.lineWidth = 1.2;
      c.beginPath();
      c.moveTo(side * 10, -68);
      c.lineTo(side * 16 + Math.sin(elapsed * 5 + side) * 4, -84);
      c.stroke();
    }

    // Ornate Segmented Abdomen with Chitin Marginal Spikes
    const abGrad = c.createRadialGradient(-12, -40, 6, 0, -31, 46);
    abGrad.addColorStop(0, flash ? '#ffffff' : p2 ? '#fb7185' : '#f472b6');
    abGrad.addColorStop(0.45, flash ? '#fde68a' : p2 ? '#881337' : '#831843');
    abGrad.addColorStop(1, flash ? '#fbbf24' : '#1b0411');
    c.fillStyle = abGrad;
    c.strokeStyle = spineColor;
    c.lineWidth = 2.6;
    c.beginPath();
    c.ellipse(0, -32, 42, 35, 0, 0, Math.PI * 2);
    c.fill();
    c.stroke();

    // Marginal chitin spikes around abdomen flanks
    c.fillStyle = chitinDark;
    c.strokeStyle = spineColor;
    c.lineWidth = 1.4;
    for (const side of [-1, 1]) {
      for (const sy of [-46, -34, -22]) {
        const bxEdge = side * (36 - Math.abs(sy + 34) * 0.25);
        c.beginPath();
        c.moveTo(bxEdge, sy - 4);
        c.lineTo(bxEdge + side * 10, sy - 2);
        c.lineTo(bxEdge, sy + 4);
        c.closePath();
        c.fill();
        c.stroke();
      }
    }

    // Overlapping segmented carapace plates on abdomen
    c.strokeStyle = p2 ? 'rgba(254, 240, 138, 0.45)' : 'rgba(251, 207, 232, 0.42)';
    c.lineWidth = 2.2;
    for (const ry of [-49, -37, -25]) {
      c.beginPath();
      c.arc(0, ry, 30, Math.PI * 0.14, Math.PI * 0.86);
      c.stroke();
    }

    // Intricate dorsal royal hourglass & crown crest
    const pulse = 0.85 + Math.sin(elapsed * (p2 ? 12 : 6)) * 0.15;
    c.fillStyle = p2 ? '#fef08a' : '#fb7185';
    c.strokeStyle = '#fde047';
    c.lineWidth = 1.6;
    c.beginPath();
    c.moveTo(0, -52);
    c.lineTo(12 * pulse, -38);
    c.lineTo(5 * pulse, -32);
    c.lineTo(13 * pulse, -24);
    c.lineTo(0, -14);
    c.lineTo(-13 * pulse, -24);
    c.lineTo(-5 * pulse, -32);
    c.lineTo(-12 * pulse, -38);
    c.closePath();
    c.fill();
    c.stroke();

    // Phase 2 glowing venom cracks across abdomen
    if (p2) {
      c.strokeStyle = 'rgba(190, 242, 100, 0.72)';
      c.lineWidth = 1.5;
      c.beginPath();
      c.moveTo(-22, -38);
      c.lineTo(-11, -30);
      c.lineTo(-18, -20);
      c.moveTo(22, -38);
      c.lineTo(11, -30);
      c.lineTo(18, -20);
      c.stroke();
    }

    // Glossy shell specular sheen
    c.fillStyle = 'rgba(255, 255, 255, 0.24)';
    c.beginPath();
    c.ellipse(-16, -47, 12, 5.5, -0.45, 0, Math.PI * 2);
    c.fill();

    // Royal Silk Mantle Cape & Ornate Queen Collar draping over carapace
    const capeSway = Math.sin(elapsed * 4.2) * 4;
    c.fillStyle = flash ? '#ffffff' : p2 ? '#450a0a' : '#3b0724';
    c.strokeStyle = p2 ? '#fbbf24' : '#f472b6';
    c.lineWidth = 1.8;
    c.beginPath();
    c.moveTo(-24, -14);
    c.quadraticCurveTo(-40, -34, -30, -54 + capeSway);
    c.quadraticCurveTo(0, -44, 30, -54 - capeSway);
    c.quadraticCurveTo(40, -34, 24, -14);
    c.closePath();
    c.fill();
    c.stroke();

    // Armored Cephalothorax Corset Waist + Spiked Queen Pauldrons
    const cephGrad = c.createRadialGradient(-6, 2, 4, 0, 5, 34);
    cephGrad.addColorStop(0, flash ? '#ffffff' : p2 ? '#9f1239' : '#831843');
    cephGrad.addColorStop(1, flash ? '#fde68a' : '#250516');
    c.fillStyle = cephGrad;
    c.strokeStyle = chitinAccent;
    c.lineWidth = 2.4;
    c.beginPath();
    c.ellipse(0, 6, 32, 26, 0, 0, Math.PI * 2);
    c.fill();
    c.stroke();

    // Corset gold-rose lacing & royal brooch on thorax
    c.strokeStyle = '#fde047';
    c.lineWidth = 1.6;
    c.beginPath();
    c.moveTo(-11, 14);
    c.lineTo(11, 22);
    c.moveTo(11, 14);
    c.lineTo(-11, 22);
    c.stroke();

    // Spiked shoulder plates on cephalothorax
    for (const side of [-1, 1]) {
      c.fillStyle = chitinDark;
      c.strokeStyle = '#fbbf24';
      c.lineWidth = 1.6;
      c.beginPath();
      c.moveTo(side * 22, -4);
      c.lineTo(side * 39, -17);
      c.lineTo(side * 30, 10);
      c.closePath();
      c.fill();
      c.stroke();
    }

    // Articulated Pedipalps twitching near mouthparts
    for (const side of [-1, 1]) {
      const pSwing = Math.sin(elapsed * 9 + side) * 2.5;
      c.strokeStyle = chitinDark;
      c.lineWidth = 5;
      c.lineCap = 'round';
      c.beginPath();
      c.moveTo(side * 19, 18);
      c.lineTo(side * 27, 29 + pSwing);
      c.lineTo(side * 19, 38 + pSwing * 0.5);
      c.stroke();
      c.strokeStyle = chitinAccent;
      c.lineWidth = 2;
      c.stroke();
      c.fillStyle = spineColor;
      c.beginPath();
      c.arc(side * 19, 38 + pSwing * 0.5, 2.4, 0, Math.PI * 2);
      c.fill();
    }

    // Massive Jointed Chelicerae & Curved Serrated Fangs + Venom Drops
    for (const side of [-1, 1]) {
      const snap = Math.sin(elapsed * (p2 ? 12 : 6) + side * 0.4) * 1.8;
      c.fillStyle = chitinDark;
      c.strokeStyle = spineColor;
      c.lineWidth = 1.6;
      c.beginPath();
      c.ellipse(side * 11, 28, 6.2, 7.5, side * 0.25, 0, Math.PI * 2);
      c.fill();
      c.stroke();

      c.strokeStyle = '#fef3c7';
      c.lineWidth = 4.2;
      c.beginPath();
      c.moveTo(side * 11, 32);
      c.quadraticCurveTo(side * 15, 42, side * (7 - snap), 47);
      c.stroke();

      c.strokeStyle = '#1f2937';
      c.lineWidth = 1.6;
      c.beginPath();
      c.moveTo(side * 11, 33);
      c.quadraticCurveTo(side * 13.5, 41, side * (7.5 - snap), 46);
      c.stroke();

      c.fillStyle = venomColor;
      c.beginPath();
      c.arc(side * (7 - snap), 48, 2.9, 0, Math.PI * 2);
      c.fill();
    }

    // Flowing Gothic Spider Queen Hair Locks framing Polyana's Bust
    const hairWave = Math.sin(elapsed * 4.6) * 2.5;
    c.fillStyle = flash ? '#ffffff' : p2 ? '#450a0a' : '#500724';
    c.strokeStyle = p2 ? '#fb7185' : '#db2777';
    c.lineWidth = 1.6;
    for (const side of [-1, 1]) {
      c.beginPath();
      c.moveTo(side * 12, -20);
      c.quadraticCurveTo(side * 28, -8, side * 26 + hairWave * side, 16);
      c.quadraticCurveTo(side * 18, 20, side * 12, 8);
      c.closePath();
      c.fill();
      c.stroke();
    }

    // Ornate Gothic Cameo Collar & Polyana Empress Face integrated into Bust
    drawCharacterAvatarOnCanvas(c, 0, -2, 20.5, 'polyana', {
      ringColor: flash ? '#ffffff' : p2 ? '#fbbf24' : '#f472b6',
      hitFlash: flash,
      angry: p2 || windupGlow > 0.2,
      hideLabel: true,
    });

    // High Horned Obsidian-Gold Spider Queen Crown perched atop brow
    c.fillStyle = flash ? '#ffffff' : '#fbbf24';
    c.strokeStyle = '#78350f';
    c.lineWidth = 1.8;
    c.beginPath();
    c.moveTo(-19, -15);
    c.lineTo(-23, -34);
    c.lineTo(-11, -24);
    c.lineTo(-6, -38);
    c.lineTo(0, -26);
    c.lineTo(6, -38);
    c.lineTo(11, -24);
    c.lineTo(23, -34);
    c.lineTo(19, -15);
    c.quadraticCurveTo(0, -20, -19, -15);
    c.closePath();
    c.fill();
    c.stroke();

    // Central Crown Ruby Gem + 6 Crown-Mounted Arachnid Eyes
    c.fillStyle = p2 ? '#ef4444' : '#ec4899';
    c.beginPath();
    c.arc(0, -22, 3.6, 0, Math.PI * 2);
    c.fill();

    const eyeGlow = p2 ? '#fde047' : '#fb7185';
    const eyeCore = p2 ? '#ef4444' : '#be123c';
    for (const [ex, ey, er] of [
      [-15, -21, 2.3],
      [-9, -25, 2.8],
      [-4.5, -28, 2.1],
      [4.5, -28, 2.1],
      [9, -25, 2.8],
      [15, -21, 2.3],
    ]) {
      c.fillStyle = '#09020a';
      c.beginPath();
      c.arc(ex, ey, er + 0.9, 0, Math.PI * 2);
      c.fill();

      c.fillStyle = eyeCore;
      c.beginPath();
      c.arc(ex, ey, er, 0, Math.PI * 2);
      c.fill();

      c.fillStyle = eyeGlow;
      c.beginPath();
      c.arc(ex, ey, er * 0.62, 0, Math.PI * 2);
      c.fill();

      c.fillStyle = '#ffffff';
      c.beginPath();
      c.arc(ex - er * 0.25, ey - er * 0.25, Math.max(0.7, er * 0.26), 0, Math.PI * 2);
      c.fill();
    }

    c.restore();
    c.restore();
  }

  return {
    update(dt, input, g) {
      if (done) return;
      elapsed += dt;

      if (!introWarnPlayed) {
        introWarnPlayed = true;
        sfx.bossWarning();
      }

      if (introTimer > 0) {
        introTimer = Math.max(0, introTimer - dt);
        const prog = 1 - introTimer / 2.25;
        by = 55 + (176 - 55) * Math.min(1, prog * 1.15);
        legCycle += dt * 7;

        if (introTimer > 0.25 && Math.random() < 0.72) {
          g.particles.spawn(
            g.width / 2 + (Math.random() - 0.5) * 185,
            g.height * 0.45 + (Math.random() - 0.5) * 32,
            (Math.random() - 0.5) * 36,
            -55 - Math.random() * 85,
            Math.random() < 0.5 ? '#fde047' : '#fb7185',
            3.6,
            0.48,
            -40
          );
        }

        const move = getMoveAxis(input);
        playerMoving = Math.hypot(move.x, move.y) > 0.05;
        if (playerMoving) {
          px += move.x * 310 * dt;
          py += move.y * 310 * dt;
          walkPhase += dt;
        }
        px = Math.max(32, Math.min(worldW - 32, px));
        py = Math.max(280, Math.min(worldH - 40, py));
        updateCamera(cam, worldW / 2, (by + py) * 0.5, dt);

        if (introTimer <= 0) {
          by = 176;
          speakOnBoss('симон мой');
        }

        g.callbacks.onHudUpdate({
          score: 0,
          target: bossMaxHp,
          progressLabel: `Паучиха ${bossHp}/${bossMaxHp}`,
          hp: lives,
          maxHp: maxLives,
          bossHp,
          bossMaxHp,
          bossPhase: phase,
        });
        return;
      }

      invuln = Math.max(0, invuln - dt);
      hitFlash = Math.max(0, hitFlash - dt);
      fireCd = Math.max(0, fireCd - dt);
      updateBossShield(bossShield, dt);
      if (isShieldPressed(input) && triggerBossShield(bossShield)) {
        sfx.runeSuccess();
        g.particles.burst(px - cam.x, py - cam.y, '#7dd3fc', 12);
      }

      if (phaseTransitionTimer > 0) {
        phaseTransitionTimer = Math.max(0, phaseTransitionTimer - dt);
        legCycle += dt * 24;
        bx += Math.sin(elapsed * 55) * 3;
        tetherLines.length = 0;
        if (Math.random() < 0.65) {
          g.particles.spawn(
            bx - cam.x + (Math.random() - 0.5) * 60,
            by - cam.y + (Math.random() - 0.5) * 40,
            (Math.random() - 0.5) * 180,
            (Math.random() - 0.5) * 180,
            '#f472b6',
            4,
            0.4,
            0
          );
        }
        updateCamera(cam, px, py - 135, dt);
        g.callbacks.onHudUpdate({
          score: bossMaxHp - bossHp,
          target: bossMaxHp,
          progressLabel: 'ФАЗА 2 · ЯРОСТЬ ПОЛЯНЫ',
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

      if (speechTimer > 0) speechTimer -= dt;
      else {
        speechCooldown -= dt;
        if (speechCooldown <= 0) speakOnBoss();
      }

      let inWeb = false;
      for (const wp of webPuddles) {
        if (Math.hypot(px - wp.x, py - wp.y) < wp.r) {
          inWeb = true;
          break;
        }
      }
      const moveSpd = inWeb ? 215 : 345;
      const ptr = toWorldCoords(cam, input.pointerX, input.pointerY);
      const move = getMoveAxis(input);
      playerMoving = false;
      if (Math.hypot(move.x, move.y) > 0.05) {
        px += move.x * moveSpd * dt;
        py += move.y * moveSpd * dt;
        playerMoving = true;
      } else if (input.pointerDown) {
        const dx = ptr.x - px;
        const dy = ptr.y - py;
        const d = Math.hypot(dx, dy);
        if (d > 6) {
          const step = Math.min(d, moveSpd * dt);
          px += (dx / d) * step;
          py += (dy / d) * step;
          playerMoving = true;
        }
      }
      if (playerMoving) walkPhase += dt;
      px = Math.max(32, Math.min(worldW - 32, px));
      py = Math.max(245, Math.min(worldH - 40, py));
      updateCamera(cam, px, py * 0.45 + by * 0.55, dt);

      // Build unified targets list for Shop Weapons (Boss marked isBoss: true for damage resistance)
      const targets: WeaponTarget[] = [
        {
          id: 1,
          x: bx,
          y: by,
          r: 58,
          isBoss: true,
          onHit(dmg, hx, hy) {
            damageBoss(dmg * 1.9, g, hx, hy);
          },
        },
        ...spiderlings.map((sp, idx) => ({
          id: 1000 + idx,
          x: sp.x,
          y: sp.y,
          r: 15,
          onHit(dmg: number) {
            sp.hp -= dmg;
          },
        })),
        ...cocoons.map((cc, idx) => ({
          id: 2000 + idx,
          x: cc.x,
          y: cc.y,
          r: 20,
          onHit() {
            cc.hatchTimer = -999;
          },
        })),
      ];

      if ((isActionPressed(input) || isActionHeld(input)) && fireCd <= 0) {
        let tx = bx;
        let ty = by;
        if (input.pointerJustPressed || input.pointerDown) {
          if (Math.hypot(ptr.x - px, ptr.y - py) > 18) {
            tx = ptr.x;
            ty = ptr.y;
          }
        } else if (spiderlings.length > 0) {
          const nearest = spiderlings.reduce((best, s) =>
            Math.hypot(s.x - px, s.y - py) < Math.hypot(best.x - px, best.y - py) ? s : best
          );
          if (Math.hypot(nearest.x - px, nearest.y - py) < 240) {
            tx = nearest.x;
            ty = nearest.y;
          }
        }
        const used = fireEquippedWeapon(weaponCombat, g, px, py - 14, tx - px, ty - py, targets, {
          beamLength: 850,
        });
        fireCd = getWeaponFireCooldown(used);
      }

      const camParticles: MiniGameContext['particles'] = {
        ...g.particles,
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
      syncCombatAssistants(weaponCombat, { ...g, particles: camParticles }, px, py, dt, targets, () => {
        lives = Math.min(maxLives, lives + 1);
      });
      updateWeaponCombat(weaponCombat, dt, worldW, worldH, targets, camParticles, g.shake);
      if (done) return;

      for (let j = spiderlings.length - 1; j >= 0; j--) {
        if (spiderlings[j].hp <= 0) {
          sfx.splat();
          g.particles.burst(spiderlings[j].x - cam.x, spiderlings[j].y - cam.y, '#92400e', 10);
          spiderlings.splice(j, 1);
        }
      }
      for (let j = cocoons.length - 1; j >= 0; j--) {
        if (cocoons[j].hatchTimer <= -100) {
          sfx.splat();
          g.particles.burst(cocoons[j].x - cam.x, cocoons[j].y - cam.y, '#fde047', 12);
          cocoons.splice(j, 1);
        }
      }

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
          g.particles.burst(hh.x - cam.x, hh.y - cam.y, '#4ade80', 14);
          healHearts.splice(i, 1);
          continue;
        }
        if (hh.life <= 0) healHearts.splice(i, 1);
      }

      // Spider Queen Expanded Arsenal (Eased for mobile)
      stateTimer -= dt;
      if (spiderState === 'skitter') {
        const spd = phase === 1 ? 105 : 140;
        bx += bossDir * spd * dt;
        legCycle += spd * dt * 0.16;
        if (bx < 90) {
          bx = 90;
          bossDir = 1;
        } else if (bx > worldW - 90) {
          bx = worldW - 90;
          bossDir = -1;
        }
        by += (176 + Math.sin(elapsed * 2.8) * 14 - by) * Math.min(1, dt * 4.5);

        if (stateTimer <= 0) {
          const nextMove = getNextSpiderMove(cycleStep, phase);
          cycleStep++;
          if (nextMove === 'web_shot') {
            spiderState = 'web_shot';
            stateTimer = 0.48;
          } else if (nextMove === 'venom_spiral') {
            spiderState = 'venom_spiral_windup';
            stateTimer = phase === 2 ? 0.65 : 0.78;
            spiralAngle = Math.atan2(py - by, px - bx);
            sfx.bossWarning();
          } else if (nextMove === 'web_tether') {
            spiderState = 'web_tether_windup';
            stateTimer = phase === 2 ? 0.85 : 0.98;
            tetherLines.length = 0;
            const lineCount = 2;
            const aimAng = Math.atan2(py - by, px - bx);
            for (let k = 0; k < lineCount; k++) {
              const offset = (k - (lineCount - 1) / 2) * (phase === 2 ? 0.42 : 0.48);
              const ang = aimAng + offset;
              tetherLines.push({
                x1: bx,
                y1: by + 18,
                x2: bx + Math.cos(ang) * 760,
                y2: by + 18 + Math.sin(ang) * 760,
                active: false,
              });
            }
            sfx.laser();
          } else if (nextMove === 'cocoon') {
            spiderState = 'cocoon';
            stateTimer = 0.55;
          } else if (nextMove === 'silk_prison') {
            spiderState = 'silk_prison';
            stateTimer = 0.62;
          } else if (nextMove === 'leg_slam') {
            spiderState = 'leg_slam';
            stateTimer = phase === 2 ? 0.72 : 0.85;
            sfx.bossWarning();
          } else if (nextMove === 'acid_rain') {
            spiderState = 'acid_rain';
            stateTimer = 0.72;
            sfx.laser();
          } else if (nextMove === 'brood_swarm') {
            spiderState = 'brood_swarm';
            stateTimer = 0.62;
            sfx.cageShatter();
          } else if (nextMove === 'pounce') {
            spiderState = 'pounce_windup';
            stateTimer = phase === 2 ? 0.85 : 0.95;
            pounceChainLeft = 0;
            pounceStartX = bx;
            pounceStartY = by;
            pounceTargetX = Math.max(92, Math.min(worldW - 92, px));
            pounceTargetY = Math.max(255, Math.min(worldH - 115, py));
          } else {
            spiderState = 'flank_rush';
            stateTimer = phase === 2 ? 1.25 : 1.45;
            rushTargetX = bx < worldW * 0.5 ? worldW - 110 : 110;
            rushShotTimer = 0.25;
            rushPuddleTimer = 0.48;
            sfx.jump();
          }
        }
      } else if (spiderState === 'web_shot') {
        if (stateTimer <= 0) {
          const count = phase === 2 ? 3 : 2;
          for (let k = 0; k < count; k++) {
            const tx = Math.max(55, Math.min(worldW - 55, px + (k - (count - 1) / 2) * 96));
            const ty = Math.max(260, Math.min(worldH - 60, py));
            const ang = Math.atan2(ty - by, tx - bx);
            webOrbs.push({
              x: bx,
              y: by + 16,
              vx: Math.cos(ang) * 245,
              vy: Math.sin(ang) * 245,
              targetY: ty,
            });
          }
          sfx.throwKnife();
          spiderState = 'skitter';
          stateTimer = phase === 2 ? 1.15 : 1.35;
        }
      } else if (spiderState === 'venom_spiral_windup') {
        legCycle += dt * 16;
        if (stateTimer <= 0) {
          spiderState = 'venom_spiral';
          stateTimer = phase === 2 ? 0.92 : 0.78;
          spiralEmitTimer = 0;
        }
      } else if (spiderState === 'venom_spiral') {
        legCycle += dt * 20;
        spiralEmitTimer -= dt;
        spiralAngle += dt * (phase === 2 ? 3.2 : 2.5);
        if (spiralEmitTimer <= 0) {
          spiralEmitTimer = phase === 2 ? 0.22 : 0.26;
          const arms = 2;
          const nSpd = phase === 2 ? 175 : 155;
          for (let a = 0; a < arms; a++) {
            const ang = spiralAngle + (a * Math.PI * 2) / arms;
            needles.push({
              x: bx + Math.cos(ang) * 24,
              y: by + 12 + Math.sin(ang) * 18,
              vx: Math.cos(ang) * nSpd,
              vy: Math.sin(ang) * nSpd,
              venom: true,
            });
          }
          sfx.laser();
        }
        if (stateTimer <= 0) {
          spiderState = 'skitter';
          stateTimer = phase === 2 ? 1.1 : 1.3;
        }
      } else if (spiderState === 'web_tether_windup') {
        legCycle += dt * 10;
        if (stateTimer <= 0) {
          for (const tl of tetherLines) {
            tl.active = true;
            const midX = (tl.x1 + tl.x2) * 0.48;
            const midY = (tl.y1 + tl.y2) * 0.48;
            if (midY > 230 && midY < worldH - 40) {
              webPuddles.push({ x: Math.max(40, Math.min(worldW - 40, midX)), y: midY, r: 30, life: 3.2 });
            }
          }
          sfx.cageShatter();
          g.shake.add(0.28);
          spiderState = 'web_tether_snap';
          stateTimer = 0.22;
        }
      } else if (spiderState === 'web_tether_snap') {
        for (const tl of tetherLines) {
          if (tl.active && invuln <= 0 && distToSegment(px, py, tl.x1, tl.y1, tl.x2, tl.y2) < 13) {
            if (!g.tryAbsorbArmorHit?.()) {
              lives--;
              sfx.hit();
            }
            invuln = 1.65;
            g.shake.add(0.45);
            g.particles.burst(px - cam.x, py - cam.y, '#fb7185', 14);
          }
        }
        if (stateTimer <= 0) {
          tetherLines.length = 0;
          spiderState = 'skitter';
          stateTimer = phase === 2 ? 1.15 : 1.35;
        }
      } else if (spiderState === 'cocoon') {
        if (stateTimer <= 0) {
          const count = 1;
          for (let k = 0; k < count; k++) {
            const tx = 84 + Math.random() * (worldW - 168);
            const ty = 260 + Math.random() * (worldH - 360);
            const ang = Math.atan2(ty - by, tx - bx);
            cocoons.push({
              x: bx,
              y: by + 16,
              vx: Math.cos(ang) * 230,
              vy: Math.sin(ang) * 230,
              targetX: tx,
              targetY: ty,
              landed: false,
              hatchTimer: 1.85,
            });
          }
          sfx.knock();
          spiderState = 'skitter';
          stateTimer = phase === 2 ? 1.15 : 1.35;
        }
      } else if (spiderState === 'silk_prison') {
        if (stateTimer <= 0) {
          // Ring of sticky web orbs closing around player's quadrant
          const cnt = phase === 2 ? 4 : 3;
          for (let k = 0; k < cnt; k++) {
            const ang = (k * Math.PI * 2) / cnt;
            const tx = Math.max(55, Math.min(worldW - 55, px + Math.cos(ang) * 95));
            const ty = Math.max(255, Math.min(worldH - 55, py + Math.sin(ang) * 95));
            const fireAng = Math.atan2(ty - by, tx - bx);
            webOrbs.push({
              x: bx,
              y: by + 16,
              vx: Math.cos(fireAng) * 255,
              vy: Math.sin(fireAng) * 255,
              targetY: ty,
            });
          }
          sfx.throwKnife();
          spiderState = 'skitter';
          stateTimer = phase === 2 ? 1.15 : 1.35;
        }
      } else if (spiderState === 'leg_slam') {
        legCycle += dt * 18;
        if (stateTimer <= 0) {
          sfx.hit();
          g.shake.add(0.5);
          shockRings.push({ x: bx, y: by, r: 24, maxR: 200, life: 0.46, maxLife: 0.46 });
          const bolts = phase === 2 ? 10 : 7;
          for (let k = 0; k < bolts; k++) {
            const a = (k * Math.PI * 2) / bolts;
            needles.push({
              x: bx,
              y: by + 10,
              vx: Math.cos(a) * 170,
              vy: Math.sin(a) * 170,
              venom: k % 2 === 0,
            });
          }
          spiderState = 'skitter';
          stateTimer = phase === 2 ? 1.15 : 1.35;
        }
      } else if (spiderState === 'acid_rain') {
        if (stateTimer <= 0) {
          const drops = phase === 2 ? 5 : 4;
          for (let k = 0; k < drops; k++) {
            const rx = 80 + ((k + 0.5) / drops) * (worldW - 160);
            needles.push({
              x: rx,
              y: 120,
              vx: (Math.random() - 0.5) * 30,
              vy: 190 + (k % 2) * 25,
              venom: true,
            });
          }
          sfx.throwKnife();
          spiderState = 'skitter';
          stateTimer = phase === 2 ? 1.1 : 1.3;
        }
      } else if (spiderState === 'brood_swarm') {
        if (stateTimer <= 0) {
          const count = phase === 2 ? 3 : 2;
          for (let s = 0; s < count; s++) {
            spiderlings.push({
              x: bx + (s - (count - 1) / 2) * 36,
              y: by + 28,
              hp: 1,
              phase: s * 1.1,
            });
          }
          sfx.cageShatter();
          spiderState = 'skitter';
          stateTimer = phase === 2 ? 1.2 : 1.4;
        }
      } else if (spiderState === 'flank_rush') {
        const dx = rushTargetX - bx;
        const step = Math.sign(dx) * Math.min(Math.abs(dx), (phase === 2 ? 340 : 280) * dt);
        bx += step;
        legCycle += Math.abs(step) * 0.22;
        rushShotTimer -= dt;
        rushPuddleTimer -= dt;
        if (rushShotTimer <= 0) {
          rushShotTimer = phase === 2 ? 0.42 : 0.48;
          const aim = Math.atan2(py - by, px - bx);
          needles.push({
            x: bx,
            y: by + 18,
            vx: Math.cos(aim) * (phase === 2 ? 195 : 170),
            vy: Math.sin(aim) * (phase === 2 ? 195 : 170),
          });
          sfx.throwKnife();
        }
        if (rushPuddleTimer <= 0) {
          rushPuddleTimer = 0.52;
          webPuddles.push({ x: bx, y: Math.min(worldH - 70, by + 110), r: 30, life: 3.2 });
        }
        if (Math.abs(dx) < 8 || stateTimer <= 0) {
          spiderState = 'skitter';
          stateTimer = phase === 2 ? 1.15 : 1.35;
        }
      } else if (spiderState === 'pounce_windup') {
        legCycle += dt * 14;
        if (stateTimer <= 0) {
          spiderState = 'pounce_slam';
          stateTimer = 0.52;
          sfx.jump();
        }
      } else if (spiderState === 'pounce_slam') {
        const t = 1 - Math.max(0, stateTimer) / 0.52;
        bx = pounceStartX + (pounceTargetX - pounceStartX) * t;
        by = pounceStartY + (pounceTargetY - pounceStartY) * t;
        if (stateTimer <= 0) {
          sfx.hit();
          g.shake.add(0.45);
          g.particles.burst(bx - cam.x, by - cam.y, '#f472b6', 20);
          shockRings.push({ x: bx, y: by, r: 22, maxR: 135, life: 0.38, maxLife: 0.38 });
          const ringCount = phase === 2 ? 8 : 6;
          for (let k = 0; k < ringCount; k++) {
            const ang = (k * Math.PI * 2) / ringCount;
            needles.push({
              x: bx,
              y: by,
              vx: Math.cos(ang) * (phase === 2 ? 165 : 145),
              vy: Math.sin(ang) * (phase === 2 ? 165 : 145),
            });
          }
          if (invuln <= 0 && Math.hypot(px - bx, py - by) < 52) {
            if (!g.tryAbsorbArmorHit?.()) {
              lives--;
              sfx.hit();
            }
            invuln = 1.75;
            g.particles.burst(px - cam.x, py - cam.y, '#fb7185', 14);
          }
          if (pounceChainLeft > 0) {
            pounceChainLeft--;
            pounceStartX = bx;
            pounceStartY = by;
            pounceTargetX = Math.max(92, Math.min(worldW - 92, px));
            pounceTargetY = Math.max(255, Math.min(worldH - 115, py));
            spiderState = 'pounce_windup';
            stateTimer = 0.72;
          } else {
            spiderState = 'skitter';
            stateTimer = phase === 2 ? 1.2 : 1.45;
          }
        }
      }

      for (let i = shockRings.length - 1; i >= 0; i--) {
        const sr = shockRings[i];
        sr.life -= dt;
        const p = 1 - Math.max(0, sr.life) / sr.maxLife;
        sr.r = 22 + (sr.maxR - 22) * p;
        if (sr.life <= 0) shockRings.splice(i, 1);
      }

      for (let i = webOrbs.length - 1; i >= 0; i--) {
        const w = webOrbs[i];
        w.x += w.vx * dt;
        w.y += w.vy * dt;
        if (Math.hypot(w.x - px, w.y - py) < 30 && canBossShieldBlock(bossShield, 'web_orb')) {
          bossShield.blockedCount++;
          sfx.armorBlock();
          g.particles.burst(w.x - cam.x, w.y - cam.y, '#7dd3fc', 10);
          webOrbs.splice(i, 1);
          continue;
        }
        if (invuln <= 0 && Math.hypot(w.x - px, w.y - py) < 17) {
          if (!g.tryAbsorbArmorHit?.()) {
            lives--;
            sfx.hit();
          }
          invuln = 1.65;
          g.shake.add(0.4);
          webOrbs.splice(i, 1);
          continue;
        }
        if (w.y >= w.targetY || w.y > worldH - 30) {
          webPuddles.push({ x: w.x, y: w.y, r: 34, life: 3.6 });
          g.particles.burst(w.x - cam.x, w.y - cam.y, '#fdf2f8', 8);
          webOrbs.splice(i, 1);
        }
      }

      for (let i = webPuddles.length - 1; i >= 0; i--) {
        webPuddles[i].life -= dt;
        if (webPuddles[i].life <= 0) webPuddles.splice(i, 1);
      }

      for (let i = cocoons.length - 1; i >= 0; i--) {
        const cc = cocoons[i];
        if (!cc.landed) {
          cc.x += cc.vx * dt;
          cc.y += cc.vy * dt;
          if (Math.hypot(cc.x - cc.targetX, cc.y - cc.targetY) < 16) {
            cc.landed = true;
          }
        } else {
          cc.hatchTimer -= dt;
          if (cc.hatchTimer <= 0) {
            const count = phase === 2 ? 2 : 1;
            for (let s = 0; s < count; s++) {
              spiderlings.push({
                x: cc.x + (s - 0.5) * 20,
                y: cc.y + (Math.random() - 0.5) * 14,
                hp: 1,
                phase: Math.random() * Math.PI * 2,
              });
            }
            sfx.cageShatter();
            g.particles.burst(cc.x - cam.x, cc.y - cam.y, '#fbcfe8', 14);
            cocoons.splice(i, 1);
          }
        }
      }

      for (let i = spiderlings.length - 1; i >= 0; i--) {
        const sp = spiderlings[i];
        const ang = Math.atan2(py - sp.y, px - sp.x);
        sp.x += Math.cos(ang) * (phase === 2 ? 92 : 76) * dt;
        sp.y += Math.sin(ang) * (phase === 2 ? 92 : 76) * dt;
        if (invuln <= 0 && Math.hypot(sp.x - px, sp.y - py) < 20) {
          if (!g.tryAbsorbArmorHit?.()) {
            lives--;
            sfx.hit();
          }
          invuln = 1.65;
          g.shake.add(0.4);
          spiderlings.splice(i, 1);
        }
      }

      for (let i = needles.length - 1; i >= 0; i--) {
        const n = needles[i];
        n.x += n.vx * dt;
        n.y += n.vy * dt;
        if (Math.hypot(n.x - px, n.y - py) < 30 && canBossShieldBlock(bossShield, 'needle')) {
          bossShield.blockedCount++;
          sfx.armorBlock();
          g.particles.burst(n.x - cam.x, n.y - cam.y, '#7dd3fc', 8);
          needles.splice(i, 1);
          continue;
        }
        if (invuln <= 0 && Math.hypot(n.x - px, n.y - py) < 16) {
          if (!g.tryAbsorbArmorHit?.()) {
            lives--;
            sfx.hit();
          }
          invuln = 1.65;
          g.shake.add(0.4);
          needles.splice(i, 1);
          continue;
        }
        if (n.x < -30 || n.x > worldW + 30 || n.y < -30 || n.y > worldH + 30) {
          needles.splice(i, 1);
        }
      }

      if (lives <= 0) {
        done = true;
        g.callbacks.onLose((bossMaxHp - bossHp) * 25, 'Паучиха Поляна опутала паутиной');
        return;
      }

      g.callbacks.onHudUpdate({
        score: bossMaxHp - bossHp,
        target: bossMaxHp,
        progressLabel: `Паучиха ${Math.round((bossHp / bossMaxHp) * 100)}%`,
        hp: lives,
        maxHp: maxLives,
        bossHp,
        bossMaxHp,
        bossPhase: phase,
        shieldActive: bossShield.activeTimer > 0,
        shieldCooldownRatio: getBossShieldCooldownRatio(bossShield),
      });
    },
    render(c, g) {
      c.save();
      c.translate(-cam.x, -cam.y);

      // Mossy Dark Spider Cavern Flagstone Floor & Radial Web Mandala
      drawCobblestoneFloor(c, worldW, worldH, 0, {
        base: '#190d14',
        tileA: 'rgba(134, 239, 172, 0.045)',
        tileB: 'rgba(6, 3, 9, 0.28)',
        seam: 'rgba(244, 114, 182, 0.08)',
        seedOffset: 23,
      });

      // Center spiderweb floor motif + corner cobwebs
      c.strokeStyle = 'rgba(249, 168, 212, 0.15)';
      c.lineWidth = 1.5;
      for (let rad = 52; rad <= 200; rad += 48) {
        c.beginPath();
        c.arc(worldW * 0.5, worldH * 0.52, rad, 0, Math.PI * 2);
        c.stroke();
      }
      for (let sp = 0; sp < 8; sp++) {
        const ang = (sp * Math.PI) / 4;
        c.beginPath();
        c.moveTo(worldW * 0.5, worldH * 0.52);
        c.lineTo(worldW * 0.5 + Math.cos(ang) * 210, worldH * 0.52 + Math.sin(ang) * 210);
        c.stroke();
      }
      for (const corner of [
        { cx: 0, cy: 0 },
        { cx: worldW, cy: 0 },
        { cx: 0, cy: worldH },
        { cx: worldW, cy: worldH },
      ]) {
        for (let r = 42; r <= 148; r += 35) {
          c.beginPath();
          c.arc(corner.cx, corner.cy, r, 0, Math.PI * 2);
          c.stroke();
        }
      }

      // Mossy glade stone frame & glowing forest spore lanterns
      c.strokeStyle = '#33202a';
      c.lineWidth = 14;
      c.strokeRect(7, 7, worldW - 14, worldH - 14);
      for (const [lx, ly] of [
        [46, 56],
        [worldW - 46, 56],
        [46, worldH - 46],
        [worldW - 46, worldH - 46],
      ]) {
        drawBrazier(c, lx, ly, elapsed, '#f472b6', 'rgba(244, 114, 182, 0.34)');
      }

      for (const wp of webPuddles) {
        c.save();
        c.globalAlpha = Math.min(0.85, wp.life * 0.4);
        c.strokeStyle = '#fdf2f8';
        c.fillStyle = 'rgba(253, 242, 248, 0.16)';
        c.lineWidth = 2;
        c.beginPath();
        c.arc(wp.x, wp.y, wp.r, 0, Math.PI * 2);
        c.fill();
        c.stroke();
        for (let k = 0; k < 4; k++) {
          const a = (k * Math.PI) / 4;
          c.beginPath();
          c.moveTo(wp.x - Math.cos(a) * wp.r, wp.y - Math.sin(a) * wp.r);
          c.lineTo(wp.x + Math.cos(a) * wp.r, wp.y + Math.sin(a) * wp.r);
          c.stroke();
        }
        c.restore();
      }

      // Razor-silk tether telegraph & snap beams
      for (const tl of tetherLines) {
        c.save();
        if (tl.active) {
          c.strokeStyle = '#fb7185';
          c.lineWidth = 12;
          c.globalAlpha = 0.45;
          c.beginPath();
          c.moveTo(tl.x1, tl.y1);
          c.lineTo(tl.x2, tl.y2);
          c.stroke();
          c.strokeStyle = '#fff1f2';
          c.lineWidth = 4;
          c.globalAlpha = 1;
          c.stroke();
        } else {
          c.strokeStyle = 'rgba(251, 113, 133, 0.72)';
          c.lineWidth = 2.5;
          c.setLineDash([9, 7]);
          c.beginPath();
          c.moveTo(tl.x1, tl.y1);
          c.lineTo(tl.x2, tl.y2);
          c.stroke();
          c.setLineDash([]);
        }
        c.restore();
      }

      for (const sr of shockRings) {
        c.save();
        c.strokeStyle = `rgba(244, 114, 182, ${(sr.life / sr.maxLife).toFixed(2)})`;
        c.lineWidth = 5;
        c.beginPath();
        c.arc(sr.x, sr.y, sr.r, 0, Math.PI * 2);
        c.stroke();
        c.restore();
      }

      if (spiderState === 'pounce_windup') {
        c.strokeStyle = 'rgba(251, 113, 133, 0.85)';
        c.lineWidth = 3;
        c.setLineDash([7, 6]);
        c.beginPath();
        c.arc(pounceTargetX, pounceTargetY, 62, 0, Math.PI * 2);
        c.stroke();
        c.setLineDash([]);
      }

      for (const cc of cocoons) {
        if (cc.landed) {
          const pulse = 1 + Math.sin(elapsed * 22) * 0.12;
          c.strokeStyle = 'rgba(251, 113, 133, 0.7)';
          c.lineWidth = 2;
          c.beginPath();
          c.arc(cc.x, cc.y, 24 * pulse, 0, Math.PI * 2);
          c.stroke();
        }
        c.fillStyle = '#fdf2f8';
        c.strokeStyle = '#f472b6';
        c.lineWidth = 2.5;
        c.beginPath();
        c.ellipse(cc.x, cc.y, 13, 17, 0, 0, Math.PI * 2);
        c.fill();
        c.stroke();
      }

      for (const hh of healHearts) {
        drawHeartShape(c, hh.x, hh.y + Math.sin(elapsed * 5) * 3, 13, '#4ade80');
      }

      for (const sp of spiderlings) {
        drawDetailedSpiderEnemy(c, sp.x, sp.y, elapsed + sp.phase, 0.78);
      }

      for (const w of webOrbs) {
        c.fillStyle = '#fdf2f8';
        c.beginPath();
        c.arc(w.x, w.y, 10, 0, Math.PI * 2);
        c.fill();
      }
      for (const n of needles) {
        if (n.venom) {
          c.fillStyle = '#84cc16';
          c.strokeStyle = '#fef08a';
          c.lineWidth = 1.5;
          c.beginPath();
          c.arc(n.x, n.y, 6.5, 0, Math.PI * 2);
          c.fill();
          c.stroke();
        } else {
          c.fillStyle = '#f472b6';
          c.beginPath();
          c.arc(n.x, n.y, 5.5, 0, Math.PI * 2);
          c.fill();
        }
      }

      renderWeaponCombat(c, weaponCombat, elapsed);

      if (introTimer > 0) {
        c.strokeStyle = 'rgba(253, 242, 248, 0.55)';
        c.lineWidth = 2.5;
        c.beginPath();
        c.moveTo(bx, 0);
        c.lineTo(bx, by);
        c.stroke();
      }

      const slamLift =
        spiderState === 'pounce_slam'
          ? Math.sin((1 - Math.max(0, stateTimer) / 0.52) * Math.PI)
          : spiderState === 'pounce_windup'
          ? 0.25
          : 0;
      const windupGlow =
        spiderState === 'venom_spiral_windup' || spiderState === 'web_tether_windup' ? 1 : 0;

      drawEightLeggedSpiderPolyana(
        c,
        bx,
        by,
        legCycle,
        hitFlash > 0,
        spiderState === 'pounce_slam' ? 1.12 : 1,
        slamLift,
        windupGlow
      );

      if (phaseTransitionTimer > 0) {
        const pProg = 1 - phaseTransitionTimer / 1.15;
        c.save();
        c.strokeStyle = `rgba(244, 114, 182, ${(1 - pProg).toFixed(2)})`;
        c.lineWidth = 6;
        c.beginPath();
        c.arc(bx, by, 40 + pProg * 210, 0, Math.PI * 2);
        c.stroke();
        c.restore();
      }

      if (speechTimer > 0 && introTimer <= 0) {
        drawBossSpeechBubble(c, bx, by - 66, activeSpeech, worldW, {
          speakerName: 'Поляна',
          accentColor: '#f472b6',
          alpha: Math.min(1, speechTimer * 2),
        });
      }

      drawHumanoidAvatar(c, px, py, 0.96, g.profile, {
        walkPhase,
        moving: playerMoving,
        hitFlash: invuln > 0 && Math.floor(invuln * 14) % 2 === 0,
      });

      drawDetailedBossShield(c, px, py, elapsed, bossShield);

      c.restore();

      drawBossIntroBanner(
        c,
        g.width,
        g.height,
        introTimer,
        2.25,
        'БОСС',
        'ПОЛЯНА · КОРОЛЕВА ПАУТИНЫ',
        '#f472b6'
      );
    },
  };
}

