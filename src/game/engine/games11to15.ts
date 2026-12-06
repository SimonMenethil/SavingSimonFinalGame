import { CHARACTERS } from '../../data/characters';
import { sfx } from '../../utils/audio';
import {
  drawCharacterAvatarOnCanvas,
  drawPlayerAvatarOnCanvas,
} from '../../utils/avatarRenderer';
import {
  drawBossIntroBanner,
  drawBossSpeechBubble,
  drawBrazier,
  drawCarrotItem,
  drawCobblestoneFloor,
  drawDetailedBossShield,
  drawDetailedCrocodile,
  drawDetailedTrainCar,
  drawGermanFlag,
  drawGermanSoldier,
  drawHaremBedroomBackground,
  drawHeartShape,
  drawHumanoidAvatar,
  drawRabbitPlayer,
  drawStarShape,
  drawTopDownMiamiBody,
} from './art';
import {
  buildNonOverlappingRoadLane,
  canBossShieldBlock,
  circleRectIntersect,
  createBossShieldState,
  createCamera,
  getBossShieldCooldownRatio,
  getMoveAxis,
  getNextMuzhlanMove,
  isActionHeld,
  isActionPressed,
  isBossShieldParryWindow,
  isShieldPressed,
  LEVEL_TARGETS,
  pointToSegmentDist,
  resolveCircleRect,
  stepRoadVehicles,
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

// 11. GOLDEN GLAIVE BOOMERANG (960x920 Hotline Miami Club & Bunker Map + German Rifle Soldiers + Ricochet Boomerang, 3 hearts)
export function createGlaiveBoomerangGame(ctx: MiniGameContext): MiniGameInstance {
  const worldW = 960;
  const worldH = 920;
  const targetDefeated = 20;
  let defeated = 0;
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
  let playerAngle = -Math.PI / 2;
  let walkPhase = 0;
  let throwSwing = 0;
  let lives = 3;
  let invuln = 0;
  let elapsed = 0;
  let spawnTimer = 0.45;
  let glaiveCd = 0;
  let done = false;

  const walls: { x: number; y: number; w: number; h: number }[] = [
    { x: 130, y: 205, w: 210, h: 24 },
    { x: 620, y: 205, w: 210, h: 24 },
    { x: 375, y: 395, w: 210, h: 26 },
    { x: 145, y: 585, w: 200, h: 24 },
    { x: 615, y: 585, w: 200, h: 24 },
    { x: 255, y: 315, w: 24, h: 170 },
    { x: 680, y: 315, w: 24, h: 170 },
  ];

  interface Glaive {
    x: number;
    y: number;
    vx: number;
    vy: number;
    curveX: number;
    curveY: number;
    age: number;
    bounces: number;
    combo: number;
    returning: boolean;
    rot: number;
    hitIds: Set<number>;
  }
  interface GangEnemy {
    id: number;
    x: number;
    y: number;
    angle: number;
    walkPhase: number;
    swingAnim: number;
    hp: number;
    maxHp: number;
    kind: 'brawler' | 'heavy' | 'gunner' | 'german';
    shootTimer: number;
    hitFlash: number;
  }
  interface EnemyBullet {
    x: number;
    y: number;
    vx: number;
    vy: number;
    fast?: boolean;
  }
  interface KoBody {
    x: number;
    y: number;
    angle: number;
    jacketColor: string;
    life: number;
    maxLife: number;
  }
  interface ComboPopup {
    x: number;
    y: number;
    text: string;
    life: number;
  }

  let nextEnemyId = 1;
  let glaive: Glaive | null = null;
  const weaponCombat = createWeaponCombat();
  const enemies: GangEnemy[] = [];
  const bullets: EnemyBullet[] = [];
  const koBodies: KoBody[] = [];
  const popups: ComboPopup[] = [];

  function spawnEnemy() {
    const roll = Math.random();
    const kind: GangEnemy['kind'] =
      defeated >= 3 && roll < 0.28
        ? 'german'
        : defeated >= 5 && roll < 0.52
        ? 'heavy'
        : roll < 0.78
        ? 'gunner'
        : 'brawler';
    const edge = Math.floor(Math.random() * 4);
    let x = worldW / 2;
    let y = 70;
    if (edge === 0) {
      x = 64 + Math.random() * (worldW - 128);
      y = 68;
    } else if (edge === 1) {
      x = worldW - 42;
      y = 90 + Math.random() * (worldH - 180);
    } else if (edge === 2) {
      x = 42;
      y = 90 + Math.random() * (worldH - 180);
    } else {
      x = 64 + Math.random() * (worldW - 128);
      y = worldH - 42;
    }
    enemies.push({
      id: nextEnemyId++,
      x,
      y,
      angle: Math.atan2(py - y, px - x),
      walkPhase: Math.random() * 4,
      swingAnim: 0,
      hp: kind === 'heavy' || kind === 'german' ? 2 : 1,
      maxHp: kind === 'heavy' || kind === 'german' ? 2 : 1,
      kind,
      shootTimer: 1.45 + Math.random() * 1.1,
      hitFlash: 0,
    });
  }
  spawnEnemy();
  spawnEnemy();
  spawnEnemy();

  return {
    update(dt, input, g) {
      if (done) return;
      elapsed += dt;
      invuln = Math.max(0, invuln - dt);
      glaiveCd = Math.max(0, glaiveCd - dt);
      throwSwing = Math.max(0, throwSwing - dt * 5.2);

      const ptr = toWorldCoords(cam, input.pointerX, input.pointerY);
      let isMoving = false;
      const move = getMoveAxis(input);
      if (Math.hypot(move.x, move.y) > 0.08) {
        const len = Math.hypot(move.x, move.y);
        const dirX = move.x / len;
        const dirY = move.y / len;
        playerAngle = Math.atan2(dirY, dirX);
        px += move.x * 305 * dt;
        py += move.y * 305 * dt;
        walkPhase += dt * 1.1;
        isMoving = true;
      } else if (input.pointerDown) {
        const dx = ptr.x - px;
        const dy = ptr.y - py;
        const d = Math.hypot(dx, dy);
        if (d > 8) {
          const step = Math.min(d, 310 * dt);
          px += (dx / d) * step;
          py += (dy / d) * step;
          playerAngle = Math.atan2(dy, dx);
          walkPhase += dt * 1.1;
          isMoving = true;
        }
      }
      if (!isMoving) {
        walkPhase *= 0.85;
      }

      px = Math.max(30, Math.min(worldW - 30, px));
      py = Math.max(58, Math.min(worldH - 30, py));
      for (const w of walls) {
        const res = resolveCircleRect(px, py, 16, w.x, w.y, w.w, w.h);
        px = res.x;
        py = res.y;
      }
      updateCamera(cam, px, py, dt);

      if (isActionPressed(input) && !glaive && glaiveCd <= 0) {
        let dirX = Math.cos(playerAngle);
        let dirY = Math.sin(playerAngle);
        if (input.pointerJustPressed) {
          const dx = ptr.x - px;
          const dy = ptr.y - py;
          const d = Math.hypot(dx, dy);
          if (d > 10) {
            dirX = dx / d;
            dirY = dy / d;
            playerAngle = Math.atan2(dirY, dirX);
          }
        } else if (enemies.length > 0) {
          const nearest = enemies.reduce((best, e) =>
            Math.hypot(e.x - px, e.y - py) < Math.hypot(best.x - px, best.y - py)
              ? e
              : best
          );
          const dx = nearest.x - px;
          const dy = nearest.y - py;
          const d = Math.hypot(dx, dy);
          if (d > 10) {
            dirX = dx / d;
            dirY = dy / d;
            playerAngle = Math.atan2(dirY, dirX);
          }
        }
        glaive = {
          x: px + dirX * 18,
          y: py + dirY * 18,
          vx: dirX * 560,
          vy: dirY * 560,
          curveX: -dirY * 120,
          curveY: dirX * 120,
          age: 0,
          bounces: 0,
          combo: 0,
          returning: false,
          rot: 0,
          hitIds: new Set(),
        };
        throwSwing = 1.0;
        sfx.boomerangThrow();
      }

      if (glaive) {
        glaive.age += dt;
        glaive.rot += dt * 20;
        if (!glaive.returning) {
          glaive.vx += glaive.curveX * dt * 1.05;
          glaive.vy += glaive.curveY * dt * 1.05;
          const prevX = glaive.x;
          const prevY = glaive.y;
          glaive.x += glaive.vx * dt;
          glaive.y += glaive.vy * dt;

          let bounced = false;
          if (glaive.x < 22 || glaive.x > worldW - 22) {
            glaive.vx = -glaive.vx;
            glaive.x = Math.max(22, Math.min(worldW - 22, glaive.x));
            bounced = true;
          }
          if (glaive.y < 46 || glaive.y > worldH - 22) {
            glaive.vy = -glaive.vy;
            glaive.y = Math.max(46, Math.min(worldH - 22, glaive.y));
            bounced = true;
          }
          for (const w of walls) {
            if (circleRectIntersect(glaive.x, glaive.y, 14, w.x, w.y, w.w, w.h)) {
              const wasOutX = prevX < w.x - 10 || prevX > w.x + w.w + 10;
              if (wasOutX) {
                glaive.vx = -glaive.vx;
              } else {
                glaive.vy = -glaive.vy;
              }
              const res = resolveCircleRect(glaive.x, glaive.y, 15, w.x, w.y, w.w, w.h);
              glaive.x = res.x;
              glaive.y = res.y;
              bounced = true;
              break;
            }
          }

          if (bounced) {
            glaive.bounces++;
            sfx.wallBounce();
            g.particles.burst(glaive.x - cam.x, glaive.y - cam.y, '#fde047', 6);
            if (glaive.bounces >= 2) {
              glaive.returning = true;
              glaive.hitIds.clear();
            }
          } else if (glaive.age >= 0.62) {
            glaive.returning = true;
            glaive.hitIds.clear();
            sfx.knock();
          }
        } else {
          const dx = px - glaive.x;
          const dy = py - glaive.y;
          const d = Math.max(1, Math.hypot(dx, dy));
          const retSpd = 640;
          glaive.vx = (dx / d) * retSpd;
          glaive.vy = (dy / d) * retSpd;
          glaive.x += glaive.vx * dt;
          glaive.y += glaive.vy * dt;
          if (d < 30) {
            sfx.boomerangCatch();
            g.particles.burst(px - cam.x, py - cam.y, '#fde047', 7);
            glaive = null;
            glaiveCd = 0.07;
          }
        }
      }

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

      const assistTargets: WeaponTarget[] = enemies.map((e) => ({
        id: e.id,
        x: e.x,
        y: e.y,
        r: e.kind === 'heavy' ? 24 : 20,
        onHit(dmg, hx, hy) {
          e.hp -= dmg;
          e.hitFlash = 0.14;
          camParticles.burst(hx, hy, '#fde047', 6);
        },
      }));

      syncCombatAssistants(weaponCombat, g, px, py, dt, assistTargets, () => {
        lives = Math.min(3, lives + 1);
      });
      updateWeaponCombat(weaponCombat, dt, worldW, worldH, assistTargets, camParticles, g.shake);

      if (glaive) {
        for (let i = enemies.length - 1; i >= 0; i--) {
          const e = enemies[i];
          if (glaive.hitIds.has(e.id)) continue;
          const hitRadius = e.kind === 'heavy' ? 38 : 34;
          if (Math.hypot(glaive.x - e.x, glaive.y - e.y) < hitRadius) {
            glaive.hitIds.add(e.id);
            e.hp--;
            e.hitFlash = 0.14;
            if (e.hp > 0) {
              sfx.knock();
              camParticles.burst(e.x, e.y, '#fde047', 9);
            }
          }
        }
      }

      for (let i = enemies.length - 1; i >= 0; i--) {
        const e = enemies[i];
        if (e.hp <= 0) {
          defeated++;
          const combo = glaive ? ++glaive.combo : 1;
          sfx.miamiKill(combo);
          g.shake.add(combo >= 2 ? 0.34 : 0.22);
          camParticles.burst(e.x, e.y, '#fb7185', 14);
          camParticles.burst(e.x, e.y, '#fde047', 8);
          koBodies.push({
            x: e.x,
            y: e.y,
            angle: e.angle + Math.PI,
            jacketColor:
              e.kind === 'german'
                ? '#576054'
                : e.kind === 'heavy'
                ? '#ea580c'
                : e.kind === 'gunner'
                ? '#7c3aed'
                : '#e11d48',
            life: 5.0,
            maxLife: 5.0,
          });
          if (combo >= 2) {
            popups.push({
              x: e.x,
              y: e.y - 18,
              text: `КОМБО x${combo}`,
              life: 0.9,
            });
          }
          enemies.splice(i, 1);
        }
      }

      spawnTimer -= dt;
      if (
        spawnTimer <= 0 &&
        enemies.length < 6 &&
        defeated + enemies.length < targetDefeated + 2
      ) {
        spawnTimer = 0.96;
        spawnEnemy();
      }

      for (let i = enemies.length - 1; i >= 0; i--) {
        const e = enemies[i];
        e.hitFlash = Math.max(0, e.hitFlash - dt);
        e.swingAnim = Math.max(0, e.swingAnim - dt * 4);
        const dx = px - e.x;
        const dy = py - e.y;
        const d = Math.max(1, Math.hypot(dx, dy));
        e.angle = Math.atan2(dy, dx);
        e.walkPhase += dt * 0.95;

        const spd =
          e.kind === 'brawler'
            ? 106
            : e.kind === 'heavy'
            ? 80
            : e.kind === 'german'
            ? 74
            : 64;
        e.x += (dx / d) * spd * dt;
        e.y += (dy / d) * spd * dt;

        for (const w of walls) {
          const res = resolveCircleRect(
            e.x,
            e.y,
            e.kind === 'heavy' ? 20 : 16,
            w.x,
            w.y,
            w.w,
            w.h
          );
          if (res.collided) {
            e.x = res.x;
            e.y = res.y;
            const centerX = w.x + w.w / 2;
            const slideSign = px >= centerX ? 1 : -1;
            e.x += slideSign * spd * 0.65 * dt;
          }
        }

        if (e.kind === 'gunner' || e.kind === 'german') {
          e.shootTimer -= dt;
          if (e.shootTimer <= 0 && d < 520) {
            e.shootTimer = e.kind === 'german' ? 2.1 : 2.45;
            e.swingAnim = 0.7;
            sfx.laser();
            const bSpd = e.kind === 'german' ? 275 : 235;
            bullets.push({
              x: e.x + (dx / d) * 18,
              y: e.y + (dy / d) * 18,
              vx: (dx / d) * bSpd,
              vy: (dy / d) * bSpd,
              fast: e.kind === 'german',
            });
          }
        }

        if (invuln <= 0 && d < (e.kind === 'heavy' ? 30 : 26)) {
          lives--;
          invuln = 1.15;
          e.swingAnim = 1.0;
          sfx.hit();
          g.shake.add(0.45);
          g.particles.burst(px - cam.x, py - cam.y, '#fb7185', 14);
        }
      }

      for (let i = bullets.length - 1; i >= 0; i--) {
        const b = bullets[i];
        b.x += b.vx * dt;
        b.y += b.vy * dt;
        let hitWall = false;
        for (const w of walls) {
          if (circleRectIntersect(b.x, b.y, 4, w.x, w.y, w.w, w.h)) {
            hitWall = true;
            break;
          }
        }
        if (hitWall) {
          sfx.wallBounce();
          g.particles.burst(b.x - cam.x, b.y - cam.y, '#fb7185', 5);
          bullets.splice(i, 1);
          continue;
        }
        if (invuln <= 0 && Math.hypot(b.x - px, b.y - py) < 17) {
          lives--;
          invuln = 1.15;
          sfx.hit();
          g.shake.add(0.42);
          bullets.splice(i, 1);
          continue;
        }
        if (b.x < -20 || b.x > worldW + 20 || b.y < -20 || b.y > worldH + 20) {
          bullets.splice(i, 1);
        }
      }

      for (let i = koBodies.length - 1; i >= 0; i--) {
        koBodies[i].life -= dt;
        if (koBodies[i].life <= 0) koBodies.splice(i, 1);
      }
      for (let i = popups.length - 1; i >= 0; i--) {
        popups[i].life -= dt;
        popups[i].y -= 26 * dt;
        if (popups[i].life <= 0) popups.splice(i, 1);
      }

      if (lives <= 0) {
        done = true;
        g.callbacks.onLose(defeated * 85, 'Клубная банда и солдаты окружили зал');
        return;
      }
      if (defeated >= targetDefeated) {
        done = true;
        g.callbacks.onWin(1880 + lives * 160);
        return;
      }

      g.callbacks.onHudUpdate({
        score: defeated,
        target: targetDefeated,
        progressLabel: `${defeated}/${targetDefeated}`,
        hp: lives,
        maxHp: 3,
      });
    },
    render(c, g) {
      c.save();
      c.translate(-cam.x, -cam.y);

      // Hotline-Miami-inspired large club & bunker interior floor
      const tile = 48;
      for (let ty = 0; ty < worldH; ty += tile) {
        for (let tx = 0; tx < worldW; tx += tile) {
          const alt = ((Math.floor(tx / tile) + Math.floor(ty / tile)) & 1) === 0;
          c.fillStyle = alt ? '#231320' : '#2b1626';
          c.fillRect(tx, ty, tile, tile);
        }
      }

      c.strokeStyle = 'rgba(244, 114, 182, 0.11)';
      c.lineWidth = 1.2;
      for (let gx = tile; gx < worldW; gx += tile) {
        c.beginPath();
        c.moveTo(gx, 0);
        c.lineTo(gx, worldH);
        c.stroke();
      }
      for (let gy = tile; gy < worldH; gy += tile) {
        c.beginPath();
        c.moveTo(0, gy);
        c.lineTo(worldW, gy);
        c.stroke();
      }

      // Outer perimeter neon wall border
      c.strokeStyle = '#f472b6';
      c.lineWidth = 6;
      c.strokeRect(4, 4, worldW - 8, worldH - 8);

      // Club carpet runners & lounge zones
      for (const [rx, ry, rw, rh] of [
        [worldW * 0.36, 95, worldW * 0.28, 120],
        [worldW * 0.36, worldH * 0.56, worldW * 0.28, 140],
      ]) {
        c.fillStyle = 'rgba(159, 18, 57, 0.4)';
        c.strokeStyle = 'rgba(251, 191, 36, 0.45)';
        c.lineWidth = 2.5;
        c.beginPath();
        c.roundRect(rx, ry, rw, rh, 12);
        c.fill();
        c.stroke();
      }

      // Corner neon tables
      for (const [tx, ty] of [
        [72, 92],
        [worldW - 72, 92],
        [72, worldH - 72],
        [worldW - 72, worldH - 72],
      ]) {
        c.fillStyle = 'rgba(251, 146, 60, 0.14)';
        c.strokeStyle = 'rgba(251, 191, 36, 0.28)';
        c.lineWidth = 1.8;
        c.beginPath();
        c.arc(tx, ty, 24, 0, Math.PI * 2);
        c.fill();
        c.stroke();
      }

      // Knocked-out enemies & crimson splatters
      for (const ko of koBodies) {
        const alpha = Math.min(1, ko.life / 1.1) * 0.72;
        c.save();
        c.globalAlpha = alpha;
        c.fillStyle = 'rgba(190, 18, 60, 0.65)';
        c.beginPath();
        c.ellipse(ko.x + 3, ko.y + 4, 21, 13, ko.angle, 0, Math.PI * 2);
        c.fill();
        c.translate(ko.x, ko.y);
        c.rotate(ko.angle);
        c.fillStyle = ko.jacketColor;
        c.strokeStyle = '#1e1b18';
        c.lineWidth = 1.5;
        c.beginPath();
        c.roundRect(-14, -9, 24, 18, 6);
        c.fill();
        c.stroke();
        c.restore();
      }

      // Interior room walls / bar dividers
      for (const w of walls) {
        c.fillStyle = 'rgba(12, 6, 12, 0.48)';
        c.beginPath();
        c.roundRect(w.x + 3, w.y + 5, w.w, w.h, 5);
        c.fill();

        c.fillStyle = '#472838';
        c.strokeStyle = '#f472b6';
        c.lineWidth = 2.4;
        c.beginPath();
        c.roundRect(w.x, w.y, w.w, w.h, 5);
        c.fill();
        c.stroke();

        c.fillStyle = 'rgba(253, 224, 71, 0.22)';
        c.fillRect(w.x + 4, w.y + 3, w.w - 8, 4);
      }

      // Bullets
      for (const b of bullets) {
        const ang = Math.atan2(b.vy, b.vx);
        c.save();
        c.translate(b.x, b.y);
        c.rotate(ang);
        c.fillStyle = b.fast ? '#ef4444' : '#fde047';
        c.shadowColor = b.fast ? '#fca5a5' : '#fb7185';
        c.shadowBlur = 8;
        c.beginPath();
        c.roundRect(-9, -3, 18, 6, 3);
        c.fill();
        c.restore();
      }

      // Gang Enemies + German Rifle Soldiers
      for (const e of enemies) {
        if (e.kind === 'german') {
          drawGermanSoldier(c, e.x, e.y, e.angle, e.walkPhase, e.hitFlash > 0);
          if (e.hp > 1) {
            c.fillStyle = '#86efac';
            c.fillRect(e.x - 10, e.y - 24, 8, 4);
            c.fillRect(e.x + 2, e.y - 24, 8, 4);
          }
        } else {
          drawTopDownMiamiBody(c, e.x, e.y, e.angle, {
            jacketColor:
              e.kind === 'heavy'
                ? '#ea580c'
                : e.kind === 'gunner'
                ? '#7c3aed'
                : '#e11d48',
            shirtColor: e.kind === 'heavy' ? '#fef3c7' : '#38bdf8',
            trimColor: e.kind === 'heavy' ? '#fde047' : '#fff1f2',
            walkPhase: e.walkPhase,
            moving: true,
            bulky: e.kind === 'heavy',
            hitFlash: e.hitFlash > 0,
            weapon:
              e.kind === 'heavy'
                ? 'cleaver'
                : e.kind === 'gunner'
                ? 'gun'
                : 'bat',
            swingAnim: e.swingAnim * 0.7,
            maskAccent:
              e.kind === 'heavy'
                ? '#f59e0b'
                : e.kind === 'gunner'
                ? '#a855f7'
                : '#38bdf8',
          });

          if (e.kind === 'heavy' && e.hp > 1) {
            c.fillStyle = '#fbbf24';
            c.fillRect(e.x - 10, e.y - 26, 8, 4);
            c.fillRect(e.x + 2, e.y - 26, 8, 4);
          }
        }
      }

      renderWeaponCombat(c, weaponCombat, elapsed);

      // Golden Crescent Glaive Boomerang
      if (glaive) {
        c.save();
        c.translate(glaive.x, glaive.y);
        c.rotate(glaive.rot);
        c.shadowColor = '#fde047';
        c.shadowBlur = 14;
        c.strokeStyle = glaive.returning ? '#fde047' : '#fb923c';
        c.lineWidth = 6.5;
        c.lineCap = 'round';
        c.beginPath();
        c.arc(0, 0, 18, -Math.PI * 0.72, Math.PI * 0.72);
        c.stroke();
        c.strokeStyle = '#fffbeb';
        c.lineWidth = 2.4;
        c.beginPath();
        c.arc(0, 0, 18, -Math.PI * 0.65, Math.PI * 0.65);
        c.stroke();
        drawStarShape(c, 0, 0, 6, '#fde047');
        c.restore();
      }

      // Player Top-down Hotline-Miami body
      drawTopDownMiamiBody(c, px, py, playerAngle, {
        jacketColor: '#be185d',
        shirtColor: '#fde047',
        trimColor: '#fbbf24',
        walkPhase,
        moving: walkPhase > 0.05,
        hitFlash: invuln > 0 && Math.floor(invuln * 14) % 2 === 0,
        weapon: glaive ? 'glaive_empty' : 'glaive_held',
        swingAnim: -throwSwing * 0.9,
        playerProfile: g.profile,
      });

      // Combo popups
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.font = '900 13px Manrope, sans-serif';
      for (const pop of popups) {
        c.fillStyle = '#fde047';
        c.fillText(pop.text, pop.x, pop.y);
      }
      c.restore();
    },
  };
}

// 12. CROSSY ROAD REWORKED (Rabbit Player, 34 lanes with more rivers & roads, car-only speech bubbles, 3D extruded cars, trains, crocs + logs, 3 hearts)
export function createCrossyRoadGame(ctx: MiniGameContext): MiniGameInstance {
  const cols = ctx.width > 600 ? 19 : 9;
  const totalSteps = 34;
  const rows = totalSteps + 1; // rows 0..34
  const cellW = ctx.width / cols;
  const cellH = 46;
  let col = Math.floor(cols / 2);
  let row = rows - 1;
  let checkpointRow = rows - 1;
  let px = (col + 0.5) * cellW;
  let worldPy = (row + 0.5) * cellH;
  let camY = Math.max(0, row * cellH - ctx.height * 0.72);
  let hopTimer = 0;
  let lives = 3;
  let invuln = 0;
  let elapsed = 0;
  let bonusPoints = 0;
  let done = false;
  let carPhraseIdx = 0;
  const carPhrases = [
    'с дороги уйди!',
    'бляять!',
    'люблю зайцев',
    'чуть не сбил!',
    'иди отсюда!',
    '@%#$!^&',
    'это заяц или кролик?',
  ];
  let crocPhraseIdx = 0;
  const crocPhrases = ['вкусность', 'аппетитно', 'может ко мне в рот?', 'крольчатина', 'зайчатина'];

  type VehicleKind = 'sedan' | 'taxi' | 'sports' | 'pickup' | 'van' | 'truck';
  interface LaneItem {
    x: number;
    w: number;
    color: string;
    roofColor?: string;
    vehicleKind?: VehicleKind;
    riverKind?: 'log' | 'croc';
    snapPhase?: number;
    speechText?: string;
    speechTimer?: number;
    speechCd?: number;
  }
  interface Lane {
    row: number;
    kind: 'safe' | 'road' | 'rail' | 'river';
    speed: number;
    items: LaneItem[];
    railTimer?: number;
    trackLen?: number;
    minX?: number;
  }
  interface RoadStar {
    row: number;
    x: number;
    got: boolean;
  }
  interface RoadCarrot {
    row: number;
    x: number;
    got: boolean;
  }
  const weaponCombat = createWeaponCombat();

  const carPalette = [
    { body: '#e11d48', roof: '#fda4af' },
    { body: '#f59e0b', roof: '#fde68a' },
    { body: '#0284c7', roof: '#bae6fd' },
    { body: '#7c3aed', roof: '#ddd6fe' },
    { body: '#059669', roof: '#a7f3d0' },
    { body: '#ea580c', roof: '#fed7aa' },
    { body: '#db2777', roof: '#fbcfe8' },
    { body: '#0d9488', roof: '#99f6e4' },
  ];
  const vehicleSpecs: { kind: VehicleKind; w: number }[] = [
    { kind: 'sedan', w: 54 },
    { kind: 'taxi', w: 56 },
    { kind: 'sports', w: 50 },
    { kind: 'pickup', w: 68 },
    { kind: 'van', w: 80 },
    { kind: 'truck', w: 112 },
  ];

  const lanes: Lane[] = [];
  const roadStars: RoadStar[] = [];
  const roadCarrots: RoadCarrot[] = [];
  const safeRows = new Set([0, 6, 12, 18, 24, 29, rows - 1]);
  const railRows = new Set([9, 16, 22, 27]);
  const riverRows = new Set([1, 2, 3, 4, 5, 13, 14, 15, 19, 20, 21, 30, 31]);

  for (let r = 0; r < rows; r++) {
    if (safeRows.has(r)) {
      lanes.push({ row: r, kind: 'safe', speed: 0, items: [] });
      if (r > 0 && r < rows - 1) {
        roadStars.push({
          row: r,
          x: (1.5 + ((r * 3) % (cols - 3))) * cellW,
          got: false,
        });
        if (r === 6 || r === 18 || r === 24) {
          roadCarrots.push({
            row: r,
            x: (cols - 2 - (r % 3)) * cellW,
            got: false,
          });
        }
      }
    } else if (railRows.has(r)) {
      const dir = r % 2 === 0 ? 1 : -1;
      lanes.push({
        row: r,
        kind: 'rail',
        speed: dir * 340,
        railTimer: (r * 0.9) % 3.2,
        items: [{ x: dir > 0 ? -300 : ctx.width + 40, w: 268, color: '#fbbf24' }],
      });
    } else if (riverRows.has(r)) {
      const spd = (r % 2 === 0 ? 1 : -1) * (58 + (r % 3) * 18);
      const hasCroc = r === 2 || r === 4 || r === 14 || r === 20 || r === 30;
      const riverItems: LaneItem[] = [
        {
          x: 16,
          w: hasCroc ? 104 : 114,
          color: hasCroc ? '#15803d' : '#92400e',
          riverKind: hasCroc ? 'croc' : 'log',
          snapPhase: r * 1.1,
        },
        {
          x: 220,
          w: r % 2 === 0 ? 116 : 98,
          color: r === 3 || r === 15 || r === 31 ? '#15803d' : '#92400e',
          riverKind: r === 3 || r === 15 || r === 31 ? 'croc' : 'log',
          snapPhase: r * 1.9 + 1.4,
        },
      ];
      if (ctx.width > 600) {
        riverItems.push(
          {
            x: 455,
            w: hasCroc ? 108 : 118,
            color: hasCroc ? '#15803d' : '#92400e',
            riverKind: hasCroc ? 'croc' : 'log',
            snapPhase: r * 2.3 + 0.8,
          },
          {
            x: 690,
            w: r % 2 === 0 ? 114 : 102,
            color: r === 1 || r === 5 || r === 19 ? '#15803d' : '#92400e',
            riverKind: r === 1 || r === 5 || r === 19 ? 'croc' : 'log',
            snapPhase: r * 1.5 + 2.1,
          }
        );
      }
      lanes.push({
        row: r,
        kind: 'river',
        speed: spd,
        items: riverItems,
      });
      if (r % 3 === 1) {
        roadStars.push({ row: r, x: ctx.width * (r % 2 === 0 ? 0.35 : 0.65), got: false });
      }
    } else {
      const spd = (r % 2 === 0 ? 1 : -1) * (92 + (r % 4) * 20);
      const specA = vehicleSpecs[(r * 2) % vehicleSpecs.length];
      const specB = vehicleSpecs[(r * 2 + 3) % vehicleSpecs.length];
      const colA = carPalette[(r * 3) % carPalette.length];
      const colB = carPalette[(r * 3 + 5) % carPalette.length];
      const roadSpecs: LaneItem[] = [
        {
          x: 0,
          w: specA.w,
          color: specA.kind === 'taxi' ? '#facc15' : colA.body,
          roofColor: specA.kind === 'taxi' ? '#fef08a' : colA.roof,
          vehicleKind: specA.kind,
          speechTimer: 0,
          speechCd: 0,
        },
        {
          x: 0,
          w: specB.w,
          color: specB.kind === 'taxi' ? '#facc15' : colB.body,
          roofColor: specB.kind === 'taxi' ? '#fef08a' : colB.roof,
          vehicleKind: specB.kind,
          speechTimer: 0,
          speechCd: 0,
        },
      ];
      if (ctx.width > 600) {
        const specC = vehicleSpecs[(r * 2 + 1) % vehicleSpecs.length];
        const specD = vehicleSpecs[(r * 2 + 4) % vehicleSpecs.length];
        const colC = carPalette[(r * 3 + 2) % carPalette.length];
        const colD = carPalette[(r * 3 + 7) % carPalette.length];
        roadSpecs.push(
          {
            x: 0,
            w: specC.w,
            color: specC.kind === 'taxi' ? '#facc15' : colC.body,
            roofColor: specC.kind === 'taxi' ? '#fef08a' : colC.roof,
            vehicleKind: specC.kind,
            speechTimer: 0,
            speechCd: 0,
          },
          {
            x: 0,
            w: specD.w,
            color: specD.kind === 'taxi' ? '#facc15' : colD.body,
            roofColor: specD.kind === 'taxi' ? '#fef08a' : colD.roof,
            vehicleKind: specD.kind,
            speechTimer: 0,
            speechCd: 0,
          }
        );
      }
      const { items: roadItems, trackLen, minX } = buildNonOverlappingRoadLane(
        roadSpecs,
        ctx.width,
        ctx.width > 600 ? 112 : 98
      );
      lanes.push({
        row: r,
        kind: 'road',
        speed: spd,
        items: roadItems,
        trackLen,
        minX,
      });
    }
  }

  function isCrocJawsSnapping(it: LaneItem): boolean {
    if (it.riverKind !== 'croc') return false;
    const cycle = (elapsed + (it.snapPhase ?? 0)) % 3.4;
    return cycle > 2.55;
  }

  function draw3DVehicle(
    c: CanvasRenderingContext2D,
    it: LaneItem,
    y: number,
    dirRight: boolean
  ) {
    const kind = it.vehicleKind ?? 'sedan';
    const baseY = y + 8;
    const h = cellH - 18;
    const x = it.x;
    const w = it.w;

    // Ground drop shadow
    c.fillStyle = 'rgba(10, 6, 8, 0.45)';
    c.beginPath();
    c.roundRect(x + 2, baseY + 5, w, h, 8);
    c.fill();

    // Dark tires sticking cleanly on top & bottom axles
    c.fillStyle = '#18181b';
    const tireOffsets = kind === 'truck' ? [12, w - 36, w - 18] : [10, w - 20];
    for (const tx of tireOffsets) {
      c.fillRect(x + tx, baseY - 3, 10, 4);
      c.fillRect(x + tx, baseY + h - 1, 10, 4);
    }

    // 3D Extruded lower side chassis (darker bevel depth)
    c.fillStyle = '#1c1917';
    c.beginPath();
    c.roundRect(x, baseY + 4, w, h, 8);
    c.fill();

    // Main vehicle upper body
    c.fillStyle = it.color;
    c.strokeStyle = 'rgba(255, 250, 240, 0.35)';
    c.lineWidth = 1.4;
    c.beginPath();
    c.roundRect(x, baseY, w, h - 2, kind === 'sports' ? 11 : 7);
    c.fill();
    c.stroke();

    if (kind === 'truck') {
      // Cargo trailer box + separate front cab
      const cabW = 30;
      const cabX = dirRight ? x + w - cabW : x;
      const cargoX = dirRight ? x + 3 : x + cabW + 4;
      const cargoW = w - cabW - 7;

      c.fillStyle = '#f5f5f4';
      c.beginPath();
      c.roundRect(cargoX, baseY + 2, cargoW, h - 6, 4);
      c.fill();
      c.strokeStyle = '#a8a29e';
      c.lineWidth = 1.2;
      for (let rx = cargoX + 12; rx < cargoX + cargoW - 6; rx += 14) {
        c.beginPath();
        c.moveTo(rx, baseY + 4);
        c.lineTo(rx, baseY + h - 6);
        c.stroke();
      }
      c.fillStyle = it.roofColor ?? '#fda4af';
      c.beginPath();
      c.roundRect(cabX + 3, baseY + 3, cabW - 6, h - 8, 4);
      c.fill();
      // Cab windshield
      c.fillStyle = '#0f172a';
      const winX = dirRight ? cabX + cabW - 10 : cabX + 3;
      c.fillRect(winX, baseY + 5, 7, h - 12);
    } else if (kind === 'pickup') {
      const bedX = dirRight ? x + 4 : x + w * 0.45;
      const cabX = dirRight ? x + w * 0.42 : x + 6;
      c.fillStyle = '#292524';
      c.fillRect(bedX, baseY + 4, w * 0.48, h - 10);
      c.fillStyle = it.roofColor ?? '#fed7aa';
      c.beginPath();
      c.roundRect(cabX, baseY + 4, w * 0.36, h - 10, 4);
      c.fill();
      c.fillStyle = '#1e293b';
      c.fillRect(dirRight ? cabX + w * 0.24 : cabX + 2, baseY + 6, 8, h - 14);
    } else {
      // Raised 3D roof cabin
      const roofW = kind === 'van' ? w * 0.72 : kind === 'sports' ? w * 0.44 : w * 0.52;
      const roofX = x + (w - roofW) * (dirRight ? 0.38 : 0.62);
      c.fillStyle = it.roofColor ?? '#fef3c7';
      c.beginPath();
      c.roundRect(roofX, baseY + 4, roofW, h - 10, 5);
      c.fill();

      // Glossy angled front windshield & rear glass
      c.fillStyle = '#0f172a';
      const frontWinX = dirRight ? roofX + roofW - 7 : roofX - 2;
      c.beginPath();
      c.roundRect(frontWinX, baseY + 5, 9, h - 12, 2);
      c.fill();

      if (kind === 'sports') {
        // Racing twin stripe!
        c.fillStyle = '#fffbeb';
        c.fillRect(x + 4, baseY + h * 0.43, w - 8, 3);
      } else if (kind === 'taxi') {
        // Taxi roof sign
        c.fillStyle = '#1c1917';
        c.fillRect(x + w / 2 - 4, baseY + h / 2 - 5, 8, 8);
      }
    }

    // Glowing headlights on front & crimson taillights on back
    const frontX = dirRight ? x + w - 3 : x;
    const backX = dirRight ? x : x + w - 3;
    c.fillStyle = '#fef08a';
    c.fillRect(frontX, baseY + 4, 3, 5);
    c.fillRect(frontX, baseY + h - 11, 3, 5);
    c.fillStyle = '#f43f5e';
    c.fillRect(backX, baseY + 4, 3, 5);
    c.fillRect(backX, baseY + h - 11, 3, 5);
  }

  function drawCrocodile(
    c: CanvasRenderingContext2D,
    it: LaneItem,
    y: number,
    dirRight: boolean
  ) {
    const snapping = isCrocJawsSnapping(it);
    const cycle = (elapsed + (it.snapPhase ?? 0)) % 3.4;
    const warning = !snapping && cycle > 2.05;
    const jawRatio = snapping ? 1.0 : warning ? 0.45 : 0;

    drawDetailedCrocodile(
      c,
      it.x,
      y + 4,
      it.w,
      cellH - 8,
      dirRight ? 1 : -1,
      jawRatio,
      elapsed
    );

    if (snapping || warning) {
      const headX = dirRight ? it.x + it.w * 0.78 : it.x + it.w * 0.22;
      c.save();
      c.strokeStyle = snapping ? 'rgba(239, 68, 68, 0.85)' : 'rgba(250, 204, 21, 0.7)';
      c.lineWidth = snapping ? 2.6 : 1.8;
      c.beginPath();
      c.arc(headX, y + cellH / 2, snapping ? 16 : 13, 0, Math.PI * 2);
      c.stroke();
      c.restore();
    }
  }

  return {
    update(dt, input, g) {
      if (done) return;
      elapsed += dt;
      invuln = Math.max(0, invuln - dt);
      hopTimer = Math.max(0, hopTimer - dt);

      for (const l of lanes) {
        if (l.kind === 'rail') {
          l.railTimer = ((l.railTimer ?? 0) + dt) % 3.8;
          for (const tr of l.items) {
            if ((l.railTimer ?? 0) >= 1.2) {
              tr.x += l.speed * dt;
            } else {
              tr.x = l.speed > 0 ? -tr.w - 30 : g.width + 30;
            }
          }
        } else if (l.kind === 'road' && l.trackLen !== undefined && l.minX !== undefined) {
          stepRoadVehicles(l.items, l.speed, dt, l.trackLen, l.minX);
          for (const it of l.items) {
            it.speechTimer = Math.max(0, (it.speechTimer ?? 0) - dt);
            it.speechCd = Math.max(0, (it.speechCd ?? 0) - dt);
            if (
              Math.abs(l.row - row) <= 1 &&
              Math.abs(it.x + it.w * 0.5 - px) < it.w * 0.5 + 52 &&
              (it.speechCd ?? 0) <= 0
            ) {
              it.speechText = carPhrases[carPhraseIdx % carPhrases.length];
              carPhraseIdx++;
              it.speechTimer = 2.05;
              it.speechCd = 4.4;
            }
          }
        } else {
          for (const it of l.items) {
            it.x += l.speed * dt;
            if (l.speed > 0 && it.x > g.width + 30) it.x = -it.w - 30;
            if (l.speed < 0 && it.x + it.w < -30) it.x = g.width + 30;

            if (l.kind === 'river' && it.riverKind === 'croc') {
              it.speechTimer = Math.max(0, (it.speechTimer ?? 0) - dt);
              it.speechCd = Math.max(0, (it.speechCd ?? 0) - dt);
              if (
                Math.abs(l.row - row) <= 1 &&
                Math.abs(it.x + it.w * 0.5 - px) < it.w * 0.5 + 56 &&
                (it.speechCd ?? 0) <= 0
              ) {
                it.speechText = crocPhrases[crocPhraseIdx % crocPhrases.length];
                crocPhraseIdx++;
                it.speechTimer = 2.1;
                it.speechCd = 4.2;
              }
            }
          }
        }
      }

      let dRow = 0;
      let dCol = 0;
      if (
        input.justPressedKeys.has('ArrowUp') ||
        input.justPressedKeys.has('KeyW') ||
        input.swipeDir === 'up' ||
        input.actionButtonJustPressed
      ) {
        dRow = -1;
      } else if (
        input.justPressedKeys.has('ArrowDown') ||
        input.justPressedKeys.has('KeyS') ||
        input.swipeDir === 'down'
      ) {
        dRow = 1;
      } else if (
        input.justPressedKeys.has('ArrowLeft') ||
        input.justPressedKeys.has('KeyA') ||
        input.swipeDir === 'left'
      ) {
        dCol = -1;
      } else if (
        input.justPressedKeys.has('ArrowRight') ||
        input.justPressedKeys.has('KeyD') ||
        input.swipeDir === 'right'
      ) {
        dCol = 1;
      } else if (input.pointerJustPressed) {
        const screenPy = worldPy - camY;
        const dx = input.pointerX - px;
        const dy = input.pointerY - screenPy;
        if (Math.abs(dy) >= Math.abs(dx)) dRow = dy < 0 ? -1 : 1;
        else dCol = dx < 0 ? -1 : 1;
      }

      if (dRow !== 0 || dCol !== 0) {
        row = Math.max(0, Math.min(rows - 1, row + dRow));
        if (dCol !== 0) {
          col = Math.max(0, Math.min(cols - 1, col + dCol));
          px = (col + 0.5) * cellW;
        }
        if (safeRows.has(row) && row < checkpointRow) {
          checkpointRow = row;
        }
        hopTimer = 0.16;
        sfx.jump();
      }

      const targetWorldPy = (row + 0.5) * cellH;
      worldPy += (targetWorldPy - worldPy) * Math.min(1, dt * 22);

      // Star & carrot pickups along lanes
      for (const st of roadStars) {
        if (!st.got && st.row === row && Math.abs(px - st.x) < 28) {
          st.got = true;
          bonusPoints += 80;
          g.callbacks.onStarPickup?.(1);
          sfx.starCollect();
          g.particles.burst(st.x, (st.row + 0.5) * cellH - camY, '#fde047', 12);
        }
      }
      for (const cr of roadCarrots) {
        if (!cr.got && cr.row === row && Math.abs(px - cr.x) < 28) {
          cr.got = true;
          if (lives < 3) {
            lives = Math.min(3, lives + 1);
            sfx.heal();
          } else {
            bonusPoints += 120;
            sfx.starCollect();
          }
          g.particles.burst(cr.x, (cr.row + 0.5) * cellH - camY, '#fb923c', 14);
        }
      }

      const camParticlesY: MiniGameContext['particles'] = {
        ...g.particles,
        emit(wx, wy, count, color, speed, life, size) {
          g.particles.emit(wx, wy - camY, count, color, speed, life, size);
        },
        burst(wx, wy, color, count, speed, size) {
          g.particles.burst(wx, wy - camY, color, count, speed, size);
        },
        spawn(wx, wy, vx, vy, color, size, life, gravity) {
          g.particles.spawn(wx, wy - camY, vx, vy, color, size, life, gravity);
        },
      } as MiniGameContext['particles'];
      syncCombatAssistants(
        weaponCombat,
        { ...g, particles: camParticlesY },
        px,
        worldPy,
        dt,
        [],
        () => {
          lives = Math.min(3, lives + 1);
        }
      );
      updateWeaponCombat(weaponCombat, dt, g.width, rows * cellH, [], camParticlesY, g.shake);

      // Smooth vertical camera follow across the 18-row journey
      const totalH = rows * cellH;
      const desiredCam = Math.max(
        -56,
        Math.min(totalH - g.height + 24, worldPy - g.height * 0.65)
      );
      camY += (desiredCam - camY) * Math.min(1, dt * 7);

      const currLane = lanes[row];
      if ((currLane.kind === 'road' || currLane.kind === 'rail') && invuln <= 0) {
        for (const car of currLane.items) {
          if (px > car.x - 8 && px < car.x + car.w + 8) {
            lives--;
            invuln = 1.15;
            row = Math.min(rows - 1, Math.max(checkpointRow, row + 1));
            sfx.hit();
            g.shake.add(0.45);
            break;
          }
        }
      } else if (currLane.kind === 'river') {
        let onSafeCarrier = false;
        let bittenByCroc = false;
        const dirRight = currLane.speed > 0;
        for (const carrier of currLane.items) {
          if (px >= carrier.x - 10 && px <= carrier.x + carrier.w + 10) {
            if (carrier.riverKind === 'croc' && isCrocJawsSnapping(carrier)) {
              const snoutMin = dirRight ? carrier.x + carrier.w * 0.62 : carrier.x - 10;
              const snoutMax = dirRight ? carrier.x + carrier.w + 10 : carrier.x + carrier.w * 0.38;
              if (px >= snoutMin && px <= snoutMax) {
                bittenByCroc = true;
                break;
              }
            }
            onSafeCarrier = true;
            px += currLane.speed * dt;
            px = Math.max(16, Math.min(g.width - 16, px));
            col = Math.floor(px / cellW);
            break;
          }
        }
        if (bittenByCroc && invuln <= 0) {
          lives--;
          invuln = 1.15;
          row = checkpointRow;
          px = (col + 0.5) * cellW;
          sfx.crocSnap();
          g.shake.add(0.48);
          g.particles.burst(px, worldPy, '#ef4444', 14);
        } else if (!onSafeCarrier && invuln <= 0) {
          lives--;
          invuln = 1.15;
          row = checkpointRow;
          px = (col + 0.5) * cellW;
          sfx.splash();
          g.shake.add(0.42);
        }
      }

      if (lives <= 0) {
        done = true;
        g.callbacks.onLose(
          (rows - 1 - row) * 70 + bonusPoints,
          'Не удалось пересечь трассу, реку и пути'
        );
        return;
      }

      if (row === 0) {
        done = true;
        g.callbacks.onWin(1600 + bonusPoints + lives * 160);
        return;
      }

      const progress = rows - 1 - row;
      g.callbacks.onHudUpdate({
        score: progress,
        target: totalSteps,
        progressLabel: `${progress}/${totalSteps}`,
        hp: lives,
        maxHp: 3,
      });
    },
    render(c, g) {
      c.save();
      c.translate(0, -camY);

      for (const l of lanes) {
        const y = l.row * cellH;
        if (y - camY < -cellH - 10 || y - camY > g.height + 10) continue;

        c.fillStyle =
          l.kind === 'safe'
            ? '#365314'
            : l.kind === 'road'
            ? '#3b2f34'
            : l.kind === 'rail'
            ? '#402925'
            : '#0e7490';
        c.fillRect(0, y, g.width, cellH);

        if (l.kind === 'road') {
          c.strokeStyle = 'rgba(254, 243, 199, 0.24)';
          c.lineWidth = 2;
          c.setLineDash([12, 12]);
          c.beginPath();
          c.moveTo(0, y + cellH / 2);
          c.lineTo(g.width, y + cellH / 2);
          c.stroke();
          c.setLineDash([]);
        } else if (l.kind === 'rail') {
          c.fillStyle = '#5c3322';
          for (let sx = 10; sx < g.width; sx += 24) {
            c.fillRect(sx, y + 6, 8, cellH - 12);
          }
          c.strokeStyle = '#d6d3d1';
          c.lineWidth = 3;
          c.beginPath();
          c.moveTo(0, y + 14);
          c.lineTo(g.width, y + 14);
          c.moveTo(0, y + cellH - 14);
          c.lineTo(g.width, y + cellH - 14);
          c.stroke();

          if ((l.railTimer ?? 0) > 0.45 && (l.railTimer ?? 0) < 1.2) {
            const flash = Math.floor(elapsed * 16) % 2 === 0;
            c.fillStyle = flash ? '#fb7185' : '#fbbf24';
            c.beginPath();
            c.arc(20, y + cellH / 2, 7, 0, Math.PI * 2);
            c.arc(g.width - 20, y + cellH / 2, 7, 0, Math.PI * 2);
            c.fill();
          }
        } else if (l.kind === 'river') {
          const drift = Math.sin(elapsed * 2 + l.row) * 8;
          c.strokeStyle = 'rgba(207, 250, 254, 0.3)';
          c.lineWidth = 2;
          c.beginPath();
          for (let wx = 18; wx < g.width - 50; wx += 180) {
            c.moveTo(wx + drift, y + cellH * 0.35);
            c.lineTo(wx + 46 + drift, y + cellH * 0.35);
            c.moveTo(wx + 88 - drift, y + cellH * 0.68);
            c.lineTo(wx + 142 - drift, y + cellH * 0.68);
          }
          c.stroke();
        } else {
          const flowerCount = Math.max(5, Math.ceil(g.width / 86));
          for (let f = 0; f < flowerCount; f++) {
            c.fillStyle = f % 2 === 0 ? '#fde047' : '#fda4af';
            c.beginPath();
            c.arc(38 + f * 86, y + cellH * 0.5, 3.3, 0, Math.PI * 2);
            c.fill();
          }
        }

        for (const it of l.items) {
          if (l.kind === 'river') {
            if (it.riverKind === 'croc') {
              drawCrocodile(c, it, y, l.speed > 0);
              if ((it.speechTimer ?? 0) > 0 && it.speechText) {
                c.save();
                c.globalAlpha = Math.min(1, (it.speechTimer ?? 0) * 2.2);
                c.font = '800 10.5px Manrope, sans-serif';
                const tw = c.measureText(it.speechText).width + 16;
                const bx = Math.max(tw * 0.5 + 8, Math.min(g.width - tw * 0.5 - 8, it.x + it.w * 0.5));
                const by = y - 10;
                c.fillStyle = '#ecfdf5';
                c.strokeStyle = '#059669';
                c.lineWidth = 1.6;
                c.beginPath();
                c.roundRect(bx - tw * 0.5, by - 11, tw, 21, 7);
                c.fill();
                c.stroke();
                c.fillStyle = '#064e3b';
                c.textAlign = 'center';
                c.textBaseline = 'middle';
                c.fillText(it.speechText, bx, by);
                c.restore();
              }
            } else {
              // 3D bark log with end rings
              c.fillStyle = '#451a03';
              c.beginPath();
              c.roundRect(it.x + 2, y + 9, it.w, cellH - 12, 9);
              c.fill();
              c.fillStyle = '#78350f';
              c.beginPath();
              c.roundRect(it.x, y + 6, it.w, cellH - 14, 9);
              c.fill();
              c.fillStyle = '#b45309';
              c.beginPath();
              c.roundRect(it.x + 6, y + 9, it.w - 12, 8, 4);
              c.fill();
            }
          } else if (l.kind === 'rail') {
            const dirRight = l.speed > 0;
            const carW = 84;
            const gap = 8;
            for (let carIdx = 0; carIdx < 3; carIdx++) {
              const carX = it.x + carIdx * (carW + gap);
              const isLoco = dirRight ? carIdx === 2 : carIdx === 0;
              drawDetailedTrainCar(
                c,
                carX,
                y + 4,
                carW,
                cellH - 8,
                isLoco,
                dirRight ? 1 : -1,
                elapsed
              );
            }
          } else {
            draw3DVehicle(c, it, y, l.speed > 0);
            if ((it.speechTimer ?? 0) > 0 && it.speechText) {
              c.save();
              c.globalAlpha = Math.min(1, (it.speechTimer ?? 0) * 2.2);
              c.font = '800 10.5px Manrope, sans-serif';
              const tw = c.measureText(it.speechText).width + 16;
              const bx = Math.max(tw * 0.5 + 8, Math.min(g.width - tw * 0.5 - 8, it.x + it.w * 0.5));
              const by = y - 10;
              c.fillStyle = '#fffaf2';
              c.strokeStyle = '#fb7185';
              c.lineWidth = 1.6;
              c.beginPath();
              c.roundRect(bx - tw * 0.5, by - 11, tw, 21, 7);
              c.fill();
              c.stroke();
              c.fillStyle = '#4c1d24';
              c.textAlign = 'center';
              c.textBaseline = 'middle';
              c.fillText(it.speechText, bx, by);
              c.restore();
            }
          }
        }
      }

      // Collectible Stars & Carrots
      for (const st of roadStars) {
        if (!st.got) {
          drawStarShape(
            c,
            st.x,
            (st.row + 0.5) * cellH + Math.sin(elapsed * 4 + st.row) * 3,
            10,
            '#fde047',
            '#f59e0b'
          );
        }
      }
      for (const cr of roadCarrots) {
        if (!cr.got) {
          drawCarrotItem(c, cr.x, (cr.row + 0.5) * cellH, elapsed);
        }
      }

      // Golden finish meadow banner
      c.fillStyle = 'rgba(251, 191, 36, 0.28)';
      c.fillRect(0, 0, g.width, cellH);
      drawStarShape(c, g.width / 2, cellH / 2, 13, '#fde047');

      renderWeaponCombat(c, weaponCombat, elapsed);

      const hopBounce = Math.sin((hopTimer / 0.16) * Math.PI);
      c.save();
      if (invuln > 0 && Math.floor(invuln * 14) % 2 === 0) {
        c.globalAlpha = 0.55;
      }
      drawRabbitPlayer(c, px, worldPy, hopBounce, g.profile);
      c.restore();

      c.restore();
    },
  };
}

// 13. COLOR TRAP (EXACT 7x7 SQUARE GRID = 49 tiles, 5 colors, 8 rounds, abyss drop & spinning fall death animation, 3 hearts)
export function createColorTrapGame(ctx: MiniGameContext): MiniGameInstance {
  const totalRounds = 8;
  let round = 1;
  let phase: 'announce' | 'drop' | 'falling' = 'announce';
  let timer = 3.0;
  let fallDeathTimer = 0;
  let fallRot = 0;
  let lives = 3;
  let invuln = 0;
  let elapsed = 0;
  let isMoving = false;
  let done = false;

  const palette = [
    { name: 'КОРАЛЛ', hex: '#fb7185' },
    { name: 'ПЕРСИК', hex: '#fb923c' },
    { name: 'МЯТА', hex: '#34d399' },
    { name: 'МЁД', hex: '#fbbf24' },
    { name: 'СЛИВА', hex: '#a855f7' },
  ];

  // Exact square 7x7 board (49 tiles)
  const gridCols = 7;
  const gridRows = 7;
  const tileSize = Math.min(
    (ctx.width - 28) / gridCols,
    (ctx.height - 148) / gridRows
  );
  const offsetX = (ctx.width - tileSize * gridCols) / 2;
  const offsetY = 104;

  let tiles: number[] = [];
  let targetColorIdx = 0;
  const safeCountsByRound = [13, 10, 7, 5, 4, 3, 2, 1];

  // Sweeping hazard laser bar starting from round 4
  let beamState: 'idle' | 'warn' | 'fire' = 'idle';
  let beamTimer = 1.6;
  let beamHoriz = true;
  let beamCoord = offsetY + tileSize * 2.5;

  let px = ctx.width / 2;
  let py = offsetY + (tileSize * gridRows) / 2;
  const weaponCombat = createWeaponCombat();

  function setupRound() {
    targetColorIdx = Math.floor(Math.random() * palette.length);
    const otherColors = [0, 1, 2, 3, 4].filter((c) => c !== targetColorIdx);
    const total = gridCols * gridRows;
    tiles = Array.from(
      { length: total },
      (_, idx) => otherColors[(idx + Math.floor(Math.random() * otherColors.length)) % otherColors.length]
    );

    const safeTargetCount =
      safeCountsByRound[Math.min(safeCountsByRound.length - 1, round - 1)];

    const indices = Array.from({ length: total }, (_, i) => i);
    for (let i = indices.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [indices[i], indices[j]] = [indices[j], indices[i]];
    }
    for (let k = 0; k < safeTargetCount; k++) {
      tiles[indices[k]] = targetColorIdx;
    }

    phase = 'announce';
    timer = Math.max(1.85, 2.95 - (round - 1) * 0.14);
    if (round >= 4) {
      beamState = 'warn';
      beamTimer = 0.95;
      beamHoriz = round % 2 === 0;
      beamCoord = beamHoriz
        ? offsetY + (Math.floor(Math.random() * gridRows) + 0.5) * tileSize
        : offsetX + (Math.floor(Math.random() * gridCols) + 0.5) * tileSize;
    } else {
      beamState = 'idle';
    }
  }
  setupRound();

  return {
    update(dt, input, g) {
      if (done) return;
      elapsed += dt;
      invuln = Math.max(0, invuln - dt);

      // Dramatic falling-to-abyss death animation when player drops through missing tile!
      if (phase === 'falling') {
        fallDeathTimer = Math.max(0, fallDeathTimer - dt);
        fallRot += dt * 11;
        py += dt * 95;
        if (Math.random() < 0.45) {
          g.particles.spawn(px, py, (Math.random() - 0.5) * 80, -70, '#fda4af', 4, 0.35, 0);
        }
        if (fallDeathTimer <= 0) {
          lives--;
          if (lives <= 0) {
            done = true;
            g.callbacks.onLose(round * 125, 'Плитка провалилась под ногами');
            return;
          }
          invuln = 0.95;
          px = offsetX + (tileSize * gridCols) / 2;
          py = offsetY + (tileSize * gridRows) / 2;
          if (round >= totalRounds) {
            done = true;
            g.callbacks.onWin(1650 + lives * 170);
            return;
          }
          round++;
          setupRound();
        }
        return;
      }

      isMoving = false;
      const move = getMoveAxis(input);
      if (Math.hypot(move.x, move.y) > 0.05) {
        px += move.x * 355 * dt;
        py += move.y * 355 * dt;
        isMoving = true;
      } else if (input.pointerDown) {
        const dx = input.pointerX - px;
        const dy = input.pointerY - py;
        const d = Math.hypot(dx, dy);
        if (d > 4) {
          const step = Math.min(d, 365 * dt);
          px += (dx / d) * step;
          py += (dy / d) * step;
          isMoving = true;
        }
      }
      px = Math.max(
        offsetX + 14,
        Math.min(offsetX + tileSize * gridCols - 14, px)
      );
      py = Math.max(
        offsetY + 14,
        Math.min(offsetY + tileSize * gridRows - 14, py)
      );

      syncCombatAssistants(weaponCombat, g, px, py, dt, [], () => {
        lives = Math.min(3, lives + 1);
      });
      updateWeaponCombat(weaponCombat, dt, g.width, g.height, [], g.particles, g.shake);

      // Sweeping hazard laser during rounds 4..8
      if (round >= 4 && phase === 'announce') {
        beamTimer -= dt;
        if (beamState === 'warn' && beamTimer <= 0) {
          beamState = 'fire';
          beamTimer = 0.55;
          sfx.laser();
        } else if (beamState === 'fire') {
          const x1 = beamHoriz ? offsetX : beamCoord;
          const y1 = beamHoriz ? beamCoord : offsetY;
          const x2 = beamHoriz ? offsetX + tileSize * gridCols : beamCoord;
          const y2 = beamHoriz ? beamCoord : offsetY + tileSize * gridRows;
          if (invuln <= 0 && pointToSegmentDist(px, py, x1, y1, x2, y2) < 16) {
            lives--;
            invuln = 1.0;
            sfx.hit();
            g.shake.add(0.45);
            g.particles.burst(px, py, '#fb7185', 14);
            if (lives <= 0) {
              done = true;
              g.callbacks.onLose(round * 120, 'Луч поймал тебя на плитках');
              return;
            }
          }
          if (beamTimer <= 0) {
            beamState = 'idle';
          }
        }
      }

      timer -= dt;
      if (phase === 'announce' && timer <= 0) {
        phase = 'drop';
        beamState = 'idle';
        timer = 0.9;
        const tc = Math.max(
          0,
          Math.min(gridCols - 1, Math.floor((px - offsetX) / tileSize))
        );
        const tr = Math.max(
          0,
          Math.min(gridRows - 1, Math.floor((py - offsetY) / tileSize))
        );
        const tileColor = tiles[tr * gridCols + tc];
        if (tileColor !== targetColorIdx) {
          phase = 'falling';
          fallDeathTimer = 0.85;
          fallRot = 0;
          sfx.fallScream();
          g.shake.add(0.5);
          g.particles.burst(px, py, '#fb7185', 18);
          return;
        } else {
          sfx.runeSuccess();
          g.particles.burst(px, py, palette[targetColorIdx].hex, 14);
        }
      } else if (phase === 'drop' && timer <= 0) {
        if (round >= totalRounds) {
          done = true;
          g.callbacks.onWin(1650 + lives * 170);
          return;
        }
        round++;
        setupRound();
      }

      g.callbacks.onHudUpdate({
        score: round,
        target: totalRounds,
        progressLabel: `${round}/${totalRounds}`,
        hp: lives,
        maxHp: 3,
        timerText: `${Math.max(0, timer).toFixed(1)}с`,
      });
    },
    render(c, g) {
      // Abyssal stone temple floor & glowing perimeter frame around the 7x7 tile board
      drawCobblestoneFloor(c, g.width, g.height, 0, {
        base: '#190f19',
        tileA: 'rgba(168, 85, 247, 0.05)',
        tileB: 'rgba(0, 0, 0, 0.28)',
        seam: 'rgba(251, 191, 36, 0.08)',
        seedOffset: 13,
      });

      const boardW = tileSize * gridCols;
      const boardH = tileSize * gridRows;
      // Stone pit curb around the tile floor
      c.fillStyle = '#10070e';
      c.strokeStyle = '#926745';
      c.lineWidth = 4;
      c.beginPath();
      c.roundRect(offsetX - 8, offsetY - 8, boardW + 16, boardH + 16, 14);
      c.fill();
      c.stroke();

      // Corner glowing temple braziers & drifting rune motes
      for (const [bx, by] of [
        [28, 30],
        [g.width - 28, 30],
        [28, g.height - 26],
        [g.width - 28, g.height - 26],
      ]) {
        drawBrazier(c, bx, by, elapsed, '#a855f7', 'rgba(168, 85, 247, 0.34)');
      }

      const target = palette[targetColorIdx];
      c.fillStyle = target.hex;
      c.beginPath();
      c.roundRect(g.width / 2 - 140, 44, 280, 42, 14);
      c.fill();
      c.fillStyle = targetColorIdx === 4 ? '#fffbeb' : '#1c1215';
      c.font = '800 14px Manrope, sans-serif';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      const safeLeft =
        safeCountsByRound[Math.min(safeCountsByRound.length - 1, round - 1)];
      c.fillText(
        phase === 'announce'
          ? `ВСТАНЬ НА ${target.name} (${safeLeft} пл.)`
          : phase === 'falling'
          ? 'ПРОВАЛ В БЕЗДНУ'
          : 'ПРОВЕРКА',
        g.width / 2,
        65
      );

      const dropShrink =
        phase === 'drop'
          ? Math.min(1, (0.9 - timer) * 2.6)
          : phase === 'falling'
          ? 1
          : 0;

      for (let r = 0; r < gridRows; r++) {
        for (let col = 0; col < gridCols; col++) {
          const idx = tiles[r * gridCols + col];
          const x = offsetX + col * tileSize;
          const y = offsetY + r * tileSize;
          const cx = x + tileSize / 2;
          const cy = y + tileSize / 2;

          if ((phase === 'drop' || phase === 'falling') && idx !== targetColorIdx) {
            const s = Math.max(0.08, 1 - dropShrink * 0.92);
            const abyssDrop = dropShrink * 22;
            c.fillStyle = 'rgba(12, 6, 10, 0.72)';
            c.beginPath();
            c.roundRect(x + 3, y + 3, tileSize - 6, tileSize - 6, 8);
            c.fill();

            c.save();
            c.globalAlpha = Math.max(0.15, 1 - dropShrink * 0.85);
            c.translate(cx, cy + abyssDrop);
            c.rotate(dropShrink * ((col + r) % 2 === 0 ? 0.35 : -0.35));
            c.scale(s, s);
            c.fillStyle = palette[idx].hex;
            c.beginPath();
            c.roundRect(-(tileSize - 6) / 2, -(tileSize - 6) / 2, tileSize - 6, tileSize - 6, 8);
            c.fill();
            c.restore();
          } else {
            c.fillStyle = palette[idx].hex;
            c.beginPath();
            c.roundRect(x + 3, y + 3, tileSize - 6, tileSize - 6, 10);
            c.fill();
            c.fillStyle = 'rgba(255, 250, 240, 0.18)';
            c.beginPath();
            c.roundRect(x + 5, y + 5, tileSize - 10, 6, 3);
            c.fill();

            if (idx === 0) {
              drawHeartShape(c, cx, cy, 12, 'rgba(255,255,255,0.48)', false);
            } else if (idx === 1) {
              c.strokeStyle = 'rgba(255,255,255,0.48)';
              c.lineWidth = 2.2;
              c.beginPath();
              c.arc(cx, cy, 7, 0, Math.PI * 2);
              c.stroke();
            } else if (idx === 2) {
              c.fillStyle = 'rgba(255,255,255,0.45)';
              c.beginPath();
              c.moveTo(cx, cy - 7.5);
              c.lineTo(cx + 7.5, cy);
              c.lineTo(cx, cy + 7.5);
              c.lineTo(cx - 7.5, cy);
              c.closePath();
              c.fill();
            } else if (idx === 3) {
              drawStarShape(c, cx, cy, 8, 'rgba(255,255,255,0.52)');
            } else {
              c.fillStyle = 'rgba(255,255,255,0.5)';
              c.beginPath();
              c.moveTo(cx, cy - 7.5);
              c.lineTo(cx + 7.5, cy + 6.5);
              c.lineTo(cx - 7.5, cy + 6.5);
              c.closePath();
              c.fill();
            }
          }
        }
      }

      if (beamState === 'warn' || beamState === 'fire') {
        const x1 = beamHoriz ? offsetX : beamCoord;
        const y1 = beamHoriz ? beamCoord : offsetY;
        const x2 = beamHoriz ? offsetX + tileSize * gridCols : beamCoord;
        const y2 = beamHoriz ? beamCoord : offsetY + tileSize * gridRows;
        if (beamState === 'warn') {
          c.strokeStyle = 'rgba(253, 224, 71, 0.72)';
          c.lineWidth = 3;
          c.setLineDash([7, 7]);
          c.beginPath();
          c.moveTo(x1, y1);
          c.lineTo(x2, y2);
          c.stroke();
          c.setLineDash([]);
        } else {
          c.strokeStyle = 'rgba(251, 113, 133, 0.45)';
          c.lineWidth = 18;
          c.beginPath();
          c.moveTo(x1, y1);
          c.lineTo(x2, y2);
          c.stroke();
          c.strokeStyle = '#fef08a';
          c.lineWidth = 5;
          c.stroke();
        }
      }

      if (phase === 'falling') {
        const prog = 1 - fallDeathTimer / 0.85;
        const sc = Math.max(0.12, 1 - prog * 0.88);
        c.save();
        c.globalAlpha = Math.max(0.15, 1 - prog * 0.85);
        c.translate(px, py - 4);
        c.rotate(fallRot);
        c.scale(sc, sc);
        drawHumanoidAvatar(c, 0, 0, 1.0, g.profile, {
          walkPhase: elapsed * 3,
          moving: true,
          hitFlash: true,
        });
        c.restore();
      } else {
        renderWeaponCombat(c, weaponCombat, elapsed);
        drawHumanoidAvatar(c, px, py - 4, 0.96, g.profile, {
          walkPhase: elapsed,
          moving: isMoving,
          hitFlash: invuln > 0 && Math.floor(invuln * 14) % 2 === 0,
        });
      }
    },
  };
}

// 14. RIVER RAPIDS SLALOM (Boat with animated oars, canyon bumper guardrails, NPC boats with speech bubbles that explode mid-river, 5000m, 3 hearts)
export function createRiverRapidsGame(ctx: MiniGameContext): MiniGameInstance {
  const goalDistance = LEVEL_TARGETS.riverRapidsMeters;
  let distance = 0;
  let raftX = ctx.width / 2;
  const raftY = ctx.height - 96;
  let paddleTimer = 0;
  let paddleCd = 0;
  let oarPhase = 0;
  let lives = 3;
  let invuln = 0;
  let elapsed = 0;
  let spawnTimer = 0.55;
  let npcSpawnTimer = 0.6;
  let bonusPoints = 0;
  let done = false;

  const bankW = ctx.width > 600 ? 48 : 28;

  interface Hazard {
    x: number;
    y: number;
    w: number;
    h: number;
    kind: 'rock' | 'log' | 'wheel' | 'whirl' | 'barrier';
    rot: number;
    hp: number;
  }
  const weaponCombat = createWeaponCombat();
  interface RiverStar {
    x: number;
    y: number;
    got: boolean;
  }
  type RiverNpcId = 'dionis' | 'zeus' | 'benzi' | 'depro' | 'omlet' | 'dezelings';
  interface NpcRivalBoat {
    x: number;
    y: number;
    vx: number;
    vy: number;
    avatarId: RiverNpcId;
    quote: string;
    life: number;
    maxLife: number;
    exploding: boolean;
    boomTimer: number;
  }
  interface ExplosionEffect {
    x: number;
    y: number;
    timer: number;
    maxTimer: number;
  }

  const hazards: Hazard[] = [];
  const stars: RiverStar[] = [];
  const npcBoats: NpcRivalBoat[] = [];
  const explosions: ExplosionEffect[] = [];

  const rivalPool: { id: RiverNpcId; quote: string }[] = [
    { id: 'dionis', quote: 'я первый доплыву' },
    { id: 'zeus', quote: 'пороги ерунда' },
    { id: 'benzi', quote: 'не отставай' },
    { id: 'depro', quote: 'быстрее к финишу' },
    { id: 'omlet', quote: 'не догонишь' },
    { id: 'dezelings', quote: 'обойду на повороте' },
  ];
  let rivalIdx = 0;

  function spawnHazardRow() {
    const roll = Math.random();
    const minX = bankW + 30;
    const maxX = ctx.width - bankW - 30;
    if (roll < 0.25) {
      const rx = minX + Math.random() * (maxX - minX);
      hazards.push({ x: rx, y: -40, w: 46, h: 42, kind: 'rock', rot: Math.random() * 2, hp: 2 });
    } else if (roll < 0.5) {
      const lx = minX + 30 + Math.random() * (maxX - minX - 60);
      hazards.push({ x: lx, y: -36, w: 108, h: 24, kind: 'log', rot: 0, hp: 2 });
    } else if (roll < 0.7) {
      const bx = minX + 34 + Math.random() * (maxX - minX - 68);
      hazards.push({ x: bx, y: -36, w: 94, h: 20, kind: 'barrier', rot: 0, hp: 1.5 });
    } else if (roll < 0.86) {
      const wx = minX + 18 + Math.random() * (maxX - minX - 36);
      hazards.push({ x: wx, y: -44, w: 62, h: 62, kind: 'wheel', rot: 0, hp: 3 });
    } else {
      const hx = minX + 20 + Math.random() * (maxX - minX - 40);
      hazards.push({ x: hx, y: -40, w: 68, h: 68, kind: 'whirl', rot: 0, hp: 99 });
    }

    if (Math.random() < 0.55) {
      stars.push({
        x: minX + 14 + Math.random() * (maxX - minX - 28),
        y: -75,
        got: false,
      });
    }
  }

  function spawnNpcBoat() {
    const spec = rivalPool[rivalIdx % rivalPool.length];
    rivalIdx++;
    const x = Math.max(bankW + 48, Math.min(ctx.width - bankW - 48, ctx.width * (0.3 + Math.random() * 0.4)));
    npcBoats.push({
      x,
      y: ctx.height + 34,
      vx: (Math.random() - 0.5) * 44,
      vy: -(68 + Math.random() * 34),
      avatarId: spec.id,
      quote: spec.quote,
      life: 2.8 + Math.random() * 1.4,
      maxLife: 4.2,
      exploding: false,
      boomTimer: 0,
    });
  }

  function drawRowingBoat(
    c: CanvasRenderingContext2D,
    x: number,
    y: number,
    phase: number,
    boost: boolean,
    isNpc: boolean,
    renderOccupant: () => void,
    npcLabel?: string
  ) {
    c.save();
    c.translate(x, y);

    // Animated V-shaped whitewater wake behind stern
    c.strokeStyle = boost ? 'rgba(224, 242, 254, 0.72)' : 'rgba(186, 230, 253, 0.42)';
    c.lineWidth = boost ? 3 : 2;
    const wakePulse = Math.sin(phase * 1.4) * 3;
    for (const side of [-1, 1]) {
      c.beginPath();
      c.moveTo(side * 9, 32);
      c.quadraticCurveTo(side * (20 + wakePulse), 44, side * (28 + wakePulse), 58);
      c.stroke();
    }

    if (boost) {
      c.strokeStyle = '#bae6fd';
      c.lineWidth = 3.5;
      c.beginPath();
      c.ellipse(0, 0, 38, 48, 0, 0, Math.PI * 2);
      c.stroke();
    }

    // Dual Wooden Rowing Oars (Весла) with brass oarlocks
    const sweep = Math.sin(phase) * 0.55;
    for (const side of [-1, 1]) {
      c.save();
      c.translate(side * 19, 2);
      c.rotate(side * (-0.35 + sweep));
      // Splash rings at paddle blades
      c.strokeStyle = 'rgba(224, 242, 254, 0.65)';
      c.lineWidth = 1.6;
      c.beginPath();
      c.arc(side * 25, 14, 5.5, 0, Math.PI * 2);
      c.stroke();
      // Shaft
      c.strokeStyle = '#fde68a';
      c.lineWidth = 3.4;
      c.lineCap = 'round';
      c.beginPath();
      c.moveTo(-side * 6, -2);
      c.lineTo(side * 25, 13);
      c.stroke();
      // Feather paddle blade + stripe
      c.fillStyle = isNpc ? '#f43f5e' : '#f59e0b';
      c.strokeStyle = '#fef3c7';
      c.lineWidth = 1.2;
      c.beginPath();
      c.ellipse(side * 28, 14, 7.5, 4, side * 0.5, 0, Math.PI * 2);
      c.fill();
      c.stroke();
      c.restore();
    }

    // Hull shadow in river
    c.fillStyle = 'rgba(8, 20, 32, 0.42)';
    c.beginPath();
    c.ellipse(4, 6, 26, 38, 0, 0, Math.PI * 2);
    c.fill();

    // Detailed Pointed Expedition Boat Hull + Brass Gunwale Trim
    c.fillStyle = isNpc ? '#7f1d1d' : '#92400e';
    c.strokeStyle = isNpc ? '#fda4af' : '#fbbf24';
    c.lineWidth = 2.8;
    c.beginPath();
    c.moveTo(0, -39);
    c.quadraticCurveTo(26, -15, 22, 28);
    c.quadraticCurveTo(0, 38, -22, 28);
    c.quadraticCurveTo(-26, -15, 0, -39);
    c.closePath();
    c.fill();
    c.stroke();

    // Bow Brass Crest & Inner Plank Deck + Ribs
    c.fillStyle = isNpc ? '#fb7185' : '#fbbf24';
    c.beginPath();
    c.moveTo(0, -38);
    c.lineTo(7, -26);
    c.lineTo(-7, -26);
    c.closePath();
    c.fill();

    c.fillStyle = isNpc ? '#450a0a' : '#5c3322';
    c.beginPath();
    c.ellipse(0, 2, 16, 26, 0, 0, Math.PI * 2);
    c.fill();

    c.strokeStyle = isNpc ? 'rgba(253, 164, 175, 0.28)' : 'rgba(253, 224, 71, 0.28)';
    c.lineWidth = 1.4;
    for (const ry of [-14, -4, 6, 16]) {
      const rw = ry === -4 || ry === 6 ? 14 : 10;
      c.beginPath();
      c.moveTo(-rw, ry);
      c.lineTo(rw, ry);
      c.stroke();
    }

    // Wooden thwart bench behind occupant
    c.fillStyle = isNpc ? '#9f1239' : '#b45309';
    c.beginPath();
    c.roundRect(-16, 10, 32, 6, 2);
    c.fill();

    // Brass oarlocks on hull gunwales
    c.fillStyle = '#fde047';
    c.beginPath();
    c.arc(-20, 2, 2.8, 0, Math.PI * 2);
    c.arc(20, 2, 2.8, 0, Math.PI * 2);
    c.fill();

    // Fluttering Stern Pennant Flag
    const flagWave = Math.sin(phase * 1.3) * 3;
    c.strokeStyle = '#e7e5e4';
    c.lineWidth = 1.8;
    c.beginPath();
    c.moveTo(0, 29);
    c.lineTo(0, 41);
    c.stroke();
    c.fillStyle = isNpc ? '#fb7185' : '#34d399';
    c.beginPath();
    c.moveTo(0, 35);
    c.lineTo(13, 38 + flagWave);
    c.lineTo(0, 41);
    c.closePath();
    c.fill();

    // Character Avatar Sitting Prominently Inside!
    renderOccupant();

    // Hands gripping oars
    c.fillStyle = '#f5d0b5';
    c.strokeStyle = '#7c2d12';
    c.lineWidth = 1;
    c.beginPath();
    c.arc(-13, 3, 3.4, 0, Math.PI * 2);
    c.arc(13, 3, 3.4, 0, Math.PI * 2);
    c.fill();
    c.stroke();

    if (npcLabel) {
      c.fillStyle = 'rgba(28, 12, 16, 0.84)';
      c.strokeStyle = '#fda4af';
      c.lineWidth = 1.2;
      c.beginPath();
      c.roundRect(-34, 42, 68, 15, 5);
      c.fill();
      c.stroke();
      c.fillStyle = '#fff1f2';
      c.font = '800 9.5px Manrope, sans-serif';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText(npcLabel, 0, 49.5);
    }

    c.restore();
  }

  return {
    update(dt, input, g) {
      if (done) return;
      elapsed += dt;
      invuln = Math.max(0, invuln - dt);
      paddleTimer = Math.max(0, paddleTimer - dt);
      paddleCd = Math.max(0, paddleCd - dt);
      oarPhase += dt * (paddleTimer > 0 ? 18 : 7.5);

      if (isActionPressed(input) && paddleCd <= 0) {
        paddleTimer = 0.42;
        paddleCd = 1.05;
        sfx.jump();
        g.particles.burst(raftX, raftY + 24, '#bae6fd', 10);
      }

      const flowSpeed = (225 + Math.min(145, distance * 0.036)) * (paddleTimer > 0 ? 1.58 : 1);
      distance += (flowSpeed * dt) / 1.9;

      const move = getMoveAxis(input);
      if (Math.abs(move.x) > 0.05) {
        raftX += move.x * 305 * dt;
      } else if (input.pointerDown) {
        const diff = input.pointerX - raftX;
        if (Math.abs(diff) > 4) {
          raftX += Math.sign(diff) * Math.min(Math.abs(diff) * 9, 320) * dt;
        }
      }
      raftX = Math.max(bankW + 24, Math.min(g.width - bankW - 24, raftX));

      spawnTimer -= dt;
      if (spawnTimer <= 0) {
        spawnTimer = Math.max(0.46, 0.85 - distance * 0.0001);
        spawnHazardRow();
      }

      // Rival NPC boats spawn every few seconds with clear NPC avatars, talk near their boat, then explode before finishing!
      npcSpawnTimer -= dt;
      if (npcSpawnTimer <= 0 && npcBoats.length < 3 && distance < goalDistance - 280) {
        npcSpawnTimer = 2.8;
        spawnNpcBoat();
      }

      for (let i = npcBoats.length - 1; i >= 0; i--) {
        const nb = npcBoats[i];
        nb.life -= dt;
        nb.x += nb.vx * dt;
        nb.y += nb.vy * dt;
        if (nb.x < bankW + 34 || nb.x > g.width - bankW - 34) nb.vx = -nb.vx;
        if (nb.y < 110) nb.vy = 20;

        if (nb.life <= 0) {
          // Dramatic mid-river explosion so rivals never reach finish!
          sfx.explosion();
          g.shake.add(0.42);
          g.particles.burst(nb.x, nb.y, '#fb923c', 22);
          g.particles.burst(nb.x, nb.y, '#ef4444', 18);
          explosions.push({ x: nb.x, y: nb.y, timer: 0.72, maxTimer: 0.72 });
          npcBoats.splice(i, 1);
        }
      }

      for (let i = explosions.length - 1; i >= 0; i--) {
        explosions[i].timer -= dt;
        explosions[i].y += flowSpeed * 0.35 * dt;
        if (explosions[i].timer <= 0) explosions.splice(i, 1);
      }

      for (let i = stars.length - 1; i >= 0; i--) {
        const st = stars[i];
        st.y += flowSpeed * dt;
        if (!st.got && Math.hypot(st.x - raftX, st.y - raftY) < 30) {
          st.got = true;
          bonusPoints += 75;
          g.callbacks.onStarPickup?.(1);
          sfx.starCollect();
          g.particles.burst(st.x, st.y, '#fde047', 12);
          stars.splice(i, 1);
          continue;
        }
        if (st.y > g.height + 30) stars.splice(i, 1);
      }

      const assistTargets: WeaponTarget[] = hazards
        .filter((hz) => hz.kind !== 'whirl')
        .map((hz, idx) => ({
          id: idx + 1,
          x: hz.x,
          y: hz.y,
          r: Math.max(20, hz.w * 0.4),
          onHit(dmg) {
            hz.hp -= dmg;
          },
        }));

      syncCombatAssistants(weaponCombat, g, raftX, raftY, dt, assistTargets, () => {
        lives = Math.min(3, lives + 1);
      });
      updateWeaponCombat(weaponCombat, dt, g.width, g.height, assistTargets, g.particles, g.shake);

      for (let i = hazards.length - 1; i >= 0; i--) {
        const hz = hazards[i];
        if (hz.kind !== 'whirl' && hz.hp <= 0) {
          sfx.splat();
          g.particles.burst(hz.x, hz.y, '#fbbf24', 10);
          bonusPoints += 30;
          hazards.splice(i, 1);
          continue;
        }
        hz.y += flowSpeed * dt;
        hz.rot += dt * (hz.kind === 'wheel' ? 3.4 : 4.2);

        if (hz.kind === 'whirl') {
          const d = Math.hypot(raftX - hz.x, raftY - hz.y);
          if (d < 95 && d > 4) {
            raftX += ((hz.x - raftX) / d) * 95 * dt;
          }
        }

        if (invuln <= 0 && paddleTimer <= 0) {
          const hit =
            hz.kind === 'log' || hz.kind === 'barrier'
              ? circleRectIntersect(raftX, raftY, 17, hz.x - hz.w / 2, hz.y - hz.h / 2, hz.w, hz.h)
              : Math.hypot(raftX - hz.x, raftY - hz.y) < (hz.kind === 'whirl' ? 28 : 30);
          if (hit) {
            lives--;
            invuln = 1.15;
            sfx.hit();
            g.shake.add(0.45);
            g.particles.burst(raftX, raftY, '#fb7185', 14);
          }
        }

        if (hz.y > g.height + 60) hazards.splice(i, 1);
      }

      if (lives <= 0) {
        done = true;
        g.callbacks.onLose(Math.round(distance) + bonusPoints, 'Лодку перевернуло на порогах');
        return;
      }

      if (distance >= goalDistance) {
        done = true;
        g.callbacks.onWin(1650 + bonusPoints + lives * 160);
        return;
      }

      g.callbacks.onHudUpdate({
        score: Math.round(distance),
        target: goalDistance,
        progressLabel: `${Math.round(distance)}/${goalDistance} м`,
        hp: lives,
        maxHp: 3,
      });
    },
    render(c, g) {
      const riverGrad = c.createLinearGradient(0, 0, 0, g.height);
      riverGrad.addColorStop(0, '#0f3d4c');
      riverGrad.addColorStop(1, '#155e75');
      c.fillStyle = riverGrad;
      c.fillRect(0, 0, g.width, g.height);

      // Animated water current foam streaks
      c.strokeStyle = 'rgba(186, 230, 253, 0.22)';
      c.lineWidth = 2.5;
      for (let i = 0; i < 10; i++) {
        const sx = bankW + 26 + ((i * 39) % (g.width - bankW * 2 - 52));
        const sy = ((i * 74 + elapsed * 240) % (g.height + 80)) - 40;
        c.beginPath();
        c.moveTo(sx, sy);
        c.lineTo(sx, sy + 36);
        c.stroke();
      }

      // Canyon cliff banks + Wooden & Steel Guardrails (ограждения)!
      c.fillStyle = '#5c3322';
      c.fillRect(0, 0, bankW, g.height);
      c.fillRect(g.width - bankW, 0, bankW, g.height);
      c.fillStyle = '#fb923c';
      c.fillRect(bankW - 4, 0, 4, g.height);
      c.fillRect(g.width - bankW, 0, 4, g.height);
      for (let py = ((elapsed * 210) % 64) - 32; py < g.height + 32; py += 64) {
        // Left & right scrolling guardrail posts
        c.fillStyle = '#fde047';
        c.fillRect(bankW - 9, py - 5, 11, 10);
        c.fillRect(g.width - bankW - 2, py - 5, 11, 10);
        c.fillStyle = '#dc2626';
        c.fillRect(bankW - 9, py + 5, 11, 8);
        c.fillRect(g.width - bankW - 2, py + 5, 11, 8);
      }

      for (const st of stars) {
        drawStarShape(c, st.x, st.y, 11, '#fde047', '#f59e0b');
      }

      for (const hz of hazards) {
        c.save();
        c.translate(hz.x, hz.y);
        if (hz.kind === 'rock') {
          c.fillStyle = '#57534e';
          c.strokeStyle = '#d6d3d1';
          c.lineWidth = 2.5;
          c.beginPath();
          c.arc(0, 0, 21, 0, Math.PI * 2);
          c.fill();
          c.stroke();
          c.strokeStyle = 'rgba(224, 242, 254, 0.5)';
          c.beginPath();
          c.arc(0, 0, 26, Math.PI * 0.1, Math.PI * 0.9);
          c.stroke();
        } else if (hz.kind === 'log') {
          c.fillStyle = '#78350f';
          c.strokeStyle = '#d97706';
          c.lineWidth = 2;
          c.beginPath();
          c.roundRect(-hz.w / 2, -hz.h / 2, hz.w, hz.h, 8);
          c.fill();
          c.stroke();
        } else if (hz.kind === 'barrier') {
          // Striped yellow/crimson Floating River Guardrail Barrier (Ограждение)
          c.fillStyle = '#991b1b';
          c.strokeStyle = '#fde047';
          c.lineWidth = 2.2;
          c.beginPath();
          c.roundRect(-hz.w / 2, -hz.h / 2, hz.w, hz.h, 6);
          c.fill();
          c.stroke();
          c.fillStyle = '#fde047';
          for (let bx = -hz.w / 2 + 8; bx < hz.w / 2 - 10; bx += 22) {
            c.fillRect(bx, -hz.h / 2 + 2, 10, hz.h - 4);
          }
          // End buoys
          c.fillStyle = '#fb923c';
          c.beginPath();
          c.arc(-hz.w / 2, 0, 8, 0, Math.PI * 2);
          c.arc(hz.w / 2, 0, 8, 0, Math.PI * 2);
          c.fill();
        } else if (hz.kind === 'wheel') {
          c.rotate(hz.rot);
          c.strokeStyle = '#fbbf24';
          c.lineWidth = 5;
          for (let k = 0; k < 4; k++) {
            c.rotate(Math.PI / 4);
            c.beginPath();
            c.moveTo(-28, 0);
            c.lineTo(28, 0);
            c.stroke();
          }
          c.fillStyle = '#92400e';
          c.beginPath();
          c.arc(0, 0, 10, 0, Math.PI * 2);
          c.fill();
        } else {
          c.rotate(hz.rot);
          c.strokeStyle = 'rgba(125, 211, 252, 0.72)';
          c.lineWidth = 3;
          for (let r = 10; r <= 30; r += 9) {
            c.beginPath();
            c.arc(0, 0, r, 0, Math.PI * 1.45);
            c.stroke();
          }
        }
        c.restore();
      }

      // Rival NPC Boats + Prominent NPC Avatars & Nearby Speech Bubbles
      for (const nb of npcBoats) {
        drawRowingBoat(
          c,
          nb.x,
          nb.y,
          elapsed * 8 + nb.x,
          false,
          true,
          () => {
            drawCharacterAvatarOnCanvas(c, 0, -5, 18, nb.avatarId, {
              ringColor: '#fde047',
              hideLabel: true,
            });
          },
          CHARACTERS[nb.avatarId].name
        );

        // Nearby compact speech bubble right next to NPC boat
        c.save();
        c.font = '800 10.5px Manrope, sans-serif';
        const tw = Math.min(138, c.measureText(nb.quote).width + 16);
        const bx = Math.max(tw / 2 + 8, Math.min(g.width - tw / 2 - 8, nb.x));
        const by = nb.y - 52;
        c.fillStyle = '#fffaf2';
        c.strokeStyle = '#fb7185';
        c.lineWidth = 1.6;
        c.beginPath();
        c.roundRect(bx - tw / 2, by - 12, tw, 22, 8);
        c.fill();
        c.stroke();
        c.fillStyle = '#4c1d24';
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        c.fillText(nb.quote, bx, by - 1);
        c.restore();
      }

      // Multi-stage Fire Explosions where NPC boats blew up
      for (const ex of explosions) {
        const p = 1 - ex.timer / ex.maxTimer;
        c.save();
        c.globalAlpha = Math.max(0, 1 - p);
        c.fillStyle = '#f97316';
        c.beginPath();
        c.arc(ex.x, ex.y, 16 + p * 38, 0, Math.PI * 2);
        c.fill();
        c.fillStyle = '#fde047';
        c.beginPath();
        c.arc(ex.x, ex.y, Math.max(4, (1 - p) * 26), 0, Math.PI * 2);
        c.fill();
        c.strokeStyle = '#fffbeb';
        c.lineWidth = 3;
        c.beginPath();
        c.arc(ex.x, ex.y, 18 + p * 50, 0, Math.PI * 2);
        c.stroke();
        c.restore();
      }

      renderWeaponCombat(c, weaponCombat, elapsed);

      // Player Boat with Rowing Oars
      drawRowingBoat(
        c,
        raftX,
        raftY,
        oarPhase,
        paddleTimer > 0,
        false,
        () => {
          drawPlayerAvatarOnCanvas(c, 0, -5, 18, g.profile, {
            hitFlash: invuln > 0 && Math.floor(invuln * 14) % 2 === 0,
          });
        }
      );
    },
  };
}

// 15. BOSS #2: SKINNY MUZHLAN IN HAREM BEDROOM (940x680 Camera Arena, 400 HP, 8-move dangerous moveset, 2 animated phases, Weapons.ts, 5 hearts)
export function createMuzhlanBossGame(ctx: MiniGameContext): MiniGameInstance {
  const worldW = 940;
  const worldH = 680;
  const bossMaxHp = LEVEL_TARGETS.muzhlanBossMaxHp;
  let bossHp: number = bossMaxHp;
  let phase: 1 | 2 = 1;
  let introTimer = 2.15;
  let introWarnPlayed = false;
  let phaseTransitionTimer = 0;
  let flagRipProgress = 0;
  const maxLives = 7;
  let lives = 7;
  let invuln = 0;
  let hitFlash = 0;
  let elapsed = 0;
  let done = false;

  let px = worldW / 2;
  let py = worldH * 0.78;
  const cam = createCamera(
    worldW,
    worldH,
    ctx.width,
    ctx.height,
    px - ctx.width * 0.5,
    30
  );
  let fireCd = 0;
  const bossShield = createBossShieldState();

  let bx = worldW / 2;
  let by = 172;
  let bossDir = 1;
  let bossAction:
    | 'patrol'
    | 'staff_slam'
    | 'toss_ball'
    | 'throw_razor'
    | 'summon'
    | 'ring_nova'
    | 'perfume_wave'
    | 'pillow_barrage'
    | 'cross_laser' = 'patrol';
  let stateTimer = 1.05;
  let cycleStep = 0;
  let staffRaise = 0;
  let hasRazorInHand = true;
  let laserWarningX = px;
  let perfumeWavesLeft = 0;
  let perfumeWaveTimer = 0;

  // Strict on-boss speech bubble
  const bossQuotes = CHARACTERS.muzhlan.quotes;
  let quoteIdx = 0;
  let activeSpeech = 'зови меня ПАПОЧКА';
  let speechTimer = 0;
  let speechCooldown = 3.2;

  function speakOnBoss(custom?: string) {
    activeSpeech = custom ?? bossQuotes[quoteIdx % bossQuotes.length];
    quoteIdx++;
    speechTimer = 4.5;
    speechCooldown = 6.2;
    sfx.npcSpeak();
  }

  interface StaffOrb {
    x: number;
    y: number;
    vx: number;
    vy: number;
    color?: string;
    unblockable?: boolean;
  }
  interface BouncingBall {
    x: number;
    y: number;
    vx: number;
    vy: number;
    bounces: number;
    reflected: boolean;
    rot: number;
  }
  interface RazorBoomerang {
    x: number;
    y: number;
    vx: number;
    vy: number;
    returning: boolean;
    age: number;
    rot: number;
  }
  interface DaddyMinion {
    x: number;
    y: number;
    hp: number;
    phase: number;
  }
  interface SkyHeartDrop {
    x: number;
    y: number;
    timer: number;
    maxTimer: number;
  }

  const weaponCombat = createWeaponCombat();
  const staffOrbs: StaffOrb[] = [];
  const balls: BouncingBall[] = [];
  const razors: RazorBoomerang[] = [];
  const minions: DaddyMinion[] = [];
  const skyDrops: SkyHeartDrop[] = [];
  const healHearts: { x: number; y: number; life: number }[] = [];
  let healSpawnCd = 11.5;

  function spawnHealHeart(hx?: number, hy?: number) {
    if (healHearts.length >= 2) return;
    healHearts.push({
      x: hx ?? 120 + Math.random() * (worldW - 240),
      y: hy ?? 290 + Math.random() * (worldH - 360),
      life: 14,
    });
  }

  function drawRazorBlade(
    c: CanvasRenderingContext2D,
    x: number,
    y: number,
    rot: number,
    scale = 1
  ) {
    c.save();
    c.translate(x, y);
    c.rotate(rot);
    c.scale(scale, scale);
    c.fillStyle = '#e7e5e4';
    c.strokeStyle = '#78716c';
    c.lineWidth = 1.5;
    c.beginPath();
    c.roundRect(-2, -16, 12, 22, [3, 6, 3, 2]);
    c.fill();
    c.stroke();
    c.fillStyle = '#ffffff';
    c.fillRect(7, -14, 2, 18);
    c.fillStyle = '#9f1239';
    c.beginPath();
    c.roundRect(-8, -4, 7, 20, 3);
    c.fill();
    c.restore();
  }

  function drawSkinnyMuzhlanBoss(
    c: CanvasRenderingContext2D,
    x: number,
    y: number,
    flash: boolean
  ) {
    c.save();
    c.translate(x, y);

    const skin = flash ? '#ffffff' : '#f1bfa0';
    const skinEdge = flash ? '#fde68a' : '#b27456';

    // Thin bony legs & knobby knees
    c.strokeStyle = skinEdge;
    c.fillStyle = skin;
    c.lineWidth = 2;
    for (const side of [-1, 1]) {
      c.beginPath();
      c.roundRect(side * 12 - 4, 28, 8, 30, 4);
      c.fill();
      c.stroke();
      // Knobby knee & small boot
      c.beginPath();
      c.arc(side * 12, 42, 4.5, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = '#3f2e34';
      c.beginPath();
      c.ellipse(side * 13, 59, 8, 4.5, 0, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = skin;
    }

    // Skinny / lanky ribcage torso!
    const chestGrad = c.createLinearGradient(-16, -20, 16, 20);
    chestGrad.addColorStop(0, flash ? '#ffffff' : '#f9d4bd');
    chestGrad.addColorStop(1, flash ? '#fde68a' : '#d89b79');
    c.fillStyle = chestGrad;
    c.strokeStyle = skinEdge;
    c.lineWidth = 2.2;
    c.beginPath();
    c.moveTo(-21, -20);
    c.lineTo(21, -20);
    c.quadraticCurveTo(13, 2, 14, 20);
    c.lineTo(-14, 20);
    c.quadraticCurveTo(-13, 2, -21, -20);
    c.closePath();
    c.fill();
    c.stroke();

    // Visible narrow ribs & thin clavicle
    c.strokeStyle = 'rgba(140, 82, 58, 0.42)';
    c.lineWidth = 1.6;
    for (const ry of [-6, 0, 6]) {
      c.beginPath();
      c.moveTo(-11, ry);
      c.lineTo(-3, ry + 1.5);
      c.moveTo(11, ry);
      c.lineTo(3, ry + 1.5);
      c.stroke();
    }

    // Oversized Loose Pink Briefs (розовые трусы на худощавом теле)!
    c.fillStyle = flash ? '#ffffff' : '#f472b6';
    c.strokeStyle = '#db2777';
    c.lineWidth = 2.2;
    c.beginPath();
    c.moveTo(-22, 14);
    c.quadraticCurveTo(0, 18, 22, 14);
    c.lineTo(19, 32);
    c.lineTo(8, 37);
    c.quadraticCurveTo(0, 39, -8, 37);
    c.lineTo(-19, 32);
    c.closePath();
    c.fill();
    c.stroke();

    c.fillStyle = '#fffaf2';
    c.beginPath();
    c.roundRect(-22, 12, 44, 6, 3);
    c.fill();
    drawHeartShape(c, 0, 25, 8.5, '#fbcfe8', false);

    // Thin Left Arm holding Mystic Wooden/Gold Staff
    c.save();
    c.translate(-22, -14 - staffRaise * 18);
    c.strokeStyle = skin;
    c.lineWidth = 7;
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(0, 0);
    c.lineTo(-14, 14);
    c.stroke();
    c.strokeStyle = '#92400e';
    c.lineWidth = 5;
    c.beginPath();
    c.moveTo(-16, -34);
    c.lineTo(-14, 38);
    c.stroke();
    c.fillStyle = '#fbbf24';
    c.beginPath();
    c.arc(-16, -38, 10, 0, Math.PI * 2);
    c.fill();
    c.strokeStyle = '#fffbeb';
    c.lineWidth = 2;
    c.stroke();
    c.restore();

    // Thin Right Arm holding Razor
    c.save();
    c.translate(22, -12);
    c.strokeStyle = skin;
    c.lineWidth = 7;
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(0, 0);
    c.lineTo(14, 14);
    c.stroke();
    if (hasRazorInHand) {
      drawRazorBlade(c, 22, 4, 0.35, 1);
    }
    c.restore();

    // Muzhlan Avatar Head
    drawCharacterAvatarOnCanvas(c, 0, -36, 24, 'muzhlan', {
      ringColor: phase === 2 ? '#ef4444' : '#fb923c',
      hitFlash: flash,
      angry: phase === 2,
      hideLabel: true,
    });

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
        updateCamera(cam, worldW / 2, 260, dt);
        if (introTimer <= 0) {
          speakOnBoss('зови меня ПАПОЧКА');
        }
        g.callbacks.onHudUpdate({
          score: 0,
          target: bossMaxHp,
          progressLabel: 'БОСС МУЖЛАН',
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
      hitFlash = Math.max(0, hitFlash - dt);
      fireCd = Math.max(0, fireCd - dt);
      staffRaise = Math.max(0, staffRaise - dt * 2.5);
      updateBossShield(bossShield, dt);
      if (isShieldPressed(input) && triggerBossShield(bossShield)) {
        sfx.runeSuccess();
        g.particles.burst(px - cam.x, py - cam.y, '#7dd3fc', 12);
      }

      if (phaseTransitionTimer > 0) {
        phaseTransitionTimer = Math.max(0, phaseTransitionTimer - dt);
        flagRipProgress = Math.min(1, 1 - phaseTransitionTimer / 1.25);
        bx += Math.sin(elapsed * 52) * 3.5;
        staffRaise = 1;
        updateCamera(cam, px, py - 110, dt);
        if (Math.random() < 0.6) {
          g.particles.spawn(
            bx - cam.x + (Math.random() - 0.5) * 65,
            by - cam.y + (Math.random() - 0.5) * 45,
            (Math.random() - 0.5) * 200,
            (Math.random() - 0.5) * 200,
            '#fb923c',
            4.5,
            0.4,
            0
          );
        }
        g.callbacks.onHudUpdate({
          score: bossMaxHp - bossHp,
          target: bossMaxHp,
          progressLabel: 'ФАЗА 2 · ЯРОСТЬ МУЖЛАНА',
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
          const step = Math.min(d, 345 * dt);
          px += (dx / d) * step;
          py += (dy / d) * step;
        }
      }
      px = Math.max(32, Math.min(worldW - 32, px));
      py = Math.max(245, Math.min(worldH - 32, py));
      updateCamera(cam, px, (py * 0.44 + by * 0.56) - 25, dt);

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

      const targets: WeaponTarget[] = [
        {
          id: 1,
          x: bx,
          y: by,
          r: 38,
          isBoss: true,
          onHit(dmg, hx, hy) {
            bossHp = Math.max(0, bossHp - dmg * 3.8);
            hitFlash = 0.12;
            camParticles.burst(hx, hy, '#a16207', 10);
          },
        },
        ...minions.map((m, idx) => ({
          id: 500 + idx,
          x: m.x,
          y: m.y,
          r: 17,
          onHit(dmg: number) {
            m.hp -= dmg * 1.6;
          },
        })),
      ];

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

      // Action fires equipped Shop Weapon!
      if ((isActionPressed(input) || isActionHeld(input)) && fireCd <= 0) {
        let tx = bx;
        let ty = by;
        if (input.pointerJustPressed || input.pointerDown) {
          if (Math.hypot(ptr.x - px, ptr.y - py) > 18) {
            tx = ptr.x;
            ty = ptr.y;
          }
        } else if (minions.length > 0) {
          const nearest = minions.reduce((best, m) =>
            Math.hypot(m.x - px, m.y - py) < Math.hypot(best.x - px, best.y - py)
              ? m
              : best
          );
          if (Math.hypot(nearest.x - px, nearest.y - py) < 220) {
            tx = nearest.x;
            ty = nearest.y;
          }
        }
        const used = fireEquippedWeapon(weaponCombat, g, px, py - 14, tx - px, ty - py, targets, {
          beamLength: 850,
        });
        fireCd = getWeaponFireCooldown(used);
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
          camParticles.burst(hh.x, hh.y, '#4ade80', 14);
          healHearts.splice(i, 1);
          continue;
        }
        if (hh.life <= 0) healHearts.splice(i, 1);
      }

      // Muzhlan 2-Phase AI (8-move ranged & arcane arsenal — eased for mobile)
      stateTimer -= dt;
      if (bossAction === 'patrol') {
        const spd = phase === 1 ? 102 : 140;
        bx += bossDir * spd * dt;
        if (bx < 110) {
          bx = 110;
          bossDir = 1;
        } else if (bx > worldW - 110) {
          bx = worldW - 110;
          bossDir = -1;
        }

        if (stateTimer <= 0) {
          const moveKind = getNextMuzhlanMove(cycleStep);
          cycleStep++;
          if (moveKind === 'staff_slam') {
            bossAction = 'staff_slam';
            stateTimer = phase === 2 ? 0.62 : 0.75;
            staffRaise = 1;
          } else if (moveKind === 'toss_ball') {
            bossAction = 'toss_ball';
            stateTimer = 0.52;
          } else if (moveKind === 'ring_nova') {
            bossAction = 'ring_nova';
            stateTimer = 0.65;
            staffRaise = 1;
          } else if (moveKind === 'perfume_wave') {
            bossAction = 'perfume_wave';
            perfumeWavesLeft = phase === 2 ? 3 : 2;
            perfumeWaveTimer = 0.42;
            stateTimer = phase === 2 ? 1.4 : 1.1;
            staffRaise = 1;
            sfx.bossWarning();
          } else if (moveKind === 'throw_razor' && hasRazorInHand) {
            bossAction = 'throw_razor';
            stateTimer = 0.55;
          } else if (moveKind === 'pillow_barrage') {
            bossAction = 'pillow_barrage';
            stateTimer = 0.6;
            const dropCount = phase === 2 ? 4 : 3;
            for (let d = 0; d < dropCount; d++) {
              skyDrops.push({
                x: d === 0 ? px : 84 + Math.random() * (worldW - 168),
                y: d === 0 ? py : 275 + Math.random() * (worldH - 340),
                timer: 1.35 + d * 0.14,
                maxTimer: 1.35 + d * 0.14,
              });
            }
            sfx.knock();
          } else if (moveKind === 'cross_laser') {
            bossAction = 'cross_laser';
            laserWarningX = px;
            stateTimer = phase === 2 ? 0.85 : 0.98;
            sfx.laser();
          } else {
            bossAction = 'summon';
            stateTimer = 0.58;
          }
        }
      } else if (bossAction === 'staff_slam') {
        staffRaise = 1;
        if (stateTimer <= 0) {
          const count = phase === 1 ? 6 : 8;
          for (let k = 0; k < count; k++) {
            const ang = Math.PI * 0.12 + (k / (count - 1)) * (Math.PI * 0.76);
            staffOrbs.push({
              x: bx - 32,
              y: by - 12,
              vx: Math.cos(ang) * (phase === 2 ? 205 : 185),
              vy: Math.sin(ang) * (phase === 2 ? 205 : 185),
            });
          }
          sfx.laser();
          g.shake.add(0.32);
          camParticles.burst(bx - 32, by + 28, '#fbbf24', 14);
          bossAction = 'patrol';
          stateTimer = phase === 2 ? 1.15 : 1.38;
        }
      } else if (bossAction === 'ring_nova') {
        staffRaise = 1;
        if (stateTimer <= 0) {
          const ringCount = phase === 2 ? 9 : 6;
          for (let k = 0; k < ringCount; k++) {
            const ang = (k / ringCount) * Math.PI * 2 + elapsed;
            staffOrbs.push({
              x: bx,
              y: by,
              vx: Math.cos(ang) * (phase === 2 ? 175 : 155),
              vy: Math.sin(ang) * (phase === 2 ? 175 : 155),
              color: '#f472b6',
            });
          }
          const aimAng = Math.atan2(py - by, px - bx);
          staffOrbs.push({
            x: bx,
            y: by + 10,
            vx: Math.cos(aimAng) * 205,
            vy: Math.sin(aimAng) * 205,
            color: '#fb7185',
          });
          sfx.laser();
          camParticles.burst(bx, by, '#f472b6', 16);
          bossAction = 'patrol';
          stateTimer = phase === 2 ? 1.15 : 1.38;
        }
      } else if (bossAction === 'perfume_wave') {
        staffRaise = 1;
        perfumeWaveTimer -= dt;
        if (perfumeWaveTimer <= 0 && perfumeWavesLeft > 0) {
          perfumeWavesLeft--;
          perfumeWaveTimer = phase === 2 ? 0.44 : 0.5;
          const waveFlip = perfumeWavesLeft % 2 === 0 ? 1 : -1;
          const baseAng = Math.atan2(py - by, px - bx) + waveFlip * 0.1;
          const fanCount = phase === 2 ? 4 : 3;
          for (let f = 0; f < fanCount; f++) {
            const ang = baseAng + (f - (fanCount - 1) / 2) * 0.28;
            staffOrbs.push({
              x: bx + waveFlip * 26,
              y: by + 8,
              vx: Math.cos(ang) * (phase === 2 ? 195 : 170),
              vy: Math.sin(ang) * (phase === 2 ? 195 : 170),
              color: f % 2 === 0 ? '#e879f9' : '#fb7185',
            });
          }
          sfx.throwKnife();
          camParticles.burst(bx, by + 12, '#e879f9', 8);
        }
        if (stateTimer <= 0) {
          bossAction = 'patrol';
          stateTimer = phase === 2 ? 1.15 : 1.35;
        }
      } else if (bossAction === 'pillow_barrage') {
        staffRaise = 1;
        if (stateTimer <= 0) {
          bossAction = 'patrol';
          stateTimer = phase === 2 ? 1.15 : 1.38;
        }
      } else if (bossAction === 'cross_laser') {
        staffRaise = 1;
        if (stateTimer <= 0) {
          const baseAng = Math.atan2(py - by, laserWarningX - bx);
          for (let k = -1; k <= 1; k++) {
            const ang = baseAng + k * 0.2;
            staffOrbs.push({
              x: bx,
              y: by - 16,
              vx: Math.cos(ang) * (phase === 2 ? 245 : 215),
              vy: Math.sin(ang) * (phase === 2 ? 245 : 215),
              color: '#fde047',
              unblockable: true,
            });
          }
          sfx.megaLaser();
          g.shake.add(0.35);
          bossAction = 'patrol';
          stateTimer = phase === 2 ? 1.2 : 1.4;
        }
      } else if (bossAction === 'toss_ball') {
        if (stateTimer <= 0) {
          const baseAng = Math.atan2(py - by, px - bx);
          const offsets = phase === 2 ? [-0.22, 0.22] : [0];
          for (const off of offsets) {
            const ang = baseAng + off;
            balls.push({
              x: bx,
              y: by + 20,
              vx: Math.cos(ang) * 215,
              vy: Math.sin(ang) * 215,
              bounces: 3,
              reflected: false,
              rot: 0,
            });
          }
          sfx.jump();
          bossAction = 'patrol';
          stateTimer = phase === 2 ? 1.15 : 1.35;
        }
      } else if (bossAction === 'throw_razor') {
        if (stateTimer <= 0) {
          hasRazorInHand = false;
          const baseAng = Math.atan2(py - by, px - bx);
          const offsets = phase === 2 ? [-0.22, 0.22] : [0];
          for (const off of offsets) {
            const ang = baseAng + off;
            razors.push({
              x: bx + 32,
              y: by,
              vx: Math.cos(ang) * 265,
              vy: Math.sin(ang) * 265,
              returning: false,
              age: 0,
              rot: 0,
            });
          }
          sfx.slice();
          bossAction = 'patrol';
          stateTimer = phase === 2 ? 1.2 : 1.4;
        }
      } else if (bossAction === 'summon') {
        if (stateTimer <= 0) {
          if (minions.length < 4) {
            const count = phase === 2 ? 2 : 1;
            for (let k = 0; k < count; k++) {
              minions.push({
                x: Math.max(48, Math.min(worldW - 48, bx + (k - 0.5) * 84)),
                y: by + 54,
                hp: phase === 2 ? 2 : 1,
                phase: Math.random() * Math.PI * 2,
              });
            }
            speakOnBoss('зови меня ПАПОЧКА');
          }
          bossAction = 'patrol';
          stateTimer = phase === 2 ? 1.25 : 1.45;
        }
      }

      for (let i = skyDrops.length - 1; i >= 0; i--) {
        const sd = skyDrops[i];
        sd.timer -= dt;
        if (sd.timer <= 0) {
          sfx.explosion();
          g.shake.add(0.32);
          camParticles.burst(sd.x, sd.y, '#f472b6', 16);
          if (invuln <= 0 && Math.hypot(px - sd.x, py - sd.y) < 34) {
            if (!g.tryAbsorbArmorHit?.()) {
              lives--;
              sfx.hit();
            }
            invuln = 1.65;
            camParticles.burst(px, py, '#fb7185', 14);
          }
          skyDrops.splice(i, 1);
        }
      }

      // Unified Shop Weapons Update
      updateWeaponCombat(weaponCombat, dt, worldW, worldH, targets, camParticles, g.shake);
      for (let j = minions.length - 1; j >= 0; j--) {
        if (minions[j].hp <= 0) {
          sfx.splat();
          camParticles.burst(minions[j].x, minions[j].y, '#92400e', 12);
          minions.splice(j, 1);
        }
      }

      // Bouncing Balls (can be reflected back at Muzhlan with activatable Boss Shield!)
      for (let i = balls.length - 1; i >= 0; i--) {
        const bl = balls[i];
        bl.x += bl.vx * dt;
        bl.y += bl.vy * dt;
        bl.rot += dt * 7;

        if (bl.x < 24 || bl.x > worldW - 24) {
          bl.vx = -bl.vx;
          bl.x = Math.max(24, Math.min(worldW - 24, bl.x));
          bl.bounces--;
          sfx.knock();
        }
        if (bl.y < 52 || bl.y > worldH - 24) {
          bl.vy = -bl.vy;
          bl.y = Math.max(52, Math.min(worldH - 24, bl.y));
          bl.bounces--;
          sfx.knock();
        }

        if (
          !bl.reflected &&
          canBossShieldBlock(bossShield, 'ball') &&
          Math.hypot(bl.x - px, bl.y - py) < 48
        ) {
          bl.reflected = true;
          bossShield.blockedCount++;
          const ang = Math.atan2(by - bl.y, bx - bl.x);
          const reflectSpd = isBossShieldParryWindow(bossShield) ? 520 : 440;
          bl.vx = Math.cos(ang) * reflectSpd;
          bl.vy = Math.sin(ang) * reflectSpd;
          sfx.runeSuccess();
          camParticles.burst(bl.x, bl.y, '#fde047', 12);
          continue;
        }

        if (bl.reflected && Math.hypot(bl.x - bx, bl.y - by) < 46) {
          bossHp = Math.max(0, bossHp - 24);
          hitFlash = 0.18;
          sfx.hit();
          g.shake.add(0.45);
          camParticles.burst(bx, by, '#fbbf24', 18);
          balls.splice(i, 1);
          continue;
        }

        if (!bl.reflected && invuln <= 0 && Math.hypot(bl.x - px, bl.y - py) < 22) {
          if (!g.tryAbsorbArmorHit?.()) {
            lives--;
            sfx.hit();
          }
          invuln = 1.65;
          g.shake.add(0.45);
          balls.splice(i, 1);
          continue;
        }

        if (bl.bounces < 0) balls.splice(i, 1);
      }

      // Boomerang Razors (deflected safely by active Boss Shield)
      for (let i = razors.length - 1; i >= 0; i--) {
        const rz = razors[i];
        rz.age += dt;
        rz.rot += dt * 15;
        if (!rz.returning && rz.age > 0.95) {
          rz.returning = true;
        }
        if (rz.returning) {
          const ang = Math.atan2(by - rz.y, bx - rz.x);
          rz.vx += Math.cos(ang) * 720 * dt;
          rz.vy += Math.sin(ang) * 720 * dt;
          if (Math.hypot(rz.x - bx, rz.y - by) < 38) {
            hasRazorInHand = true;
            razors.splice(i, 1);
            continue;
          }
        }
        rz.x += rz.vx * dt;
        rz.y += rz.vy * dt;

        if (canBossShieldBlock(bossShield, 'razor') && Math.hypot(rz.x - px, rz.y - py) < 34) {
          bossShield.blockedCount++;
          sfx.armorBlock();
          camParticles.burst(rz.x, rz.y, '#7dd3fc', 10);
          hasRazorInHand = true;
          razors.splice(i, 1);
          continue;
        }

        if (invuln <= 0 && Math.hypot(rz.x - px, rz.y - py) < 20) {
          if (!g.tryAbsorbArmorHit?.()) {
            lives--;
            sfx.hit();
          }
          invuln = 1.65;
          g.shake.add(0.45);
          camParticles.burst(px, py, '#fb7185', 14);
        }

        if (rz.age > 6) {
          hasRazorInHand = true;
          razors.splice(i, 1);
        }
      }

      // Staff orbs (standard orbs blocked by Shield; cross_laser yellow bolts pierce!)
      for (let i = staffOrbs.length - 1; i >= 0; i--) {
        const o = staffOrbs[i];
        o.x += o.vx * dt;
        o.y += o.vy * dt;
        if (
          !o.unblockable &&
          canBossShieldBlock(bossShield, 'orb') &&
          Math.hypot(o.x - px, o.y - py) < 32
        ) {
          bossShield.blockedCount++;
          sfx.armorBlock();
          camParticles.burst(o.x, o.y, '#7dd3fc', 8);
          staffOrbs.splice(i, 1);
          continue;
        }
        if (invuln <= 0 && Math.hypot(o.x - px, o.y - py) < 17) {
          if (!g.tryAbsorbArmorHit?.()) {
            lives--;
            sfx.hit();
          }
          invuln = 1.65;
          g.shake.add(0.4);
          staffOrbs.splice(i, 1);
          continue;
        }
        if (o.x < -20 || o.x > worldW + 20 || o.y > worldH + 20) {
          staffOrbs.splice(i, 1);
        }
      }

      for (let i = minions.length - 1; i >= 0; i--) {
        const m = minions[i];
        const ang = Math.atan2(py - m.y, px - m.x);
        const spd = phase === 2 ? 78 : 66;
        m.x += Math.cos(ang) * spd * dt;
        m.y += Math.sin(ang) * spd * dt;
        if (invuln <= 0 && Math.hypot(m.x - px, m.y - py) < 22) {
          if (!g.tryAbsorbArmorHit?.()) {
            lives--;
            sfx.hit();
          }
          invuln = 1.65;
          g.shake.add(0.4);
          minions.splice(i, 1);
        }
      }

      // Strictly 2-phase shift at 50% HP (200 HP) with ripping German flags!
      if (bossHp <= 200 && bossHp > 0 && phase === 1) {
        phase = 2;
        phaseTransitionTimer = 1.25;
        flagRipProgress = 0.05;
        sfx.phaseShift();
        sfx.flagRip();
        g.shake.add(0.6);
        camParticles.burst(110, 195, '#ef4444', 18);
        camParticles.burst(worldW - 110, 195, '#facc15', 18);
        spawnHealHeart(worldW * 0.5, worldH * 0.62);
        speakOnBoss('мое солнышко');
      }

      if (bossHp <= 0) {
        done = true;
        g.callbacks.onWin(4200 + lives * 280);
        return;
      }

      if (lives <= 0) {
        done = true;
        g.callbacks.onLose((bossMaxHp - bossHp) * 30, 'Мужлан и его свита победили');
        return;
      }

      g.callbacks.onHudUpdate({
        score: bossMaxHp - bossHp,
        target: bossMaxHp,
        progressLabel: `Мужлан ${Math.round((bossHp / bossMaxHp) * 100)}%`,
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

      // Royal Harem Bedroom with warm velvet floor, crimson carpet & rear canopy bed!
      drawHaremBedroomBackground(c, worldW, worldH, elapsed);

      // Twin German Flags planted left & right of bedroom carpet — rip apart at Phase 2!
      drawGermanFlag(c, 92, 195, 0.96, elapsed * 4.5, flagRipProgress);
      drawGermanFlag(c, worldW - 128, 195, 0.96, elapsed * 4.5 + 1.4, flagRipProgress);

      // Minions with "ПАПОЧКА" speech bubbles strictly above them
      for (const m of minions) {
        c.save();
        c.translate(m.x, m.y);
        c.fillStyle = '#f472b6';
        c.beginPath();
        c.arc(0, 4, 11, 0, Math.PI * 2);
        c.fill();
        c.fillStyle = '#f1bfa0';
        c.beginPath();
        c.arc(0, -4, 9, 0, Math.PI * 2);
        c.fill();
        c.fillStyle = '#3c241d';
        c.beginPath();
        c.arc(-3, -5, 1.5, 0, Math.PI * 2);
        c.arc(3, -5, 1.5, 0, Math.PI * 2);
        c.fill();
        c.fillStyle = '#fffaf2';
        c.strokeStyle = '#f472b6';
        c.lineWidth = 1.5;
        c.beginPath();
        c.roundRect(-30, -32, 60, 16, 6);
        c.fill();
        c.stroke();
        c.fillStyle = '#9f1239';
        c.font = '800 9px Manrope, sans-serif';
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        c.fillText('ПАПОЧКА', 0, -24);
        c.restore();
      }

      // Sky bomb telegraph rings & Carpet dash / laser preview
      for (const sd of skyDrops) {
        const prog = Math.max(0, Math.min(1, 1 - sd.timer / sd.maxTimer));
        c.save();
        c.fillStyle = 'rgba(244, 114, 182, 0.2)';
        c.strokeStyle = '#fb7185';
        c.lineWidth = 2.4;
        c.beginPath();
        c.arc(sd.x, sd.y, 38, 0, Math.PI * 2);
        c.fill();
        c.stroke();
        c.beginPath();
        c.arc(sd.x, sd.y, Math.max(4, 38 * (1 - prog)), 0, Math.PI * 2);
        c.stroke();
        c.restore();
      }
      if (bossAction === 'perfume_wave') {
        c.save();
        c.strokeStyle = 'rgba(232, 121, 249, 0.52)';
        c.lineWidth = 3;
        c.setLineDash([7, 6]);
        c.beginPath();
        c.arc(bx, by + 8, 52 + Math.sin(elapsed * 14) * 6, 0.2, Math.PI - 0.2);
        c.stroke();
        c.restore();
      } else if (bossAction === 'cross_laser') {
        const baseAng = Math.atan2(py - by, laserWarningX - bx);
        c.save();
        c.strokeStyle = 'rgba(253, 224, 71, 0.72)';
        c.lineWidth = 2.5;
        c.setLineDash([7, 7]);
        for (let k = -1; k <= 1; k++) {
          const ang = baseAng + k * 0.2;
          c.beginPath();
          c.moveTo(bx, by - 16);
          c.lineTo(bx + Math.cos(ang) * 700, by - 16 + Math.sin(ang) * 700);
          c.stroke();
        }
        c.restore();
      }

      for (const hh of healHearts) {
        drawHeartShape(c, hh.x, hh.y + Math.sin(elapsed * 5) * 3, 13, '#4ade80');
      }

      // Staff Orbs
      for (const o of staffOrbs) {
        c.fillStyle = o.color ?? '#fb923c';
        c.beginPath();
        c.arc(o.x, o.y, 9, 0, Math.PI * 2);
        c.fill();
        c.fillStyle = '#fef08a';
        c.beginPath();
        c.arc(o.x, o.y, 4, 0, Math.PI * 2);
        c.fill();
      }

      // Bouncing Ball
      for (const bl of balls) {
        c.save();
        c.translate(bl.x, bl.y);
        c.rotate(bl.rot);
        c.fillStyle = bl.reflected ? '#fde047' : '#fffaf2';
        c.beginPath();
        c.arc(0, 0, 15, 0, Math.PI * 2);
        c.fill();
        c.fillStyle = bl.reflected ? '#f59e0b' : '#f472b6';
        c.beginPath();
        c.moveTo(0, 0);
        c.arc(0, 0, 15, 0, Math.PI * 0.65);
        c.closePath();
        c.fill();
        c.beginPath();
        c.moveTo(0, 0);
        c.arc(0, 0, 15, Math.PI, Math.PI * 1.65);
        c.closePath();
        c.fill();
        c.strokeStyle = '#3c241d';
        c.lineWidth = 2;
        c.beginPath();
        c.arc(0, 0, 15, 0, Math.PI * 2);
        c.stroke();
        c.restore();
      }

      for (const rz of razors) {
        drawRazorBlade(c, rz.x, rz.y, rz.rot, 1.15);
      }

      // Equipped Shop Weapon Projectiles / Beams / Explosions
      renderWeaponCombat(c, weaponCombat, elapsed);

      // Skinny Boss Muzhlan in Oversized Pink Briefs
      drawSkinnyMuzhlanBoss(c, bx, by, hitFlash > 0);

      // Phase 2 transition shockwave ring
      if (phaseTransitionTimer > 0) {
        const pProg = 1 - phaseTransitionTimer / 1.25;
        c.save();
        c.strokeStyle = `rgba(251, 146, 60, ${(1 - pProg).toFixed(2)})`;
        c.lineWidth = 6;
        c.beginPath();
        c.arc(bx, by, 40 + pProg * 210, 0, Math.PI * 2);
        c.stroke();
        c.restore();
      }

      // Strict On-Boss Speech Bubble!
      if (speechTimer > 0 && introTimer <= 0) {
        drawBossSpeechBubble(c, bx, by - 46, activeSpeech, worldW, {
          speakerName: 'Мужлан',
          accentColor: '#fb923c',
          alpha: Math.min(1, speechTimer * 2),
        });
      }

      drawHumanoidAvatar(c, px, py, 0.96, g.profile, {
        walkPhase: elapsed,
        moving: true,
        hitFlash: invuln > 0 && Math.floor(invuln * 14) % 2 === 0,
      });

      drawDetailedBossShield(c, px, py, elapsed, bossShield);

      c.restore();

      // Burning Boss Intro Banner (Viewport centered)
      drawBossIntroBanner(
        c,
        g.width,
        g.height,
        introTimer,
        2.15,
        'БОСС',
        'МУЖЛАН · ПОВЕЛИТЕЛЬ ТРУСОВ',
        '#fb923c'
      );
    },
  };
}
