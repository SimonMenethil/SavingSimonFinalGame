import { PETS_BY_ID } from '../../data/weapons';
import { PetId, ShopItemId, WeaponId } from '../../types/game';
import { sfx } from '../../utils/audio';
import { drawPoopShape, drawStarShape } from './art';
import { pointToSegmentDist, isBossCombatLevel } from './helpers';
import { MiniGameContext } from './types';

export interface WeaponProjectile {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  dmg: number;
  kind:
    | 'poop'
    | 'pellet'
    | 'bullet'
    | 'rocket'
    | 'nyan_star'
    | 'flame'
    | 'plasma'
    | 'ice_shard'
    | 'sawblade'
    | 'void_orb'
    | 'turret_bolt'
    | 'pet_bolt';
  life: number;
  maxLife?: number;
  pierce: number;
  hitIds: Set<number>;
  color?: string;
  petVariant?: PetId;
}

export interface WeaponBeam {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  kind: 'nyan' | 'laser' | 'rail' | 'tesla';
  life: number;
  maxLife: number;
  width: number;
}

export interface WeaponExplosion {
  x: number;
  y: number;
  r: number;
  life: number;
  maxLife: number;
  color?: string;
}

export interface DeployedTurret {
  x: number;
  y: number;
  angle: number;
  life: number;
  maxLife: number;
  fireCd: number;
  muzzleFlash: number;
}

export interface WeaponTarget {
  id: number;
  x: number;
  y: number;
  r: number;
  isBoss?: boolean;
  onHit: (dmg: number, hitX: number, hitY: number) => void;
}

export interface WeaponCombatState {
  projectiles: WeaponProjectile[];
  beams: WeaponBeam[];
  explosions: WeaponExplosion[];
  turrets: DeployedTurret[];
  petAngle: number;
  petFireCd: number;
  petX: number;
  petY: number;
  petId: PetId | null;
}

export function createWeaponCombat(): WeaponCombatState {
  return {
    projectiles: [],
    beams: [],
    explosions: [],
    turrets: [],
    petAngle: 0,
    petFireCd: 0.4,
    petX: 0,
    petY: 0,
    petId: null,
  };
}

export function getWeaponFireCooldown(weaponId: WeaponId): number {
  if (weaponId === 'minigun') return 0.085;
  if (weaponId === 'flamethrower') return 0.07;
  if (weaponId === 'frost_blaster') return 0.26;
  if (weaponId === 'saw_launcher') return 0.3;
  if (weaponId === 'tesla_coil') return 0.32;
  if (weaponId === 'shotgun') return 0.34;
  if (weaponId === 'bazooka') return 0.45;
  if (weaponId === 'plasma_cannon') return 0.38;
  if (weaponId === 'crystal_rail') return 0.46;
  if (weaponId === 'void_cannon') return 0.52;
  if (weaponId === 'nyan_beam' || weaponId === 'laser_rifle') return 0.28;
  return 0.24;
}

export function isAutomaticWeapon(weaponId: WeaponId): boolean {
  return (
    weaponId === 'minigun' ||
    weaponId === 'flamethrower' ||
    weaponId === 'laser_rifle' ||
    weaponId === 'nyan_beam'
  );
}

function deliverDamage(target: WeaponTarget, rawDmg: number, hx: number, hy: number) {
  const dmg = target.isBoss ? Math.min(6.2, rawDmg * 0.85) : rawDmg;
  target.onHit(dmg, hx, hy);
}

export function fireEquippedWeapon(
  combat: WeaponCombatState,
  ctx: MiniGameContext,
  originX: number,
  originY: number,
  dirX: number,
  dirY: number,
  targets: WeaponTarget[],
  opts?: { beamLength?: number; speedMult?: number }
): WeaponId {
  const used = ctx.weapon ? ctx.weapon.fireAndConsume() : 'poop_basic';
  if (!used) {
    sfx.knock();
    return ctx.weapon?.activeId ?? 'poop_basic';
  }
  const len = Math.hypot(dirX, dirY) || 1;
  const nx = dirX / len;
  const ny = dirY / len;
  const baseAng = Math.atan2(ny, nx);
  const spdMult = opts?.speedMult ?? 1;

  if (used === 'nyan_beam') {
    const beamLen = opts?.beamLength ?? 820;
    const x2 = originX + nx * beamLen;
    const y2 = originY + ny * beamLen;
    combat.beams.push({
      x1: originX,
      y1: originY,
      x2,
      y2,
      kind: 'nyan',
      life: 0.32,
      maxLife: 0.32,
      width: 24,
    });
    for (const t of targets) {
      if (pointToSegmentDist(t.x, t.y, originX, originY, x2, y2) <= t.r + 18) {
        deliverDamage(t, 4.2, t.x, t.y);
      }
    }
    for (const spread of [-0.14, 0.14]) {
      const a = baseAng + spread;
      combat.projectiles.push({
        x: originX + nx * 16,
        y: originY + ny * 16,
        vx: Math.cos(a) * 480 * spdMult,
        vy: Math.sin(a) * 480 * spdMult,
        r: 9,
        dmg: 1.6,
        kind: 'nyan_star',
        life: 1.5,
        pierce: 0,
        hitIds: new Set(),
      });
    }
    sfx.nyanBeam();
    ctx.shake.trigger(4.5);
    return used;
  }

  if (used === 'laser_rifle') {
    const beamLen = opts?.beamLength ?? 860;
    const x2 = originX + nx * beamLen;
    const y2 = originY + ny * beamLen;
    combat.beams.push({
      x1: originX,
      y1: originY,
      x2,
      y2,
      kind: 'laser',
      life: 0.24,
      maxLife: 0.24,
      width: 14,
    });
    for (const t of targets) {
      if (pointToSegmentDist(t.x, t.y, originX, originY, x2, y2) <= t.r + 12) {
        deliverDamage(t, 3.8, t.x, t.y);
      }
    }
    sfx.laserRifle();
    ctx.shake.trigger(3.5);
    return used;
  }

  if (used === 'crystal_rail') {
    const beamLen = opts?.beamLength ?? 960;
    const x2 = originX + nx * beamLen;
    const y2 = originY + ny * beamLen;
    combat.beams.push({
      x1: originX,
      y1: originY,
      x2,
      y2,
      kind: 'rail',
      life: 0.36,
      maxLife: 0.36,
      width: 28,
    });
    for (const t of targets) {
      if (pointToSegmentDist(t.x, t.y, originX, originY, x2, y2) <= t.r + 22) {
        deliverDamage(t, 6.2, t.x, t.y);
      }
    }
    sfx.railgunShot();
    ctx.shake.trigger(7.0);
    return used;
  }

  if (used === 'shotgun') {
    for (let i = -2; i <= 2; i++) {
      const a = baseAng + i * 0.13;
      const spd = (520 - Math.abs(i) * 20) * spdMult;
      combat.projectiles.push({
        x: originX + Math.cos(a) * 14,
        y: originY + Math.sin(a) * 14,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        r: 6.5,
        dmg: 1.6,
        kind: 'pellet',
        life: 0.9,
        pierce: 0,
        hitIds: new Set(),
      });
    }
    sfx.shotgunBlast();
    ctx.shake.trigger(5.5);
    return used;
  }

  if (used === 'flamethrower') {
    for (let i = 0; i < 2; i++) {
      const a = baseAng + (Math.random() - 0.5) * 0.34;
      const spd = (290 + Math.random() * 110) * spdMult;
      combat.projectiles.push({
        x: originX + Math.cos(a) * 16,
        y: originY + Math.sin(a) * 16,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        r: 12,
        dmg: 1.05,
        kind: 'flame',
        life: 0.58,
        maxLife: 0.58,
        pierce: 2,
        hitIds: new Set(),
      });
    }
    if (Math.random() < 0.4) sfx.flame();
    return used;
  }

  if (used === 'minigun') {
    const jitter = (Math.random() - 0.5) * 0.08;
    const a = baseAng + jitter;
    combat.projectiles.push({
      x: originX + Math.cos(a) * 16,
      y: originY + Math.sin(a) * 16,
      vx: Math.cos(a) * 630 * spdMult,
      vy: Math.sin(a) * 630 * spdMult,
      r: 5.5,
      dmg: 1.35,
      kind: 'bullet',
      life: 1.4,
      pierce: 0,
      hitIds: new Set(),
    });
    sfx.minigunShot();
    return used;
  }

  if (used === 'plasma_cannon') {
    combat.projectiles.push({
      x: originX + nx * 18,
      y: originY + ny * 18,
      vx: nx * 380 * spdMult,
      vy: ny * 380 * spdMult,
      r: 14,
      dmg: 4.8,
      kind: 'plasma',
      life: 2.0,
      pierce: 0,
      hitIds: new Set(),
    });
    sfx.plasmaOrb();
    ctx.shake.trigger(4.5);
    return used;
  }

  if (used === 'frost_blaster') {
    for (const spread of [-0.17, 0, 0.17]) {
      const a = baseAng + spread;
      combat.projectiles.push({
        x: originX + Math.cos(a) * 15,
        y: originY + Math.sin(a) * 15,
        vx: Math.cos(a) * 530 * spdMult,
        vy: Math.sin(a) * 530 * spdMult,
        r: 7.5,
        dmg: 1.85,
        kind: 'ice_shard',
        life: 1.15,
        pierce: 1,
        hitIds: new Set(),
      });
    }
    sfx.frostShot();
    ctx.shake.trigger(3.0);
    return used;
  }

  if (used === 'saw_launcher') {
    combat.projectiles.push({
      x: originX + nx * 18,
      y: originY + ny * 18,
      vx: nx * 490 * spdMult,
      vy: ny * 490 * spdMult,
      r: 13,
      dmg: 3.4,
      kind: 'sawblade',
      life: 1.6,
      pierce: 3,
      hitIds: new Set(),
    });
    sfx.sawShot();
    ctx.shake.trigger(3.6);
    return used;
  }

  if (used === 'tesla_coil') {
    const beamLen = opts?.beamLength ?? 780;
    const endX = originX + nx * beamLen;
    const endY = originY + ny * beamLen;
    const primary = targets
      .filter((t) => pointToSegmentDist(t.x, t.y, originX, originY, endX, endY) <= t.r + 32)
      .sort(
        (a, b) =>
          Math.hypot(a.x - originX, a.y - originY) - Math.hypot(b.x - originX, b.y - originY)
      )[0];

    if (primary) {
      combat.beams.push({
        x1: originX,
        y1: originY,
        x2: primary.x,
        y2: primary.y,
        kind: 'tesla',
        life: 0.24,
        maxLife: 0.24,
        width: 14,
      });
      deliverDamage(primary, 3.6, primary.x, primary.y);

      const chained = targets
        .filter((t) => t.id !== primary.id && Math.hypot(t.x - primary.x, t.y - primary.y) <= 210)
        .sort(
          (a, b) =>
            Math.hypot(a.x - primary.x, a.y - primary.y) -
            Math.hypot(b.x - primary.x, b.y - primary.y)
        )
        .slice(0, 3);
      for (const sec of chained) {
        combat.beams.push({
          x1: primary.x,
          y1: primary.y,
          x2: sec.x,
          y2: sec.y,
          kind: 'tesla',
          life: 0.22,
          maxLife: 0.22,
          width: 10,
        });
        deliverDamage(sec, 2.4, sec.x, sec.y);
      }
    } else {
      combat.beams.push({
        x1: originX,
        y1: originY,
        x2: originX + nx * Math.min(360, beamLen),
        y2: originY + ny * Math.min(360, beamLen),
        kind: 'tesla',
        life: 0.18,
        maxLife: 0.18,
        width: 10,
      });
    }
    sfx.teslaZap();
    ctx.shake.trigger(4.2);
    return used;
  }

  if (used === 'bazooka') {
    combat.projectiles.push({
      x: originX + nx * 18,
      y: originY + ny * 18,
      vx: nx * 365 * spdMult,
      vy: ny * 365 * spdMult,
      r: 12,
      dmg: 5.8,
      kind: 'rocket',
      life: 2.2,
      pierce: 0,
      hitIds: new Set(),
    });
    sfx.bazookaLaunch();
    ctx.shake.trigger(5);
    return used;
  }

  if (used === 'void_cannon') {
    combat.projectiles.push({
      x: originX + nx * 20,
      y: originY + ny * 20,
      vx: nx * 330 * spdMult,
      vy: ny * 330 * spdMult,
      r: 16,
      dmg: 7.4,
      kind: 'void_orb',
      life: 2.3,
      pierce: 0,
      hitIds: new Set(),
    });
    sfx.voidCannon();
    ctx.shake.trigger(6.5);
    return used;
  }

  combat.projectiles.push({
    x: originX + nx * 16,
    y: originY + ny * 16,
    vx: nx * 465 * spdMult,
    vy: ny * 465 * spdMult,
    r: 10.5,
    dmg: 1.25,
    kind: 'poop',
    life: 1.8,
    pierce: 0,
    hitIds: new Set(),
  });
  sfx.poopShot();
  return 'poop_basic';
}

export function triggerMegaBomb(
  combat: WeaponCombatState,
  bx: number,
  by: number,
  targets: WeaponTarget[],
  particles?: MiniGameContext['particles'],
  shake?: MiniGameContext['shake']
) {
  const blastR = 260;
  combat.explosions.push({
    x: bx,
    y: by,
    r: blastR,
    life: 0.55,
    maxLife: 0.55,
    color: '#ef4444',
  });
  sfx.bombExplosion();
  shake?.trigger(14);
  particles?.emit(bx, by, 40, '#f97316', 240, 0.65, 6);
  particles?.emit(bx, by, 24, '#fef08a', 170, 0.5, 4.5);
  for (const t of targets) {
    if (Math.hypot(t.x - bx, t.y - by) <= blastR + t.r) {
      deliverDamage(t, 12.0, t.x, t.y);
    }
  }
}

export function syncCombatAssistants(
  combat: WeaponCombatState,
  ctx: MiniGameContext,
  playerX: number,
  playerY: number,
  dt: number,
  targets: WeaponTarget[],
  onHeal?: () => void
): { itemUsed: ShopItemId | null } {
  // 1. Poll queued item (Bomb / Medkit / Turret)
  const item = ctx.pollUsedItem ? ctx.pollUsedItem() : null;
  if (item === 'bomb') {
    triggerMegaBomb(combat, playerX, playerY, targets, ctx.particles, ctx.shake);
  } else if (item === 'medkit') {
    sfx.heal();
    ctx.particles.emit(playerX, playerY, 18, '#4ade80', 110, 0.55, 4.5);
    onHeal?.();
  } else if (item === 'turret') {
    combat.turrets.push({
      x: playerX,
      y: playerY,
      angle: -Math.PI * 0.5,
      life: 24,
      maxLife: 24,
      fireCd: 0.2,
      muzzleFlash: 0,
    });
    sfx.gearClick();
    ctx.particles.emit(playerX, playerY, 12, '#60a5fa', 90, 0.4, 3.5);
  }

  // 2. Companion Pet orbiting player and firing ONLY during Boss levels
  const bossCombatAllowed = isBossCombatLevel(ctx.level.id);
  combat.petId = bossCombatAllowed ? (ctx.equippedPet ?? null) : null;
  if (!combat.petId) {
    combat.petX = 0;
    combat.petY = 0;
  } else {
    const petMeta = PETS_BY_ID[combat.petId];
    combat.petAngle += dt * 2.35;
    const targetPetX = playerX + Math.cos(combat.petAngle) * 38;
    const targetPetY = playerY + Math.sin(combat.petAngle) * 26 - 14;
    if (combat.petX === 0 && combat.petY === 0) {
      combat.petX = targetPetX;
      combat.petY = targetPetY;
    } else {
      combat.petX += (targetPetX - combat.petX) * Math.min(1, dt * 10);
      combat.petY += (targetPetY - combat.petY) * Math.min(1, dt * 10);
    }
    combat.petFireCd -= dt;
    if (combat.petFireCd <= 0 && targets.length > 0) {
      let best: WeaponTarget | null = null;
      let bestDist = 480;
      for (const t of targets) {
        const d = Math.hypot(t.x - combat.petX, t.y - combat.petY);
        if (d < bestDist) {
          bestDist = d;
          best = t;
        }
      }
      if (best) {
        const ang = Math.atan2(best.y - combat.petY, best.x - combat.petX);
        combat.projectiles.push({
          x: combat.petX,
          y: combat.petY,
          vx: Math.cos(ang) * 470,
          vy: Math.sin(ang) * 470,
          r: 7,
          dmg: petMeta.dmg,
          kind: 'pet_bolt',
          life: 1.5,
          pierce: 0,
          hitIds: new Set(),
          color: petMeta.accentColor,
          petVariant: combat.petId,
        });
        combat.petFireCd = petMeta.fireRateSec;
        sfx.turretShot();
      } else {
        combat.petFireCd = 0.2;
      }
    }
  }

  // 3. Deployed Allied Turrets
  for (let i = combat.turrets.length - 1; i >= 0; i--) {
    const tur = combat.turrets[i];
    tur.life -= dt;
    tur.muzzleFlash = Math.max(0, tur.muzzleFlash - dt);
    if (tur.life <= 0) {
      combat.turrets.splice(i, 1);
      continue;
    }
    tur.fireCd -= dt;
    if (targets.length > 0) {
      let best: WeaponTarget | null = null;
      let bestDist = 480;
      for (const t of targets) {
        const d = Math.hypot(t.x - tur.x, t.y - tur.y);
        if (d < bestDist) {
          bestDist = d;
          best = t;
        }
      }
      if (best) {
        tur.angle = Math.atan2(best.y - tur.y, best.x - tur.x);
        if (tur.fireCd <= 0) {
          combat.projectiles.push({
            x: tur.x + Math.cos(tur.angle) * 16,
            y: tur.y + Math.sin(tur.angle) * 16,
            vx: Math.cos(tur.angle) * 560,
            vy: Math.sin(tur.angle) * 560,
            r: 5.5,
            dmg: 1.65,
            kind: 'turret_bolt',
            life: 1.35,
            pierce: 0,
            hitIds: new Set(),
          });
          tur.fireCd = 0.32;
          tur.muzzleFlash = 0.08;
          sfx.turretShot();
        }
      }
    }
  }

  return { itemUsed: item };
}

export function updateWeaponCombat(
  combat: WeaponCombatState,
  dt: number,
  worldW: number,
  worldH: number,
  targets: WeaponTarget[],
  particles?: MiniGameContext['particles'],
  shake?: MiniGameContext['shake']
): void {
  for (let i = combat.beams.length - 1; i >= 0; i--) {
    combat.beams[i].life -= dt;
    if (combat.beams[i].life <= 0) combat.beams.splice(i, 1);
  }

  for (let i = combat.explosions.length - 1; i >= 0; i--) {
    combat.explosions[i].life -= dt;
    if (combat.explosions[i].life <= 0) combat.explosions.splice(i, 1);
  }

  for (let i = combat.projectiles.length - 1; i >= 0; i--) {
    const p = combat.projectiles[i];
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.life -= dt;

    if (p.kind === 'rocket' && Math.random() < 0.55 && particles) {
      particles.emit(p.x, p.y, 1, '#94a3b8', 35, 0.35, 3);
    }
    if (p.kind === 'plasma' && Math.random() < 0.45 && particles) {
      particles.emit(p.x, p.y, 1, '#22d3ee', 45, 0.28, 3.2);
    }
    if (p.kind === 'ice_shard' && Math.random() < 0.45 && particles) {
      particles.emit(p.x, p.y, 1, '#bae6fd', 40, 0.24, 2.8);
    }
    if (p.kind === 'void_orb' && Math.random() < 0.6 && particles) {
      particles.emit(p.x, p.y, 1, '#818cf8', 50, 0.32, 3.8);
    }

    if (
      p.life <= 0 ||
      p.x < -40 ||
      p.x > worldW + 40 ||
      p.y < -40 ||
      p.y > worldH + 40
    ) {
      if ((p.kind === 'rocket' || p.kind === 'plasma' || p.kind === 'void_orb') && p.life <= 0) {
        triggerBlast(
          combat,
          p.x,
          p.y,
          p.dmg,
          p.kind === 'void_orb' ? 118 : p.kind === 'plasma' ? 88 : 76,
          p.kind === 'void_orb' ? '#818cf8' : p.kind === 'plasma' ? '#22d3ee' : undefined,
          targets,
          particles,
          shake
        );
      }
      combat.projectiles.splice(i, 1);
      continue;
    }

    let consumed = false;
    for (const t of targets) {
      if (p.hitIds.has(t.id)) continue;
      if (Math.hypot(p.x - t.x, p.y - t.y) <= p.r + t.r) {
        p.hitIds.add(t.id);
        if (p.kind === 'rocket' || p.kind === 'plasma' || p.kind === 'void_orb') {
          triggerBlast(
            combat,
            p.x,
            p.y,
            p.dmg,
            p.kind === 'void_orb' ? 118 : p.kind === 'plasma' ? 88 : 76,
            p.kind === 'void_orb' ? '#818cf8' : p.kind === 'plasma' ? '#22d3ee' : undefined,
            targets,
            particles,
            shake
          );
          consumed = true;
          break;
        }
        deliverDamage(t, p.dmg, p.x, p.y);
        if (p.kind === 'poop') {
          sfx.splat();
        }
        if (p.pierce > 0) {
          p.pierce--;
        } else {
          consumed = true;
          break;
        }
      }
    }
    if (consumed) {
      combat.projectiles.splice(i, 1);
    }
  }
}

function triggerBlast(
  combat: WeaponCombatState,
  bx: number,
  by: number,
  dmg: number,
  blastR: number,
  color: string | undefined,
  targets: WeaponTarget[],
  particles?: MiniGameContext['particles'],
  shake?: MiniGameContext['shake']
) {
  combat.explosions.push({ x: bx, y: by, r: blastR, life: 0.38, maxLife: 0.38, color });
  sfx.explosion();
  shake?.trigger(8.5);
  particles?.emit(bx, by, 22, color ?? '#fb923c', 180, 0.5, 5);
  particles?.emit(bx, by, 12, '#fde047', 120, 0.4, 4);
  for (const t of targets) {
    if (Math.hypot(t.x - bx, t.y - by) <= blastR + t.r * 0.6) {
      deliverDamage(t, dmg, bx, by);
    }
  }
}

export function renderWeaponCombat(
  c: CanvasRenderingContext2D,
  combat: WeaponCombatState,
  time = 0
): void {
  // 0. Deployed Allied Turrets
  for (const tur of combat.turrets) {
    c.save();
    c.translate(tur.x, tur.y);
    // Tripod base
    c.fillStyle = '#1e293b';
    c.strokeStyle = '#60a5fa';
    c.lineWidth = 2;
    c.beginPath();
    c.arc(0, 0, 14, 0, Math.PI * 2);
    c.fill();
    c.stroke();

    // Remaining duration arc
    const ratio = Math.max(0, tur.life / tur.maxLife);
    c.strokeStyle = '#38bdf8';
    c.lineWidth = 2.5;
    c.beginPath();
    c.arc(0, 0, 17, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * ratio);
    c.stroke();

    c.rotate(tur.angle);
    c.fillStyle = '#94a3b8';
    c.fillRect(0, -4, 18, 8);
    c.fillStyle = '#3b82f6';
    c.beginPath();
    c.arc(0, 0, 8, 0, Math.PI * 2);
    c.fill();
    if (tur.muzzleFlash > 0) {
      c.fillStyle = '#fef08a';
      c.beginPath();
      c.arc(21, 0, 6, 0, Math.PI * 2);
      c.fill();
    }
    c.restore();
  }

  // 0.5. Cute Companion Pet (Boss Battles Only)
  if (combat.petId && (combat.petX !== 0 || combat.petY !== 0)) {
    const bob = Math.sin(time * 6.5) * 3;
    const blink = Math.sin(time * 2.2 + 0.9) > 0.965;
    c.save();
    c.translate(combat.petX, combat.petY + bob);

    // Soft pastel aura glow + tiny shadow
    const auraColor =
      combat.petId === 'pet_cat'
        ? 'rgba(244, 114, 182, 0.26)'
        : combat.petId === 'pet_owl'
        ? 'rgba(56, 189, 248, 0.26)'
        : 'rgba(251, 146, 60, 0.26)';
    const aura = c.createRadialGradient(0, 0, 4, 0, 0, 23);
    aura.addColorStop(0, auraColor);
    aura.addColorStop(1, 'transparent');
    c.fillStyle = aura;
    c.beginPath();
    c.arc(0, 0, 23, 0, Math.PI * 2);
    c.fill();

    c.fillStyle = 'rgba(0, 0, 0, 0.22)';
    c.beginPath();
    c.ellipse(0, 15 - bob * 0.4, 10, 3.2, 0, 0, Math.PI * 2);
    c.fill();

    if (combat.petId === 'pet_cat') {
      // Swaying fluffy kitty tail
      const tailWag = Math.sin(time * 7) * 4;
      c.strokeStyle = '#f472b6';
      c.lineWidth = 4.2;
      c.lineCap = 'round';
      c.beginPath();
      c.moveTo(8, 7);
      c.quadraticCurveTo(17, 2 + tailWag, 15, -7 + tailWag * 0.6);
      c.stroke();
      c.strokeStyle = '#fff1f2';
      c.lineWidth = 2;
      c.beginPath();
      c.arc(15, -7 + tailWag * 0.6, 1.5, 0, Math.PI * 2);
      c.stroke();

      // Cute kitty ears with pastel pink inner triangles
      for (const side of [-1, 1]) {
        c.fillStyle = '#fbcfe8';
        c.strokeStyle = '#9d174d';
        c.lineWidth = 1.5;
        c.beginPath();
        c.moveTo(side * 4, -7);
        c.lineTo(side * 12, -16);
        c.lineTo(side * 10, -3);
        c.closePath();
        c.fill();
        c.stroke();

        c.fillStyle = '#fb7185';
        c.beginPath();
        c.moveTo(side * 5.6, -7.5);
        c.lineTo(side * 10.3, -13.5);
        c.lineTo(side * 9.2, -5);
        c.closePath();
        c.fill();
      }

      // Chubby round body & head
      const bodyGrad = c.createRadialGradient(-3, -4, 2, 0, 2, 13);
      bodyGrad.addColorStop(0, '#fff1f2');
      bodyGrad.addColorStop(0.65, '#fbcfe8');
      bodyGrad.addColorStop(1, '#f472b6');
      c.fillStyle = bodyGrad;
      c.strokeStyle = '#9d174d';
      c.lineWidth = 1.6;
      c.beginPath();
      c.ellipse(0, 5.5, 9, 7.5, 0, 0, Math.PI * 2);
      c.fill();
      c.stroke();

      c.beginPath();
      c.ellipse(0, -2, 11.5, 9.5, 0, 0, Math.PI * 2);
      c.fill();
      c.stroke();

      // Pink collar + shiny golden bell
      c.strokeStyle = '#ec4899';
      c.lineWidth = 2.4;
      c.beginPath();
      c.arc(0, 4.5, 6.8, 0.25, Math.PI - 0.25);
      c.stroke();
      c.fillStyle = '#fde047';
      c.strokeStyle = '#b45309';
      c.lineWidth = 1;
      c.beginPath();
      c.arc(0, 7.2, 2.5, 0, Math.PI * 2);
      c.fill();
      c.stroke();

      // Tiny paws
      c.fillStyle = '#fff1f2';
      c.beginPath();
      c.ellipse(-4.5, 11.5, 2.8, 2.1, 0, 0, Math.PI * 2);
      c.ellipse(4.5, 11.5, 2.8, 2.1, 0, 0, Math.PI * 2);
      c.fill();

      // Rosy blush cheeks
      c.fillStyle = 'rgba(251, 113, 133, 0.65)';
      c.beginPath();
      c.ellipse(-6.5, 0.5, 2.6, 1.5, 0, 0, Math.PI * 2);
      c.ellipse(6.5, 0.5, 2.6, 1.5, 0, 0, Math.PI * 2);
      c.fill();

      // Big sparkly eyes or sweet happy blink
      if (blink) {
        c.strokeStyle = '#3b0764';
        c.lineWidth = 1.7;
        c.lineCap = 'round';
        c.beginPath();
        c.arc(-4.2, -1.8, 2.2, Math.PI * 1.15, Math.PI * 1.85);
        c.stroke();
        c.beginPath();
        c.arc(4.2, -1.8, 2.2, Math.PI * 1.15, Math.PI * 1.85);
        c.stroke();
      } else {
        for (const ex of [-4.2, 4.2]) {
          c.fillStyle = '#1e1b4b';
          c.beginPath();
          c.ellipse(ex, -2.2, 2.3, 2.7, 0, 0, Math.PI * 2);
          c.fill();
          c.fillStyle = '#ffffff';
          c.beginPath();
          c.arc(ex - 0.7, -3.1, 0.95, 0, Math.PI * 2);
          c.arc(ex + 0.6, -1.3, 0.45, 0, Math.PI * 2);
          c.fill();
        }
      }

      // Cute kitty nose & ":3" smile
      c.fillStyle = '#fb7185';
      c.beginPath();
      c.arc(0, 0, 1.2, 0, Math.PI * 2);
      c.fill();
      c.strokeStyle = '#831843';
      c.lineWidth = 1.1;
      c.beginPath();
      c.arc(-1.4, 1.4, 1.4, 0, Math.PI);
      c.arc(1.4, 1.4, 1.4, 0, Math.PI);
      c.stroke();
    } else if (combat.petId === 'pet_owl') {
      const flap = Math.sin(time * 13) * 4.5;

      // Tiny orange owl feet
      c.fillStyle = '#f59e0b';
      c.beginPath();
      c.ellipse(-4, 11.5, 2.6, 1.6, 0, 0, Math.PI * 2);
      c.ellipse(4, 11.5, 2.6, 1.6, 0, 0, Math.PI * 2);
      c.fill();

      // Flapping sky-blue feathered wings
      for (const side of [-1, 1]) {
        c.fillStyle = '#0284c7';
        c.strokeStyle = '#0c4a6e';
        c.lineWidth = 1.3;
        c.beginPath();
        c.ellipse(side * 11, 2 + flap * 0.4, 4.8, 7.2, side * (0.45 - flap * 0.06), 0, Math.PI * 2);
        c.fill();
        c.stroke();
      }

      // Cute fluffy ear tufts
      for (const side of [-1, 1]) {
        c.fillStyle = '#38bdf8';
        c.strokeStyle = '#0c4a6e';
        c.lineWidth = 1.4;
        c.beginPath();
        c.moveTo(side * 4, -9);
        c.lineTo(side * 11, -15);
        c.lineTo(side * 9, -6);
        c.closePath();
        c.fill();
        c.stroke();
      }

      // Plump pastel sky-blue body
      const owlGrad = c.createRadialGradient(-3, -4, 2, 0, 0, 13);
      owlGrad.addColorStop(0, '#bae6fd');
      owlGrad.addColorStop(0.7, '#38bdf8');
      owlGrad.addColorStop(1, '#0284c7');
      c.fillStyle = owlGrad;
      c.strokeStyle = '#0c4a6e';
      c.lineWidth = 1.6;
      c.beginPath();
      c.ellipse(0, 0, 11.5, 11, 0, 0, Math.PI * 2);
      c.fill();
      c.stroke();

      // Cream belly & scalloped feather dots
      c.fillStyle = '#fffbeb';
      c.beginPath();
      c.ellipse(0, 5.5, 7.2, 5.2, 0, 0, Math.PI * 2);
      c.fill();
      c.strokeStyle = '#bae6fd';
      c.lineWidth = 1.2;
      c.beginPath();
      c.arc(-2.5, 4.5, 1.8, 0, Math.PI);
      c.arc(2.5, 4.5, 1.8, 0, Math.PI);
      c.stroke();

      // Big facial eye discs + rosy cheeks
      c.fillStyle = '#f0f9ff';
      c.beginPath();
      c.arc(-4.2, -2, 4.3, 0, Math.PI * 2);
      c.arc(4.2, -2, 4.3, 0, Math.PI * 2);
      c.fill();

      c.fillStyle = 'rgba(251, 113, 133, 0.58)';
      c.beginPath();
      c.ellipse(-6.8, 1.5, 2.2, 1.3, 0, 0, Math.PI * 2);
      c.ellipse(6.8, 1.5, 2.2, 1.3, 0, 0, Math.PI * 2);
      c.fill();

      if (blink) {
        c.strokeStyle = '#0f172a';
        c.lineWidth = 1.6;
        c.beginPath();
        c.arc(-4.2, -1.6, 2.1, Math.PI * 1.1, Math.PI * 1.9);
        c.stroke();
        c.beginPath();
        c.arc(4.2, -1.6, 2.1, Math.PI * 1.1, Math.PI * 1.9);
        c.stroke();
      } else {
        for (const ex of [-4.2, 4.2]) {
          c.fillStyle = '#0f172a';
          c.beginPath();
          c.arc(ex, -2, 2.2, 0, Math.PI * 2);
          c.fill();
          c.fillStyle = '#ffffff';
          c.beginPath();
          c.arc(ex - 0.7, -2.8, 0.9, 0, Math.PI * 2);
          c.arc(ex + 0.6, -1.2, 0.4, 0, Math.PI * 2);
          c.fill();
        }
      }

      // Tiny golden heart beak
      c.fillStyle = '#fbbf24';
      c.strokeStyle = '#b45309';
      c.lineWidth = 1;
      c.beginPath();
      c.moveTo(0, 2.6);
      c.lineTo(-2.4, -0.4);
      c.lineTo(2.4, -0.4);
      c.closePath();
      c.fill();
      c.stroke();
    } else {
      // pet_dragon — Super cute chibi baby dragon
      const flap = Math.sin(time * 14) * 5;
      const tailWag = Math.sin(time * 8) * 3.5;

      // Cute dragon tail with tiny heart tip
      c.strokeStyle = '#ea580c';
      c.lineWidth = 4;
      c.lineCap = 'round';
      c.beginPath();
      c.moveTo(8, 7);
      c.quadraticCurveTo(17, 5 + tailWag, 16, -2 + tailWag * 0.7);
      c.stroke();
      c.fillStyle = '#fde047';
      c.beginPath();
      c.arc(16, -2 + tailWag * 0.7, 2.4, 0, Math.PI * 2);
      c.fill();

      // Translucent shimmering dragon wings
      for (const side of [-1, 1]) {
        c.fillStyle = 'rgba(253, 186, 116, 0.9)';
        c.strokeStyle = '#9a3412';
        c.lineWidth = 1.3;
        c.beginPath();
        c.moveTo(side * 5, -1);
        c.quadraticCurveTo(side * 18, -12 + flap, side * 16, 3 + flap * 0.4);
        c.lineTo(side * 9, 5);
        c.closePath();
        c.fill();
        c.stroke();
      }

      // Tiny ivory horns
      for (const side of [-1, 1]) {
        c.fillStyle = '#fffbeb';
        c.strokeStyle = '#b45309';
        c.lineWidth = 1.2;
        c.beginPath();
        c.moveTo(side * 4, -8);
        c.quadraticCurveTo(side * 8, -16, side * 10, -14);
        c.lineTo(side * 8, -6);
        c.closePath();
        c.fill();
        c.stroke();
      }

      // Plump peach-orange chibi head & belly
      const drgGrad = c.createRadialGradient(-3, -4, 2, 0, 1, 13);
      drgGrad.addColorStop(0, '#fed7aa');
      drgGrad.addColorStop(0.65, '#fb923c');
      drgGrad.addColorStop(1, '#ea580c');
      c.fillStyle = drgGrad;
      c.strokeStyle = '#7c2d12';
      c.lineWidth = 1.6;
      c.beginPath();
      c.ellipse(0, 5.5, 9, 7, 0, 0, Math.PI * 2);
      c.fill();
      c.stroke();

      c.fillStyle = '#fef3c7';
      c.beginPath();
      c.ellipse(0, 6.2, 5.4, 4.6, 0, 0, Math.PI * 2);
      c.fill();

      c.fillStyle = drgGrad;
      c.beginPath();
      c.ellipse(0, -2, 11.2, 9.2, 0, 0, Math.PI * 2);
      c.fill();
      c.stroke();

      // Tiny stubby legs
      c.fillStyle = '#fed7aa';
      c.beginPath();
      c.ellipse(-4.5, 11.5, 2.8, 1.9, 0, 0, Math.PI * 2);
      c.ellipse(4.5, 11.5, 2.8, 1.9, 0, 0, Math.PI * 2);
      c.fill();

      // Rosy blush cheeks
      c.fillStyle = 'rgba(244, 63, 94, 0.56)';
      c.beginPath();
      c.ellipse(-6.5, 0.5, 2.5, 1.4, 0, 0, Math.PI * 2);
      c.ellipse(6.5, 0.5, 2.5, 1.4, 0, 0, Math.PI * 2);
      c.fill();

      // Big expressive kawaii dragon eyes
      if (blink) {
        c.strokeStyle = '#431407';
        c.lineWidth = 1.7;
        c.beginPath();
        c.arc(-4.1, -1.8, 2.1, Math.PI * 1.15, Math.PI * 1.85);
        c.stroke();
        c.beginPath();
        c.arc(4.1, -1.8, 2.1, Math.PI * 1.15, Math.PI * 1.85);
        c.stroke();
      } else {
        for (const ex of [-4.1, 4.1]) {
          c.fillStyle = '#431407';
          c.beginPath();
          c.ellipse(ex, -2.2, 2.3, 2.6, 0, 0, Math.PI * 2);
          c.fill();
          c.fillStyle = '#fef08a';
          c.beginPath();
          c.arc(ex, -1.6, 1.2, 0, Math.PI * 2);
          c.fill();
          c.fillStyle = '#ffffff';
          c.beginPath();
          c.arc(ex - 0.7, -3.1, 0.95, 0, Math.PI * 2);
          c.fill();
        }
      }

      // Cute dragon smile
      c.strokeStyle = '#7c2d12';
      c.lineWidth = 1.2;
      c.beginPath();
      c.arc(0, 0.4, 2.4, 0.15, Math.PI - 0.15);
      c.stroke();
    }
    c.restore();
  }

  // 1. Beams (Nyan Rainbow + Crimson Plasma Laser + Crystal Railgun)
  for (const b of combat.beams) {
    const alpha = Math.max(0, b.life / b.maxLife);
    c.save();
    c.globalAlpha = alpha;
    const dx = b.x2 - b.x1;
    const dy = b.y2 - b.y1;
    const len = Math.hypot(dx, dy) || 1;
    const ang = Math.atan2(dy, dx);
    c.translate(b.x1, b.y1);
    c.rotate(ang);

    if (b.kind === 'nyan') {
      const stripes = ['#ef4444', '#f97316', '#facc15', '#22c55e', '#38bdf8', '#c084fc'];
      const sh = b.width / stripes.length;
      for (let s = 0; s < stripes.length; s++) {
        c.fillStyle = stripes[s];
        c.fillRect(0, -b.width * 0.5 + s * sh, len, sh + 0.5);
      }
      for (let sx = 32; sx < len; sx += 58) {
        const sy = Math.sin(sx * 0.1 + time * 18) * 14;
        drawStarShape(c, sx, sy, 6, '#fffbeb');
      }
    } else if (b.kind === 'rail') {
      c.fillStyle = 'rgba(168, 85, 247, 0.34)';
      c.fillRect(0, -b.width * 0.8, len, b.width * 1.6);
      c.fillStyle = '#c084fc';
      c.fillRect(0, -b.width * 0.42, len, b.width * 0.84);
      c.fillStyle = '#faf5ff';
      c.fillRect(0, -b.width * 0.16, len, b.width * 0.32);
    } else if (b.kind === 'tesla') {
      c.strokeStyle = 'rgba(250, 204, 21, 0.5)';
      c.lineWidth = b.width * 0.9;
      c.lineCap = 'round';
      c.beginPath();
      c.moveTo(0, 0);
      const segs = Math.max(4, Math.floor(len / 28));
      for (let s = 1; s < segs; s++) {
        const jx = (s / segs) * len;
        const jy = Math.sin(time * 45 + s * 2.7) * 9;
        c.lineTo(jx, jy);
      }
      c.lineTo(len, 0);
      c.stroke();
      c.strokeStyle = '#fef9c3';
      c.lineWidth = Math.max(2.5, b.width * 0.28);
      c.stroke();
    } else {
      c.fillStyle = 'rgba(239, 68, 68, 0.32)';
      c.fillRect(0, -b.width * 0.9, len, b.width * 1.8);
      c.fillStyle = '#fb7185';
      c.fillRect(0, -b.width * 0.42, len, b.width * 0.84);
      c.fillStyle = '#fff1f2';
      c.fillRect(0, -b.width * 0.18, len, b.width * 0.36);
    }
    c.restore();
  }

  // 2. Projectiles
  for (const p of combat.projectiles) {
    if (p.kind === 'poop') {
      drawPoopShape(c, p.x, p.y, p.r);
    } else if (p.kind === 'nyan_star') {
      drawStarShape(c, p.x, p.y, p.r, '#fde047', '#ec4899');
    } else if (p.kind === 'flame') {
      const t = 1 - p.life / (p.maxLife ?? 0.58);
      const rad = p.r * (0.7 + t * 0.9);
      c.save();
      c.globalAlpha = Math.max(0.15, 1 - t * 0.85);
      const fg = c.createRadialGradient(p.x, p.y, 1, p.x, p.y, rad);
      fg.addColorStop(0, '#fef08a');
      fg.addColorStop(0.45, '#f97316');
      fg.addColorStop(1, 'rgba(220, 38, 38, 0)');
      c.fillStyle = fg;
      c.beginPath();
      c.arc(p.x, p.y, rad, 0, Math.PI * 2);
      c.fill();
      c.restore();
    } else if (p.kind === 'plasma') {
      c.save();
      const pg = c.createRadialGradient(p.x, p.y, 2, p.x, p.y, p.r + 5);
      pg.addColorStop(0, '#ecfeff');
      pg.addColorStop(0.4, '#22d3ee');
      pg.addColorStop(1, 'rgba(6, 182, 212, 0)');
      c.fillStyle = pg;
      c.beginPath();
      c.arc(p.x, p.y, p.r + 5, 0, Math.PI * 2);
      c.fill();
      c.restore();
    } else if (p.kind === 'pet_bolt') {
      c.save();
      c.translate(p.x, p.y);
      if (p.petVariant === 'pet_cat') {
        // Pastel pink heart sparkle bolt
        c.rotate(time * 7);
        const s = 5.5;
        c.fillStyle = '#f472b6';
        c.strokeStyle = '#fff1f2';
        c.lineWidth = 1.4;
        c.beginPath();
        c.moveTo(0, s * 0.45);
        c.bezierCurveTo(-s * 1.1, -s * 0.4, -s * 0.55, -s * 1.15, 0, -s * 0.35);
        c.bezierCurveTo(s * 0.55, -s * 1.15, s * 1.1, -s * 0.4, 0, s * 0.45);
        c.closePath();
        c.fill();
        c.stroke();
      } else if (p.petVariant === 'pet_owl') {
        // Glowing sky-blue star-feather
        drawStarShape(c, 0, 0, p.r, '#7dd3fc', '#0284c7');
      } else if (p.petVariant === 'pet_dragon') {
        // Warm golden-peach chibi fire ember
        const fg = c.createRadialGradient(0, 0, 1, 0, 0, p.r + 3);
        fg.addColorStop(0, '#fef9c3');
        fg.addColorStop(0.55, '#fb923c');
        fg.addColorStop(1, 'rgba(234, 88, 12, 0)');
        c.fillStyle = fg;
        c.beginPath();
        c.arc(0, 0, p.r + 3, 0, Math.PI * 2);
        c.fill();
      } else {
        c.fillStyle = p.color ?? '#f472b6';
        c.strokeStyle = '#ffffff';
        c.lineWidth = 1.4;
        c.beginPath();
        c.arc(0, 0, p.r, 0, Math.PI * 2);
        c.fill();
        c.stroke();
      }
      c.restore();
    } else if (p.kind === 'turret_bolt') {
      c.save();
      c.fillStyle = p.color ?? '#60a5fa';
      c.strokeStyle = '#ffffff';
      c.lineWidth = 1.4;
      c.beginPath();
      c.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      c.fill();
      c.stroke();
      c.restore();
    } else if (p.kind === 'pellet') {
      c.save();
      c.fillStyle = '#fbbf24';
      c.strokeStyle = '#78350f';
      c.lineWidth = 1.5;
      c.beginPath();
      c.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      c.fill();
      c.stroke();
      c.restore();
    } else if (p.kind === 'bullet') {
      const ang = Math.atan2(p.vy, p.vx);
      c.save();
      c.translate(p.x, p.y);
      c.rotate(ang);
      c.fillStyle = '#fef08a';
      c.fillRect(-10, -2.2, 16, 4.4);
      c.fillStyle = '#ffffff';
      c.fillRect(-2, -1.3, 8, 2.6);
      c.restore();
    } else if (p.kind === 'ice_shard') {
      const ang = Math.atan2(p.vy, p.vx);
      c.save();
      c.translate(p.x, p.y);
      c.rotate(ang);
      c.fillStyle = '#38bdf8';
      c.strokeStyle = '#e0f2fe';
      c.lineWidth = 1.4;
      c.beginPath();
      c.moveTo(12, 0);
      c.lineTo(-4, -5);
      c.lineTo(-9, 0);
      c.lineTo(-4, 5);
      c.closePath();
      c.fill();
      c.stroke();
      c.restore();
    } else if (p.kind === 'sawblade') {
      c.save();
      c.translate(p.x, p.y);
      c.rotate(time * 24);
      c.fillStyle = '#cbd5e1';
      c.strokeStyle = '#475569';
      c.lineWidth = 1.6;
      c.beginPath();
      for (let t = 0; t < 8; t++) {
        const a1 = (t / 8) * Math.PI * 2;
        const a2 = ((t + 0.5) / 8) * Math.PI * 2;
        if (t === 0) c.moveTo(Math.cos(a1) * p.r, Math.sin(a1) * p.r);
        else c.lineTo(Math.cos(a1) * p.r, Math.sin(a1) * p.r);
        c.lineTo(Math.cos(a2) * (p.r * 0.62), Math.sin(a2) * (p.r * 0.62));
      }
      c.closePath();
      c.fill();
      c.stroke();
      c.fillStyle = '#ef4444';
      c.beginPath();
      c.arc(0, 0, 3.2, 0, Math.PI * 2);
      c.fill();
      c.restore();
    } else if (p.kind === 'void_orb') {
      c.save();
      const vg = c.createRadialGradient(p.x, p.y, 3, p.x, p.y, p.r + 7);
      vg.addColorStop(0, '#0f172a');
      vg.addColorStop(0.55, '#4f46e5');
      vg.addColorStop(0.85, '#a855f7');
      vg.addColorStop(1, 'rgba(99, 102, 241, 0)');
      c.fillStyle = vg;
      c.beginPath();
      c.arc(p.x, p.y, p.r + 7, 0, Math.PI * 2);
      c.fill();
      c.strokeStyle = '#e0e7ff';
      c.lineWidth = 1.6;
      c.beginPath();
      c.arc(p.x, p.y, p.r * 0.65, 0, Math.PI * 2);
      c.stroke();
      c.restore();
    } else if (p.kind === 'rocket') {
      const ang = Math.atan2(p.vy, p.vx);
      c.save();
      c.translate(p.x, p.y);
      c.rotate(ang);
      c.fillStyle = '#fb923c';
      c.beginPath();
      c.moveTo(-10, -4);
      c.lineTo(-22 - Math.sin(time * 40) * 4, 0);
      c.lineTo(-10, 4);
      c.closePath();
      c.fill();
      c.fillStyle = '#059669';
      c.strokeStyle = '#d1fae5';
      c.lineWidth = 1.6;
      c.beginPath();
      c.roundRect(-10, -5.5, 18, 11, 3);
      c.fill();
      c.stroke();
      c.fillStyle = '#ef4444';
      c.beginPath();
      c.moveTo(8, -6);
      c.lineTo(17, 0);
      c.lineTo(8, 6);
      c.closePath();
      c.fill();
      c.restore();
    }
  }

  // 3. Explosions
  for (const e of combat.explosions) {
    const t = 1 - e.life / e.maxLife;
    const curR = e.r * (0.35 + t * 0.65);
    c.save();
    c.globalAlpha = Math.max(0, 1 - t);
    const g = c.createRadialGradient(e.x, e.y, 4, e.x, e.y, curR);
    g.addColorStop(0, '#fffbeb');
    g.addColorStop(0.35, e.color ?? '#fbbf24');
    g.addColorStop(0.75, 'rgba(239, 68, 68, 0.52)');
    g.addColorStop(1, 'transparent');
    c.fillStyle = g;
    c.beginPath();
    c.arc(e.x, e.y, curR, 0, Math.PI * 2);
    c.fill();
    c.restore();
  }
}
