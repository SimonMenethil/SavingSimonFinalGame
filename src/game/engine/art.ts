// Hand-drawn Canvas 2D illustration primitives (zero Unicode emojis!)
import { CharacterId, PlayerProfile } from '../../types/game';
import {
  drawCharacterAvatarOnCanvas,
  drawPlayerAvatarOnCanvas,
  getPlayerAvatarFrameColor,
} from '../../utils/avatarRenderer';
import { BossShieldState, getBossShieldCooldownRatio, isBossShieldParryWindow } from './helpers';

export function drawHeartShape(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  fill: string,
  highlight = true
) {
  c.save();
  c.translate(x, y);
  const s = size / 20;
  c.scale(s, s);
  c.fillStyle = fill;
  c.beginPath();
  c.moveTo(0, 8);
  c.bezierCurveTo(-12, -1, -13, -12, -5.5, -12);
  c.bezierCurveTo(-2, -12, 0, -8.5, 0, -6.5);
  c.bezierCurveTo(0, -8.5, 2, -12, 5.5, -12);
  c.bezierCurveTo(13, -12, 12, -1, 0, 8);
  c.closePath();
  c.fill();
  if (highlight) {
    c.fillStyle = 'rgba(255,255,255,0.38)';
    c.beginPath();
    c.ellipse(-4.5, -7, 2.3, 1.3, -0.5, 0, Math.PI * 2);
    c.fill();
  }
  c.restore();
}

export function drawStarShape(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  outerR: number,
  fill: string,
  stroke?: string
) {
  c.save();
  c.translate(x, y);
  c.fillStyle = fill;
  c.beginPath();
  for (let i = 0; i < 10; i++) {
    const ang = -Math.PI / 2 + (i * Math.PI) / 5;
    const r = i % 2 === 0 ? outerR : outerR * 0.46;
    const px = Math.cos(ang) * r;
    const py = Math.sin(ang) * r;
    if (i === 0) c.moveTo(px, py);
    else c.lineTo(px, py);
  }
  c.closePath();
  c.fill();
  if (stroke) {
    c.strokeStyle = stroke;
    c.lineWidth = 1.6;
    c.stroke();
  }
  c.restore();
}

export function drawCrystalGem(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  pulse = 0
) {
  c.save();
  c.translate(x, y);
  // Soft glow halo
  const halo = c.createRadialGradient(0, 0, r * 0.2, 0, 0, r * 2.1);
  halo.addColorStop(0, 'rgba(56, 189, 248, 0.55)');
  halo.addColorStop(0.55, 'rgba(250, 204, 21, 0.22)');
  halo.addColorStop(1, 'transparent');
  c.fillStyle = halo;
  c.beginPath();
  c.arc(0, 0, r * 2.1, 0, Math.PI * 2);
  c.fill();

  const scale = 1 + Math.sin(pulse) * 0.08;
  c.scale(scale, scale);

  // Outer faceted crystal diamond
  c.fillStyle = '#38bdf8';
  c.strokeStyle = '#fef08a';
  c.lineWidth = 2;
  c.beginPath();
  c.moveTo(0, -r * 1.15);
  c.lineTo(r * 0.88, 0);
  c.lineTo(0, r * 1.15);
  c.lineTo(-r * 0.88, 0);
  c.closePath();
  c.fill();
  c.stroke();

  // Inner bright facet
  c.fillStyle = '#e0f2fe';
  c.beginPath();
  c.moveTo(0, -r * 0.68);
  c.lineTo(r * 0.45, 0);
  c.lineTo(0, r * 0.68);
  c.lineTo(-r * 0.45, 0);
  c.closePath();
  c.fill();

  c.restore();
}

export function drawCuteCoffeeCup(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  time = 0
) {
  c.save();
  c.translate(x, y);
  const s = r / 15;
  c.scale(s, s);

  // Rising steam wisps
  c.strokeStyle = 'rgba(255, 247, 237, 0.65)';
  c.lineWidth = 1.6;
  c.lineCap = 'round';
  for (let i = -1; i <= 1; i += 2) {
    const drift = Math.sin(time * 5 + i) * 2;
    c.beginPath();
    c.moveTo(i * 4, -12);
    c.quadraticCurveTo(i * 4 + drift, -17, i * 3, -21);
    c.stroke();
  }

  // Cup handle
  c.strokeStyle = '#fde68a';
  c.lineWidth = 2.6;
  c.beginPath();
  c.arc(10, 0, 5, -Math.PI * 0.5, Math.PI * 0.5);
  c.stroke();

  // Cup body
  c.fillStyle = '#78350f';
  c.strokeStyle = '#fde68a';
  c.lineWidth = 1.8;
  c.beginPath();
  c.roundRect(-10, -8, 20, 20, [3, 3, 8, 8]);
  c.fill();
  c.stroke();

  // Warm sleeve & latte foam top
  c.fillStyle = '#d97706';
  c.fillRect(-9, -1, 18, 7);
  c.fillStyle = '#fef3c7';
  c.beginPath();
  c.ellipse(0, -8, 9.5, 3, 0, 0, Math.PI * 2);
  c.fill();

  c.restore();
}

export function drawCartoonBomb(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  time = 0
) {
  c.save();
  c.translate(x, y);

  // Soft warning pulse halo
  c.strokeStyle = 'rgba(244, 63, 94, 0.42)';
  c.lineWidth = 3;
  c.beginPath();
  c.arc(0, 0, r + 5, 0, Math.PI * 2);
  c.stroke();

  // Fuse
  c.strokeStyle = '#d97706';
  c.lineWidth = 2.5;
  c.beginPath();
  c.moveTo(r * 0.4, -r * 0.78);
  c.quadraticCurveTo(r * 0.9, -r * 1.15, r * 0.7, -r * 1.35);
  c.stroke();

  // Spark on fuse
  const sparkR = 3.5 + Math.sin(time * 24) * 1.4;
  drawStarShape(c, r * 0.7, -r * 1.35, sparkR + 1.8, '#fbbf24');

  // Bomb sphere with shading
  const g = c.createRadialGradient(-r * 0.3, -r * 0.3, 2, 0, 0, r);
  g.addColorStop(0, '#475569');
  g.addColorStop(1, '#0f172a');
  c.fillStyle = g;
  c.beginPath();
  c.arc(0, 0, r, 0, Math.PI * 2);
  c.fill();
  c.strokeStyle = '#fb7185';
  c.lineWidth = 2.4;
  c.stroke();

  // Warning X mark
  c.strokeStyle = '#fb7185';
  c.lineWidth = 2.6;
  c.lineCap = 'round';
  const xr = r * 0.34;
  c.beginPath();
  c.moveTo(-xr, -xr);
  c.lineTo(xr, xr);
  c.moveTo(xr, -xr);
  c.lineTo(-xr, xr);
  c.stroke();

  c.restore();
}

export function drawCuteFruit(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  kind: number,
  color: string
) {
  c.save();
  c.translate(x, y);

  // Warm fruit glow
  c.fillStyle = color;
  c.beginPath();
  c.arc(0, 0, r, 0, Math.PI * 2);
  c.fill();

  // Subtle darker rim
  c.strokeStyle = 'rgba(255,255,255,0.32)';
  c.lineWidth = 2;
  c.stroke();

  // Watermelon / citrus inner pattern based on kind
  if (kind % 3 === 0) {
    // Berry / Apple leaf & shine
    c.fillStyle = '#4ade80';
    c.beginPath();
    c.ellipse(3, -r - 2, r * 0.34, r * 0.17, -0.45, 0, Math.PI * 2);
    c.fill();
  } else if (kind % 3 === 1) {
    // Citrus segments
    c.strokeStyle = 'rgba(255,255,255,0.45)';
    c.lineWidth = 1.6;
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3;
      c.beginPath();
      c.moveTo(0, 0);
      c.lineTo(Math.cos(a) * (r * 0.78), Math.sin(a) * (r * 0.78));
      c.stroke();
    }
  } else {
    // Watermelon rind + seeds
    c.strokeStyle = '#22c55e';
    c.lineWidth = 3.5;
    c.beginPath();
    c.arc(0, 0, r - 1.5, 0, Math.PI * 2);
    c.stroke();
    c.fillStyle = '#1e293b';
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2 + 0.4;
      c.beginPath();
      c.arc(Math.cos(a) * r * 0.42, Math.sin(a) * r * 0.42, 2, 0, Math.PI * 2);
      c.fill();
    }
  }

  // Glossy specular highlight
  c.fillStyle = 'rgba(255,255,255,0.34)';
  c.beginPath();
  c.ellipse(-r * 0.32, -r * 0.32, r * 0.28, r * 0.16, -0.6, 0, Math.PI * 2);
  c.fill();

  c.restore();
}

export function drawCuteCheeseWedge(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  rot = 0
) {
  c.save();
  c.translate(x, y);
  c.rotate(rot);
  const s = r / 14;
  c.scale(s, s);

  // Wedge side
  c.fillStyle = '#d97706';
  c.beginPath();
  c.moveTo(-13, 3);
  c.lineTo(13, 3);
  c.lineTo(13, 11);
  c.lineTo(-13, 11);
  c.closePath();
  c.fill();

  // Top triangle
  c.fillStyle = '#fde047';
  c.strokeStyle = '#92400e';
  c.lineWidth = 1.6;
  c.beginPath();
  c.moveTo(-13, 3);
  c.lineTo(10, -10);
  c.lineTo(13, 3);
  c.closePath();
  c.fill();
  c.stroke();

  // Swiss holes
  c.fillStyle = '#b45309';
  c.beginPath();
  c.arc(-3, 7, 2.3, 0, Math.PI * 2);
  c.arc(6, 6.5, 1.8, 0, Math.PI * 2);
  c.arc(4, -1, 2.0, 0, Math.PI * 2);
  c.fill();

  c.restore();
}

export function drawCuteGamepad(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  rot = 0
) {
  c.save();
  c.translate(x, y);
  c.rotate(rot);
  const s = r / 15;
  c.scale(s, s);

  c.fillStyle = '#3f2e34';
  c.strokeStyle = '#fde68a';
  c.lineWidth = 1.8;
  c.beginPath();
  c.roundRect(-14, -9, 28, 18, 8);
  c.fill();
  c.stroke();

  // D-pad
  c.fillStyle = '#e7e5e4';
  c.fillRect(-10, -2, 7, 3);
  c.fillRect(-8, -4, 3, 7);

  // Buttons
  c.fillStyle = '#fb7185';
  c.beginPath();
  c.arc(8, -2, 2.2, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = '#fbbf24';
  c.beginPath();
  c.arc(5, 2, 2.2, 0, Math.PI * 2);
  c.fill();

  c.restore();
}

export function drawBossSpeechBubble(
  c: CanvasRenderingContext2D,
  anchorX: number,
  anchorY: number,
  text: string,
  arenaWidth: number,
  opts?: {
    speakerName?: string;
    accentColor?: string;
    alpha?: number;
    preferSide?: 'left' | 'right' | 'above';
    minX?: number;
    maxX?: number;
    minY?: number;
  }
) {
  if (!text) return;
  const alpha = opts?.alpha ?? 1;
  if (alpha <= 0.02) return;

  c.save();
  c.globalAlpha = Math.max(0, Math.min(1, alpha));
  c.font = '700 12px Manrope, sans-serif';

  // Word-wrap text into up to 3 crisp lines
  const maxContentW = 178;
  const words = text.split(' ');
  const lines: string[] = [];
  let curr = '';
  for (const w of words) {
    const test = curr ? `${curr} ${w}` : w;
    if (c.measureText(test).width > maxContentW && curr) {
      lines.push(curr);
      curr = w;
    } else {
      curr = test;
    }
  }
  if (curr) lines.push(curr);

  const lineH = 15;
  const hasName = Boolean(opts?.speakerName);
  let textW = hasName ? c.measureText(opts!.speakerName!).width + 8 : 60;
  for (const ln of lines) {
    textW = Math.max(textW, c.measureText(ln).width);
  }
  const padX = 12;
  const padY = 8;
  const boxW = Math.min(210, Math.max(92, textW + padX * 2));
  const boxH = padY * 2 + (hasName ? 14 : 0) + lines.length * lineH;

  const minX = opts?.minX ?? 10;
  const maxX = opts?.maxX ?? arenaWidth - 10;
  const minY = opts?.minY ?? 48;
  const spanMid = (minX + maxX) * 0.5;

  // Choose bubble box position near boss anchor while staying inside visible arena
  let bx = anchorX - boxW / 2;
  let by = anchorY - boxH - 16;
  let tailMode: 'bottom' | 'left' | 'right' = 'bottom';

  if (opts?.preferSide === 'right' || (by < minY + 8 && anchorX < spanMid)) {
    bx = anchorX + 28;
    by = Math.max(minY + 6, anchorY - boxH * 0.65);
    tailMode = 'left';
  } else if (opts?.preferSide === 'left' || by < minY + 8) {
    bx = anchorX - boxW - 28;
    by = Math.max(minY + 6, anchorY - boxH * 0.65);
    tailMode = 'right';
  }

  bx = Math.max(minX, Math.min(maxX - boxW, bx));
  by = Math.max(minY, by);

  const borderCol = opts?.accentColor ?? '#fb7185';

  // Drop shadow
  c.fillStyle = 'rgba(20, 10, 14, 0.35)';
  c.beginPath();
  c.roundRect(bx + 2, by + 3, boxW, boxH, 12);
  c.fill();

  // Warm parchment body
  c.fillStyle = '#fffaf2';
  c.strokeStyle = borderCol;
  c.lineWidth = 2.4;
  c.beginPath();
  c.roundRect(bx, by, boxW, boxH, 12);
  c.fill();
  c.stroke();

  // Tail pointing strictly toward boss sprite
  c.fillStyle = '#fffaf2';
  c.beginPath();
  if (tailMode === 'bottom') {
    const tx = Math.max(bx + 14, Math.min(bx + boxW - 14, anchorX));
    c.moveTo(tx - 7, by + boxH - 1);
    c.lineTo(tx, by + boxH + 11);
    c.lineTo(tx + 7, by + boxH - 1);
  } else if (tailMode === 'left') {
    const ty = Math.max(by + 12, Math.min(by + boxH - 12, anchorY));
    c.moveTo(bx + 1, ty - 6);
    c.lineTo(bx - 11, ty);
    c.lineTo(bx + 1, ty + 6);
  } else {
    const ty = Math.max(by + 12, Math.min(by + boxH - 12, anchorY));
    c.moveTo(bx + boxW - 1, ty - 6);
    c.lineTo(bx + boxW + 11, ty);
    c.lineTo(bx + boxW - 1, ty + 6);
  }
  c.closePath();
  c.fill();
  c.stroke();

  // Re-cover stroke seam inside bubble
  c.fillStyle = '#fffaf2';
  c.beginPath();
  c.roundRect(bx + 2, by + 2, boxW - 4, boxH - 4, 10);
  c.fill();

  let curY = by + padY + 9;
  c.textAlign = 'left';
  c.textBaseline = 'middle';
  if (hasName) {
    c.fillStyle = '#9e5a16';
    c.font = '800 10px Manrope, sans-serif';
    c.fillText(opts!.speakerName!, bx + padX, curY - 2);
    curY += 14;
  }

  c.fillStyle = '#3c241d';
  c.font = '700 12px Manrope, sans-serif';
  for (const ln of lines) {
    c.fillText(ln, bx + padX, curY);
    curY += lineH;
  }

  c.restore();
}

export function drawHumanoidAvatar(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale: number,
  profile: PlayerProfile,
  opts?: {
    walkPhase?: number;
    moving?: boolean;
    hitFlash?: boolean;
    facingX?: number;
  }
) {
  const walk = opts?.moving ? Math.sin((opts?.walkPhase ?? 0) * 14) : 0;
  const coatColor = profile.cardColor || '#d24b5d';
  const trimColor = getPlayerAvatarFrameColor(profile);
  const flash = opts?.hitFlash ?? false;

  c.save();
  c.translate(x, y);
  c.scale(scale, scale);

  // Ground shadow
  c.fillStyle = 'rgba(20, 12, 14, 0.34)';
  c.beginPath();
  c.ellipse(0, 21, 13, 5, 0, 0, Math.PI * 2);
  c.fill();

  const strideL = walk * 5.5;
  const strideR = -walk * 5.5;

  // Legs & boots
  c.fillStyle = flash ? '#ffffff' : '#3c241d';
  c.beginPath();
  c.roundRect(-7, 8 + Math.max(-3, strideL * 0.4), 5.5, 11, 2.5);
  c.roundRect(1.5, 8 + Math.max(-3, strideR * 0.4), 5.5, 11, 2.5);
  c.fill();

  // Warm gold boot cuffs
  c.fillStyle = trimColor;
  c.fillRect(-7.5, 16 + Math.max(-3, strideL * 0.4), 6.5, 3);
  c.fillRect(1, 16 + Math.max(-3, strideR * 0.4), 6.5, 3);

  // Cute Adventurer Tunic / Cloak Torso
  c.fillStyle = flash ? '#fffbeb' : coatColor;
  c.strokeStyle = trimColor;
  c.lineWidth = 1.6;
  c.beginPath();
  c.moveTo(-7, -3);
  c.lineTo(7, -3);
  c.lineTo(10, 11);
  c.quadraticCurveTo(0, 14, -10, 11);
  c.closePath();
  c.fill();
  c.stroke();

  // Swinging arms
  c.strokeStyle = flash ? '#ffffff' : '#f5d0b5';
  c.lineWidth = 4;
  c.lineCap = 'round';
  c.beginPath();
  c.moveTo(-8, -1);
  c.lineTo(-12, 6 - strideL * 0.45);
  c.moveTo(8, -1);
  c.lineTo(12, 6 - strideR * 0.45);
  c.stroke();

  // Player Avatar Head on shoulders
  drawPlayerAvatarOnCanvas(c, 0, -13, 12.5, profile, {
    hitFlash: flash,
  });

  c.restore();
}

export function drawNpcHumanoidAvatar(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale: number,
  charId: CharacterId,
  coatColor: string,
  trimColor: string,
  opts?: {
    walkPhase?: number;
    moving?: boolean;
    hitFlash?: boolean;
    hideLabel?: boolean;
  }
) {
  const walk = opts?.moving ? Math.sin((opts?.walkPhase ?? 0) * 14) : 0;
  const flash = opts?.hitFlash ?? false;

  c.save();
  c.translate(x, y);
  c.scale(scale, scale);

  // Ground shadow
  c.fillStyle = 'rgba(20, 12, 14, 0.34)';
  c.beginPath();
  c.ellipse(0, 21, 13, 5, 0, 0, Math.PI * 2);
  c.fill();

  const strideL = walk * 5.5;
  const strideR = -walk * 5.5;

  // Boots & trousers
  c.fillStyle = flash ? '#ffffff' : '#1e293b';
  c.beginPath();
  c.roundRect(-7, 8 + Math.max(-3, strideL * 0.4), 5.5, 11, 2.5);
  c.roundRect(1.5, 8 + Math.max(-3, strideR * 0.4), 5.5, 11, 2.5);
  c.fill();

  c.fillStyle = trimColor;
  c.fillRect(-7.5, 16 + Math.max(-3, strideL * 0.4), 6.5, 3);
  c.fillRect(1, 16 + Math.max(-3, strideR * 0.4), 6.5, 3);

  // Heroic Tunic / Jacket
  c.fillStyle = flash ? '#fffbeb' : coatColor;
  c.strokeStyle = trimColor;
  c.lineWidth = 1.6;
  c.beginPath();
  c.moveTo(-7.5, -3);
  c.lineTo(7.5, -3);
  c.lineTo(10.5, 11);
  c.quadraticCurveTo(0, 14.5, -10.5, 11);
  c.closePath();
  c.fill();
  c.stroke();

  // Golden sash / belt buckle
  c.fillStyle = trimColor;
  c.fillRect(-7.5, 5, 15, 2.4);

  // Swinging arms
  c.strokeStyle = flash ? '#ffffff' : '#f5d0b5';
  c.lineWidth = 4;
  c.lineCap = 'round';
  c.beginPath();
  c.moveTo(-8, -1);
  c.lineTo(-12, 6 - strideL * 0.45);
  c.moveTo(8, -1);
  c.lineTo(12, 6 - strideR * 0.45);
  c.stroke();

  // NPC Character Head on shoulders
  drawCharacterAvatarOnCanvas(c, 0, -13, 12.5, charId, {
    ringColor: trimColor,
    hideLabel: opts?.hideLabel,
  });

  c.restore();
}

export function drawPlayerMiniShip(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale: number,
  profile: PlayerProfile,
  opts?: {
    time?: number;
    hitFlash?: boolean;
    shieldActive?: boolean;
  }
) {
  const t = opts?.time ?? 0;
  const flash = opts?.hitFlash ?? false;
  const shieldActive = opts?.shieldActive ?? false;
  const hullColor = profile.cardColor || '#d24b5d';
  const trimColor = getPlayerAvatarFrameColor(profile);

  c.save();
  c.translate(x, y);
  c.scale(scale, scale);

  // Soft thruster engine glow
  const flameLen = 11 + Math.sin(t * 36) * 3.5;
  for (const tx of [-9, 9]) {
    const fg = c.createRadialGradient(tx, 16 + flameLen * 0.35, 1, tx, 16 + flameLen * 0.35, 10);
    fg.addColorStop(0, '#fef9c3');
    fg.addColorStop(0.45, shieldActive ? '#fde047' : '#38bdf8');
    fg.addColorStop(1, 'transparent');
    c.fillStyle = fg;
    c.beginPath();
    c.arc(tx, 16 + flameLen * 0.3, 10, 0, Math.PI * 2);
    c.fill();

    c.fillStyle = shieldActive ? '#fef08a' : '#7dd3fc';
    c.beginPath();
    c.moveTo(tx - 3.5, 13);
    c.lineTo(tx, 14 + flameLen);
    c.lineTo(tx + 3.5, 13);
    c.closePath();
    c.fill();
  }

  // Twin Forward Brass Deflector Prongs
  c.fillStyle = flash ? '#ffffff' : '#fbbf24';
  c.strokeStyle = '#78350f';
  c.lineWidth = 1.4;
  for (const sx of [-1, 1]) {
    c.beginPath();
    c.moveTo(sx * 10, -8);
    c.lineTo(sx * 14, -24);
    c.lineTo(sx * 7, -15);
    c.closePath();
    c.fill();
    c.stroke();
  }

  // Swept Starfighter Delta Wings
  c.fillStyle = flash ? '#ffffff' : '#311524';
  c.strokeStyle = trimColor;
  c.lineWidth = 2;
  c.beginPath();
  c.moveTo(0, -24);
  c.lineTo(-27, 8);
  c.lineTo(-21, 16);
  c.lineTo(-9, 12);
  c.lineTo(0, 17);
  c.lineTo(9, 12);
  c.lineTo(21, 16);
  c.lineTo(27, 8);
  c.closePath();
  c.fill();
  c.stroke();

  // Inner Painted Wing Panels
  c.fillStyle = flash ? '#fef3c7' : hullColor;
  c.beginPath();
  c.moveTo(0, -18);
  c.lineTo(-17, 6);
  c.lineTo(-8, 10);
  c.lineTo(0, 12);
  c.lineTo(8, 10);
  c.lineTo(17, 6);
  c.closePath();
  c.fill();

  // Twin Wingtip Micro-Thruster Nozzles
  c.fillStyle = '#475569';
  c.fillRect(-12, 10, 6, 5);
  c.fillRect(6, 10, 6, 5);

  // Armored Cockpit Canopy Ring + Pilot Portrait
  c.fillStyle = shieldActive ? 'rgba(253, 224, 71, 0.42)' : 'rgba(56, 189, 248, 0.34)';
  c.strokeStyle = shieldActive ? '#fef08a' : '#bae6fd';
  c.lineWidth = 2;
  c.beginPath();
  c.arc(0, -2, 11.5, 0, Math.PI * 2);
  c.fill();
  c.stroke();

  drawPlayerAvatarOnCanvas(c, 0, -2, 9.2, profile, {
    hitFlash: flash,
  });

  // Canopy Glass Glint
  c.strokeStyle = 'rgba(255, 255, 255, 0.65)';
  c.lineWidth = 1.6;
  c.beginPath();
  c.arc(0, -2, 9.5, -Math.PI * 0.82, -Math.PI * 0.32);
  c.stroke();

  c.restore();
}

export function drawGiantBurger(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  rot = 0
) {
  c.save();
  c.translate(x, y);
  c.rotate(rot);
  const s = r / 24;
  c.scale(s, s);

  // Crimson unreflectable danger halo
  c.strokeStyle = 'rgba(244, 63, 94, 0.72)';
  c.lineWidth = 3;
  c.beginPath();
  c.arc(0, 0, 26, 0, Math.PI * 2);
  c.stroke();

  // Bottom bun
  c.fillStyle = '#d97706';
  c.strokeStyle = '#78350f';
  c.lineWidth = 2;
  c.beginPath();
  c.roundRect(-20, 6, 40, 11, [3, 3, 9, 9]);
  c.fill();
  c.stroke();

  // Juicy patty
  c.fillStyle = '#5c2d1e';
  c.beginPath();
  c.roundRect(-22, -1, 44, 9, 4);
  c.fill();
  c.stroke();

  // Melted cheese slice
  c.fillStyle = '#fde047';
  c.beginPath();
  c.moveTo(-21, -2);
  c.lineTo(21, -2);
  c.lineTo(14, 6);
  c.lineTo(3, 1);
  c.lineTo(-9, 7);
  c.closePath();
  c.fill();

  // Crisp lettuce ruffle
  c.strokeStyle = '#4ade80';
  c.lineWidth = 4;
  c.lineCap = 'round';
  c.beginPath();
  c.moveTo(-20, -4);
  c.quadraticCurveTo(-10, -8, 0, -4);
  c.quadraticCurveTo(10, -8, 20, -4);
  c.stroke();

  // Top sesame bun
  c.fillStyle = '#f59e0b';
  c.strokeStyle = '#78350f';
  c.lineWidth = 2;
  c.beginPath();
  c.arc(0, -5, 20, Math.PI, 0);
  c.closePath();
  c.fill();
  c.stroke();

  // Sesame seeds
  c.fillStyle = '#fef3c7';
  for (const [sx, sy] of [
    [-8, -14],
    [0, -18],
    [8, -13],
    [-4, -10],
    [5, -9],
  ]) {
    c.beginPath();
    c.ellipse(sx, sy, 2, 1.1, 0.3, 0, Math.PI * 2);
    c.fill();
  }

  c.restore();
}

export function drawGiantPizzaSlice(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  rot = 0
) {
  c.save();
  c.translate(x, y);
  c.rotate(rot);
  const s = r / 24;
  c.scale(s, s);

  // Crimson unreflectable danger halo
  c.strokeStyle = 'rgba(244, 63, 94, 0.72)';
  c.lineWidth = 3;
  c.beginPath();
  c.arc(0, 0, 26, 0, Math.PI * 2);
  c.stroke();

  // Pizza cheese triangle
  c.fillStyle = '#fde047';
  c.strokeStyle = '#b45309';
  c.lineWidth = 2;
  c.beginPath();
  c.moveTo(0, 21);
  c.lineTo(-19, -15);
  c.quadraticCurveTo(0, -21, 19, -15);
  c.closePath();
  c.fill();
  c.stroke();

  // Thick golden crust
  c.strokeStyle = '#d97706';
  c.lineWidth = 6.5;
  c.lineCap = 'round';
  c.beginPath();
  c.moveTo(-18, -15);
  c.quadraticCurveTo(0, -21, 18, -15);
  c.stroke();

  // Pepperoni slices
  c.fillStyle = '#e11d48';
  for (const [px, py, pr] of [
    [-6, -5, 4.2],
    [6, -3, 3.8],
    [0, 7, 4],
  ]) {
    c.beginPath();
    c.arc(px, py, pr, 0, Math.PI * 2);
    c.fill();
  }

  c.restore();
}

export function drawGiantDrumstick(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  rot = 0
) {
  c.save();
  c.translate(x, y);
  c.rotate(rot);
  const s = r / 24;
  c.scale(s, s);

  // Crimson unreflectable danger halo
  c.strokeStyle = 'rgba(244, 63, 94, 0.72)';
  c.lineWidth = 3;
  c.beginPath();
  c.arc(0, 0, 26, 0, Math.PI * 2);
  c.stroke();

  // Bone handle
  c.fillStyle = '#fef3c7';
  c.strokeStyle = '#a8a29e';
  c.lineWidth = 1.8;
  c.beginPath();
  c.roundRect(-4, 6, 8, 15, 3);
  c.fill();
  c.stroke();
  c.beginPath();
  c.arc(-3.5, 21, 4, 0, Math.PI * 2);
  c.arc(3.5, 21, 4, 0, Math.PI * 2);
  c.fill();
  c.stroke();

  // Crispy roasted meat leg
  const g = c.createRadialGradient(-4, -8, 4, 0, -4, 18);
  g.addColorStop(0, '#fb923c');
  g.addColorStop(1, '#9a3412');
  c.fillStyle = g;
  c.strokeStyle = '#7c2d12';
  c.lineWidth = 2;
  c.beginPath();
  c.ellipse(0, -4, 14, 17, 0, 0, Math.PI * 2);
  c.fill();
  c.stroke();

  // Highlight sheen
  c.fillStyle = 'rgba(255, 247, 237, 0.35)';
  c.beginPath();
  c.ellipse(-5, -10, 4, 6, -0.3, 0, Math.PI * 2);
  c.fill();

  c.restore();
}

export function drawHumanoidEnemy(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  opts: {
    coatColor: string;
    trimColor: string;
    headColor?: string;
    visorColor?: string;
    weapon: 'sword' | 'crossbow' | 'spear' | 'none';
    facingAngle?: number;
    walkPhase?: number;
    hitFlash?: boolean;
    windup?: number;
  }
) {
  const flash = opts.hitFlash ?? false;
  const walk = Math.sin((opts.walkPhase ?? 0) * 12);
  const strideL = walk * 4.5;
  const strideR = -walk * 4.5;
  const ang = opts.facingAngle ?? Math.PI * 0.5;
  const aimSign = Math.cos(ang) >= 0 ? 1 : -1;

  c.save();
  c.translate(x, y);

  // Ground shadow
  c.fillStyle = 'rgba(18, 10, 12, 0.36)';
  c.beginPath();
  c.ellipse(0, 20, 13, 5, 0, 0, Math.PI * 2);
  c.fill();

  // Legs
  c.fillStyle = flash ? '#ffffff' : '#2f1c18';
  c.beginPath();
  c.roundRect(-6.5, 8 + Math.max(-3, strideL * 0.4), 5, 10, 2);
  c.roundRect(1.5, 8 + Math.max(-3, strideR * 0.4), 5, 10, 2);
  c.fill();

  // Tunic / Jacket
  c.fillStyle = flash ? '#fffbeb' : opts.coatColor;
  c.strokeStyle = opts.trimColor;
  c.lineWidth = 1.8;
  c.beginPath();
  c.moveTo(-8, -4);
  c.lineTo(8, -4);
  c.lineTo(10, 10);
  c.quadraticCurveTo(0, 13, -10, 10);
  c.closePath();
  c.fill();
  c.stroke();

  // Arms & weapon
  c.strokeStyle = flash ? '#ffffff' : '#e7c3a8';
  c.lineWidth = 4;
  c.lineCap = 'round';
  c.beginPath();
  c.moveTo(-8, -1);
  c.lineTo(-12, 6 - strideL * 0.4);
  c.moveTo(8, -1);
  c.lineTo(aimSign * 14, 3 - (opts.windup ?? 0) * 7);
  c.stroke();

  if (opts.weapon !== 'none') {
    c.save();
    c.translate(aimSign * 14, 3 - (opts.windup ?? 0) * 7);
    c.rotate(ang);
    if (opts.weapon === 'sword') {
      c.fillStyle = '#e7e5e4';
      c.fillRect(0, -2, 16, 4);
      c.fillStyle = '#f59e0b';
      c.fillRect(-2, -5, 4, 10);
    } else if (opts.weapon === 'crossbow') {
      c.fillStyle = '#78350f';
      c.fillRect(0, -2, 12, 4);
      c.strokeStyle = '#e879f9';
      c.lineWidth = 2.5;
      c.beginPath();
      c.arc(7, 0, 8, -Math.PI * 0.45, Math.PI * 0.45);
      c.stroke();
    } else {
      c.fillStyle = '#d6d3d1';
      c.fillRect(-4, -1.5, 22, 3);
      c.fillStyle = '#fb7185';
      c.beginPath();
      c.moveTo(24, 0);
      c.lineTo(16, -4);
      c.lineTo(16, 4);
      c.closePath();
      c.fill();
    }
    c.restore();
  }

  // Helmet / Hooded Head
  c.fillStyle = flash ? '#ffffff' : opts.headColor ?? '#442b2d';
  c.strokeStyle = opts.trimColor;
  c.lineWidth = 2;
  c.beginPath();
  c.arc(0, -12, 9.5, 0, Math.PI * 2);
  c.fill();
  c.stroke();

  // Visor eyes
  c.fillStyle = opts.visorColor ?? '#fde047';
  c.fillRect(-5, -14, 3.5, 2.5);
  c.fillRect(1.5, -14, 3.5, 2.5);

  c.restore();
}

export function drawHeavyBrute(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  opts: {
    coatColor: string;
    trimColor: string;
    walkPhase?: number;
    hitFlash?: boolean;
    windup?: number;
    hp: number;
    maxHp: number;
  }
) {
  const flash = opts.hitFlash ?? false;
  const walk = Math.sin((opts.walkPhase ?? 0) * 9);
  const stompL = walk * 4;
  const stompR = -walk * 4;
  const slamRaise = opts.windup ?? 0;

  c.save();
  c.translate(x, y);

  // Heavy shadow
  c.fillStyle = 'rgba(15, 8, 10, 0.42)';
  c.beginPath();
  c.ellipse(0, 24, 22, 7, 0, 0, Math.PI * 2);
  c.fill();

  // Thick sturdy legs & boots
  c.fillStyle = flash ? '#ffffff' : '#291a19';
  c.beginPath();
  c.roundRect(-13, 10 + Math.max(-2.5, stompL * 0.4), 9, 13, 3);
  c.roundRect(4, 10 + Math.max(-2.5, stompR * 0.4), 9, 13, 3);
  c.fill();

  // Broad round heavy belly & armored torso
  c.fillStyle = flash ? '#fffbeb' : opts.coatColor;
  c.strokeStyle = opts.trimColor;
  c.lineWidth = 2.4;
  c.beginPath();
  c.ellipse(0, 2, 18, 16, 0, 0, Math.PI * 2);
  c.fill();
  c.stroke();

  // Belt & brass buckle
  c.fillStyle = '#451a03';
  c.fillRect(-16, 7, 32, 5);
  c.fillStyle = '#fbbf24';
  c.fillRect(-4, 6, 8, 7);

  // Pauldrons (chunky shoulder armor)
  c.fillStyle = flash ? '#ffffff' : '#57534e';
  c.strokeStyle = opts.trimColor;
  c.lineWidth = 2;
  c.beginPath();
  c.arc(-16, -7, 7.5, 0, Math.PI * 2);
  c.arc(16, -7, 7.5, 0, Math.PI * 2);
  c.fill();
  c.stroke();

  // Muscular arms + heavy club/cleaver
  c.strokeStyle = flash ? '#ffffff' : '#dfae8f';
  c.lineWidth = 6;
  c.lineCap = 'round';
  c.beginPath();
  c.moveTo(-17, -4);
  c.lineTo(-22, 7 - slamRaise * 14);
  c.moveTo(17, -4);
  c.lineTo(23, 5 - slamRaise * 18);
  c.stroke();

  // Giant mace/cleaver
  c.save();
  c.translate(23, 5 - slamRaise * 18);
  c.rotate(-0.6 - slamRaise * 1.1);
  c.fillStyle = '#78350f';
  c.fillRect(-2, -14, 4, 18);
  c.fillStyle = '#cbd5e1';
  c.strokeStyle = '#fb7185';
  c.lineWidth = 1.6;
  c.beginPath();
  c.roundRect(-7, -23, 14, 11, 3);
  c.fill();
  c.stroke();
  c.restore();

  // Heavy iron helm head
  c.fillStyle = flash ? '#ffffff' : '#3f2e34';
  c.strokeStyle = opts.trimColor;
  c.lineWidth = 2.2;
  c.beginPath();
  c.arc(0, -14, 11, 0, Math.PI * 2);
  c.fill();
  c.stroke();
  c.fillStyle = '#fb7185';
  c.fillRect(-6, -15.5, 12, 3);

  // Multi-HP bar above brute
  if (opts.maxHp > 1) {
    for (let i = 0; i < opts.maxHp; i++) {
      c.fillStyle = i < opts.hp ? '#fbbf24' : '#3b2322';
      c.fillRect(-opts.maxHp * 6 + i * 12, -31, 9, 4.5);
    }
  }

  c.restore();
}

export function drawTopDownMiamiBody(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  angle: number,
  opts: {
    jacketColor: string;
    shirtColor: string;
    trimColor: string;
    walkPhase?: number;
    moving?: boolean;
    bulky?: boolean;
    hitFlash?: boolean;
    weapon: 'glaive_held' | 'glaive_empty' | 'bat' | 'gun' | 'cleaver';
    swingAnim?: number;
    playerProfile?: PlayerProfile;
    headColor?: string;
    maskAccent?: string;
  }
) {
  const scale = opts.bulky ? 1.24 : 1.0;
  const flash = opts.hitFlash ?? false;
  const stride = opts.moving ? Math.sin((opts.walkPhase ?? 0) * 15) * 6 : 0;
  const swing = opts.swingAnim ?? 0;

  c.save();
  c.translate(x, y);
  c.scale(scale, scale);

  // Top-down offset drop shadow
  c.fillStyle = 'rgba(12, 6, 12, 0.42)';
  c.beginPath();
  c.ellipse(3, 5, 17, 14, 0, 0, Math.PI * 2);
  c.fill();

  c.save();
  c.rotate(angle);

  // Top-down sneakers/boots alternating stride forward/back
  c.fillStyle = flash ? '#ffffff' : '#1e1b18';
  c.beginPath();
  c.ellipse(5 + stride, -8, 6.5, 3.8, 0, 0, Math.PI * 2);
  c.ellipse(5 - stride, 8, 6.5, 3.8, 0, 0, Math.PI * 2);
  c.fill();

  // Extending top-down arms
  c.fillStyle = flash ? '#fffbeb' : opts.jacketColor;
  c.strokeStyle = opts.trimColor;
  c.lineWidth = 1.6;
  // Left arm
  c.beginPath();
  c.roundRect(1, -16, 13, 6.5, 3);
  c.fill();
  c.stroke();
  // Right arm (with swing rotation for bat/throw/cleaver)
  c.save();
  c.translate(4, 11);
  c.rotate(swing);
  c.beginPath();
  c.roundRect(-2, -3, 15, 6.5, 3);
  c.fill();
  c.stroke();

  // Hands & Held Weapon
  c.fillStyle = '#f3cfb6';
  c.beginPath();
  c.arc(13, 0.2, 3.2, 0, Math.PI * 2);
  c.fill();

  if (opts.weapon === 'bat') {
    c.fillStyle = '#d97706';
    c.strokeStyle = '#fef3c7';
    c.lineWidth = 1.2;
    c.beginPath();
    c.roundRect(10, -2, 18, 4.2, 2);
    c.fill();
    c.stroke();
  } else if (opts.weapon === 'gun') {
    c.fillStyle = '#334155';
    c.fillRect(11, -2.5, 13, 5);
    c.fillStyle = '#fb7185';
    c.fillRect(22, -1.5, 3, 3);
  } else if (opts.weapon === 'cleaver') {
    c.fillStyle = '#e2e8f0';
    c.strokeStyle = '#fbbf24';
    c.lineWidth = 1.2;
    c.beginPath();
    c.roundRect(10, -4, 15, 7, 2);
    c.fill();
    c.stroke();
  } else if (opts.weapon === 'glaive_held') {
    c.strokeStyle = '#fde047';
    c.lineWidth = 3.5;
    c.lineCap = 'round';
    c.beginPath();
    c.arc(15, 0, 9, -Math.PI * 0.65, Math.PI * 0.65);
    c.stroke();
  }
  c.restore();

  // Broad top-down shoulders / varsity jacket torso
  c.fillStyle = flash ? '#ffffff' : opts.jacketColor;
  c.strokeStyle = opts.trimColor;
  c.lineWidth = 2;
  c.beginPath();
  c.roundRect(-9, -13, 18, 26, 8);
  c.fill();
  c.stroke();

  // Inner shirt V-collar facing forward
  c.fillStyle = flash ? '#fef3c7' : opts.shirtColor;
  c.beginPath();
  c.moveTo(4, -5);
  c.lineTo(10, 0);
  c.lineTo(4, 5);
  c.closePath();
  c.fill();

  c.restore();

  // Top-down Head (unrotated so avatar faces stay crisp and readable!)
  if (opts.playerProfile) {
    drawPlayerAvatarOnCanvas(c, 0, 0, 12.5, opts.playerProfile, {
      hitFlash: flash,
    });
  } else {
    c.fillStyle = flash ? '#ffffff' : opts.headColor ?? '#f3cfb6';
    c.strokeStyle = opts.trimColor;
    c.lineWidth = 2;
    c.beginPath();
    c.arc(0, 0, 10.5, 0, Math.PI * 2);
    c.fill();
    c.stroke();

    // Stylized Hotline animal-mask/visor stripe pointing along angle
    c.save();
    c.rotate(angle);
    c.fillStyle = opts.maskAccent ?? '#fb7185';
    c.beginPath();
    c.roundRect(2, -6.5, 7, 13, 3);
    c.fill();
    c.fillStyle = '#0f172a';
    c.fillRect(4.5, -4.5, 2.5, 3);
    c.fillRect(4.5, 1.5, 2.5, 3);
    c.restore();
  }

  c.restore();
}

export function drawPoopShape(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  opts?: { auraColor?: string; mega?: boolean; homing?: boolean }
) {
  c.save();
  c.translate(x, y);
  const scale = opts?.mega ? 1.45 : 1;
  c.scale(scale, scale);

  if (opts?.auraColor || opts?.homing || opts?.mega) {
    c.fillStyle = opts?.auraColor ?? (opts?.homing ? 'rgba(217, 70, 239, 0.35)' : 'rgba(251, 146, 60, 0.38)');
    c.beginPath();
    c.arc(0, 0, r * 1.45, 0, Math.PI * 2);
    c.fill();
  }

  const baseColor = opts?.homing ? '#7e22ce' : opts?.mega ? '#7c2d12' : '#78350f';
  const midColor = opts?.homing ? '#a855f7' : opts?.mega ? '#b45309' : '#92400e';
  const hiColor = opts?.homing ? '#f5d0fe' : '#fde68a';
  const outline = opts?.mega ? '#fbbf24' : '#451a03';

  // Bottom coiled tier
  c.fillStyle = baseColor;
  c.strokeStyle = outline;
  c.lineWidth = 1.8;
  c.beginPath();
  c.ellipse(0, r * 0.42, r * 0.96, r * 0.42, 0, 0, Math.PI * 2);
  c.fill();
  c.stroke();

  // Middle coiled tier
  c.fillStyle = midColor;
  c.beginPath();
  c.ellipse(0, r * 0.02, r * 0.72, r * 0.36, 0, 0, Math.PI * 2);
  c.fill();
  c.stroke();

  // Top swirl peak
  c.fillStyle = baseColor;
  c.beginPath();
  c.moveTo(-r * 0.46, -r * 0.14);
  c.quadraticCurveTo(0, -r * 1.05, r * 0.35, -r * 0.64);
  c.quadraticCurveTo(r * 0.52, -r * 0.2, r * 0.44, -r * 0.14);
  c.closePath();
  c.fill();
  c.stroke();

  // Cute glossy highlight & little eyes
  c.fillStyle = hiColor;
  c.beginPath();
  c.ellipse(-r * 0.34, r * 0.36, r * 0.18, r * 0.08, -0.25, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = '#fffbeb';
  c.beginPath();
  c.arc(-r * 0.2, r * 0.02, Math.max(1.5, r * 0.12), 0, Math.PI * 2);
  c.arc(r * 0.2, r * 0.02, Math.max(1.5, r * 0.12), 0, Math.PI * 2);
  c.fill();

  c.restore();
}

export function drawBossIntroBanner(
  c: CanvasRenderingContext2D,
  w: number,
  h: number,
  timer: number,
  maxTimer: number,
  headline: string,
  subline: string,
  glowHex = '#fb7185'
) {
  if (timer <= 0) return;
  const prog = 1 - timer / Math.max(0.01, maxTimer);
  const alpha =
    prog < 0.18 ? prog / 0.18 : prog > 0.72 ? Math.max(0, (1 - prog) / 0.28) : 1;

  c.save();
  c.globalAlpha = alpha;

  const burnGlow = c.createRadialGradient(
    w / 2,
    h * 0.45,
    10,
    w / 2,
    h * 0.45,
    175
  );
  burnGlow.addColorStop(0, `${glowHex}6e`);
  burnGlow.addColorStop(0.55, 'rgba(245, 158, 11, 0.24)');
  burnGlow.addColorStop(1, 'transparent');
  c.fillStyle = burnGlow;
  c.fillRect(0, h * 0.28, w, 215);

  c.textAlign = 'center';
  c.textBaseline = 'middle';

  const burnGrad = c.createLinearGradient(0, h * 0.38, 0, h * 0.5);
  burnGrad.addColorStop(0, '#fffbeb');
  burnGrad.addColorStop(0.38, '#fde047');
  burnGrad.addColorStop(0.72, '#fb923c');
  burnGrad.addColorStop(1, glowHex);

  c.font = '900 56px "Cormorant Garamond", Manrope, serif';
  c.strokeStyle = '#7f1d1d';
  c.lineWidth = 7;
  c.strokeText(headline, w / 2, h * 0.44);
  c.fillStyle = burnGrad;
  c.fillText(headline, w / 2, h * 0.44);

  c.font = '800 13px Manrope, sans-serif';
  c.fillStyle = '#fecdd3';
  c.fillText(subline, w / 2, h * 0.515);
  c.restore();
}

export function drawGermanFlag(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale: number,
  wavePhase: number,
  ripProgress: number // 0 = intact, 0..1 = tearing apart & falling
) {
  c.save();
  c.translate(x, y);
  c.scale(scale, scale);

  // Brass pole & finial
  c.strokeStyle = '#d6b48c';
  c.lineWidth = 4;
  c.lineCap = 'round';
  c.beginPath();
  c.moveTo(0, -34);
  c.lineTo(0, 42);
  c.stroke();
  c.fillStyle = '#fbbf24';
  c.beginPath();
  c.arc(0, -37, 4.5, 0, Math.PI * 2);
  c.fill();

  const fw = 48;
  const fh = 30;
  const colors = ['#1c1917', '#dc2626', '#facc15'];

  if (ripProgress <= 0.02) {
    const wave = Math.sin(wavePhase) * 3;
    for (let s = 0; s < 3; s++) {
      c.fillStyle = colors[s];
      c.beginPath();
      c.moveTo(2, -32 + s * (fh / 3));
      c.quadraticCurveTo(
        2 + fw * 0.5,
        -32 + s * (fh / 3) + wave,
        2 + fw,
        -32 + s * (fh / 3) - wave * 0.6
      );
      c.lineTo(2 + fw, -32 + (s + 1) * (fh / 3) - wave * 0.6);
      c.quadraticCurveTo(
        2 + fw * 0.5,
        -32 + (s + 1) * (fh / 3) + wave,
        2,
        -32 + (s + 1) * (fh / 3)
      );
      c.closePath();
      c.fill();
    }
    c.strokeStyle = 'rgba(255, 250, 242, 0.35)';
    c.lineWidth = 1.2;
    c.strokeRect(2, -32, fw, fh);
  } else {
    // Torn tattered shreds flying off & dropping
    const drop = Math.min(1, ripProgress);
    for (let s = 0; s < 3; s++) {
      c.save();
      const spreadX = (s + 1) * drop * 18;
      const spreadY = drop * drop * 52 + (s - 1) * 8 * drop;
      c.globalAlpha = Math.max(0, 1 - drop * 0.85);
      c.translate(10 + spreadX, -28 + s * 10 + spreadY);
      c.rotate(drop * (s % 2 === 0 ? 1.1 : -0.9));
      c.fillStyle = colors[s];
      c.beginPath();
      c.moveTo(0, 0);
      c.lineTo(28, -2);
      c.lineTo(22, 9);
      c.lineTo(4, 10);
      c.closePath();
      c.fill();
      c.restore();
    }
  }
  c.restore();
}

export function drawPigCharacter(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  opts: {
    pose: 'wall' | 'hindlegs' | 'guard' | 'sword' | 'flying_boss';
    walkPhase?: number;
    cratePull?: number; // 0..1 lifting crate overhead
    big?: boolean;
    hitFlash?: boolean;
    angry?: boolean;
    wingsFlap?: number;
    staffIntact?: boolean;
    avatarId?: 'meff';
    hp?: number;
    maxHp?: number;
  }
) {
  const sc = opts.big ? 1.32 : 1;
  const flash = opts.hitFlash ?? false;
  const pink = flash ? '#ffffff' : '#f9a8d4';
  const pinkDark = flash ? '#fde68a' : '#db2777';
  const snoutColor = '#fbcfe8';

  c.save();
  c.translate(x, y);
  c.scale(sc, sc);

  // Flying boss angel/demon pig wings
  if (opts.pose === 'flying_boss') {
    const flap = Math.sin(opts.wingsFlap ?? 0) * 14;
    for (const side of [-1, 1]) {
      c.save();
      c.fillStyle = '#fdf2f8';
      c.strokeStyle = '#be185d';
      c.lineWidth = 2;
      c.beginPath();
      c.moveTo(side * 18, -6);
      c.quadraticCurveTo(side * 52, -34 + flap, side * 56, -4 + flap * 0.6);
      c.quadraticCurveTo(side * 42, 16, side * 18, 8);
      c.closePath();
      c.fill();
      c.stroke();
      c.restore();
    }
  }

  // Shadow
  c.fillStyle = 'rgba(15, 6, 10, 0.36)';
  c.beginPath();
  c.ellipse(0, 24, 18, 6, 0, 0, Math.PI * 2);
  c.fill();

  // Legs / Hindlegs stance
  const step = Math.sin((opts.walkPhase ?? 0) * 12) * 4;
  c.fillStyle = pinkDark;
  if (opts.pose === 'hindlegs') {
    c.fillRect(-10, 10, 7, 15);
    c.fillRect(3, 10, 7, 15);
  } else if (opts.pose !== 'wall') {
    c.fillRect(-11, 10 + Math.max(-2, step * 0.5), 7, 13);
    c.fillRect(4, 10 + Math.max(-2, -step * 0.5), 7, 13);
  }

  // Plump pig torso
  c.fillStyle = opts.pose === 'sword' || opts.pose === 'guard' ? '#7f1d1d' : pink;
  c.strokeStyle = pinkDark;
  c.lineWidth = 2.2;
  c.beginPath();
  c.ellipse(0, 4, 16, 14, 0, 0, Math.PI * 2);
  c.fill();
  c.stroke();

  // Arms + equipment
  const pull = opts.cratePull ?? 0;
  c.strokeStyle = pink;
  c.lineWidth = 5.5;
  c.lineCap = 'round';
  c.beginPath();
  c.moveTo(-14, 0);
  c.lineTo(-20, -2 - pull * 18);
  c.moveTo(14, 0);
  c.lineTo(20, -2 - pull * 18);
  c.stroke();

  if (opts.pose === 'hindlegs') {
    // Holding bow
    c.strokeStyle = '#fbbf24';
    c.lineWidth = 2.6;
    c.beginPath();
    c.arc(16, -2, 11, -Math.PI * 0.45, Math.PI * 0.45);
    c.stroke();
  } else if (opts.pose === 'sword') {
    // Raised steel blade
    c.fillStyle = '#e2e8f0';
    c.strokeStyle = '#fbbf24';
    c.lineWidth = 1.4;
    c.beginPath();
    c.roundRect(17, -22, 5, 22, 2);
    c.fill();
    c.stroke();
  } else if (opts.pose === 'flying_boss') {
    // Skull Staff held in right hand!
    c.strokeStyle = '#78350f';
    c.lineWidth = 4;
    c.beginPath();
    c.moveTo(22, -26);
    c.lineTo(20, 22);
    c.stroke();
    if (opts.staffIntact) {
      // Glowing Skull head atop staff
      c.fillStyle = '#fffaf2';
      c.strokeStyle = '#fb7185';
      c.lineWidth = 1.8;
      c.beginPath();
      c.arc(22, -30, 9.5, 0, Math.PI * 2);
      c.fill();
      c.stroke();
      c.fillStyle = '#1c1917';
      c.beginPath();
      c.arc(19, -31, 2.2, 0, Math.PI * 2);
      c.arc(25, -31, 2.2, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = '#f43f5e';
      c.beginPath();
      c.arc(19, -31, 1, 0, Math.PI * 2);
      c.arc(25, -31, 1, 0, Math.PI * 2);
      c.fill();
    }
  }

  // Pig ears
  c.fillStyle = pink;
  c.strokeStyle = pinkDark;
  c.lineWidth = 1.8;
  for (const side of [-1, 1]) {
    c.beginPath();
    c.moveTo(side * 8, -22);
    c.lineTo(side * 16, -30);
    c.lineTo(side * 15, -16);
    c.closePath();
    c.fill();
    c.stroke();
  }

  // Head (either Meff avatar on flying boss or classic pig snout!)
  if (opts.avatarId) {
    drawCharacterAvatarOnCanvas(c, 0, -14, 15.5, opts.avatarId, {
      ringColor: '#fb7185',
      angry: opts.angry,
      hitFlash: flash,
      hideLabel: true,
    });
  } else {
    c.fillStyle = pink;
    c.strokeStyle = pinkDark;
    c.lineWidth = 2;
    c.beginPath();
    c.arc(0, -13, 12.5, 0, Math.PI * 2);
    c.fill();
    c.stroke();

    // Snout
    c.fillStyle = snoutColor;
    c.beginPath();
    c.ellipse(0, -10, 6.8, 4.8, 0, 0, Math.PI * 2);
    c.fill();
    c.stroke();
    c.fillStyle = '#9f1239';
    c.beginPath();
    c.arc(-2.4, -10, 1.4, 0, Math.PI * 2);
    c.arc(2.4, -10, 1.4, 0, Math.PI * 2);
    c.fill();

    // Eyes
    c.fillStyle = '#1c1917';
    c.beginPath();
    c.arc(-4.5, -16, 1.8, 0, Math.PI * 2);
    c.arc(4.5, -16, 1.8, 0, Math.PI * 2);
    c.fill();
  }

  // Overhead HP bar if multi-HP
  if (opts.maxHp && opts.maxHp > 1 && opts.hp !== undefined) {
    const bw = Math.min(44, opts.maxHp * 7);
    c.fillStyle = '#2b1819';
    c.fillRect(-bw / 2, -36, bw, 4.5);
    c.fillStyle = '#fb7185';
    c.fillRect(-bw / 2, -36, (bw * Math.max(0, opts.hp)) / opts.maxHp, 4.5);
  }

  c.restore();
}

export function drawNyanCatPlayer(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  vy: number,
  time: number,
  profile: PlayerProfile
) {
  const accent = getPlayerAvatarFrameColor(profile);
  const bob = Math.sin(time * 16) * 2;
  const tilt = Math.max(-0.32, Math.min(0.32, vy * 0.001));

  c.save();
  c.translate(x, y);
  c.rotate(tilt);

  // Fluttering cat paws & tail
  const tailWag = Math.sin(time * 18) * 5;
  c.strokeStyle = '#94a3b8';
  c.lineWidth = 4.5;
  c.lineCap = 'round';
  c.beginPath();
  c.moveTo(-20, 2);
  c.quadraticCurveTo(-29, tailWag - 4, -33, tailWag);
  c.stroke();

  c.fillStyle = accent;
  c.beginPath();
  c.roundRect(-14, 12 + bob * 0.4, 6, 6, 2);
  c.roundRect(4, 12 - bob * 0.4, 6, 6, 2);
  c.fill();

  // Signature Pop-Tart toast body colored to avatar frame!
  c.fillStyle = '#f5d0a9';
  c.strokeStyle = '#451a03';
  c.lineWidth = 2;
  c.beginPath();
  c.roundRect(-22, -14, 34, 27, 6);
  c.fill();
  c.stroke();

  // Frosting center tinted dynamically with player's avatar color
  c.fillStyle = accent;
  c.beginPath();
  c.roundRect(-18, -10, 26, 19, 5);
  c.fill();

  // Frosting sprinkles
  c.fillStyle = '#fffbeb';
  for (const [sx, sy] of [
    [-12, -4],
    [-4, -6],
    [-14, 3],
    [-2, 4],
    [-8, 0],
  ]) {
    c.beginPath();
    c.arc(sx, sy, 1.5, 0, Math.PI * 2);
    c.fill();
  }

  // Cat Ears + Player Avatar Face inset at bow of Nyan Cat!
  c.fillStyle = accent;
  c.strokeStyle = '#fffaf2';
  c.lineWidth = 1.6;
  c.beginPath();
  c.moveTo(6, -12);
  c.lineTo(10, -24);
  c.lineTo(16, -13);
  c.closePath();
  c.fill();
  c.stroke();
  c.beginPath();
  c.moveTo(16, -12);
  c.lineTo(22, -24);
  c.lineTo(24, -10);
  c.closePath();
  c.fill();
  c.stroke();

  drawPlayerAvatarOnCanvas(c, 15, -1 + bob * 0.3, 13.5, profile);
  c.restore();
}

export function drawEvilNyanClone(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  vy: number,
  time: number,
  profile: PlayerProfile
) {
  const bob = Math.sin(time * 18) * 2.2;
  const tilt = Math.max(-0.34, Math.min(0.34, -vy * 0.001));

  c.save();
  c.translate(x, y);
  c.rotate(tilt);

  // Dark crimson aura behind evil cat clone
  c.fillStyle = 'rgba(220, 38, 38, 0.22)';
  c.beginPath();
  c.ellipse(0, 0, 34, 24, 0, 0, Math.PI * 2);
  c.fill();

  // Dark shadow rainbow trail behind clone (extends to right since clone flies left)
  const darkTrail = ['#991b1b', '#c2410c', '#6b21a8', '#312e81'];
  for (let i = 0; i < darkTrail.length; i++) {
    c.strokeStyle = darkTrail[i];
    c.lineWidth = 3.2;
    c.beginPath();
    c.moveTo(18, (i - 1.5) * 4.5);
    c.quadraticCurveTo(32, (i - 1.5) * 4.5 + Math.sin(time * 14 + i) * 4, 46, (i - 1.5) * 4.5);
    c.stroke();
  }

  // Tail & Paws
  const tailWag = Math.sin(time * 20) * 5;
  c.strokeStyle = '#4c0519';
  c.lineWidth = 4.5;
  c.lineCap = 'round';
  c.beginPath();
  c.moveTo(20, 2);
  c.quadraticCurveTo(29, tailWag - 4, 33, tailWag);
  c.stroke();

  c.fillStyle = '#e11d48';
  c.beginPath();
  c.roundRect(-10, 12 + bob * 0.4, 6, 6, 2);
  c.roundRect(8, 12 - bob * 0.4, 6, 6, 2);
  c.fill();

  // Dark burnt Nyan Pop-Tart torso
  c.fillStyle = '#291521';
  c.strokeStyle = '#ef4444';
  c.lineWidth = 2;
  c.beginPath();
  c.roundRect(-12, -14, 34, 27, 6);
  c.fill();
  c.stroke();

  // Wicked dark crimson frosting
  c.fillStyle = '#7f1d1d';
  c.beginPath();
  c.roundRect(-8, -10, 26, 19, 5);
  c.fill();

  // Frosting ember sprinkles
  c.fillStyle = '#fde047';
  for (const [sx, sy] of [
    [-2, -4],
    [6, -6],
    [0, 3],
    [10, 4],
    [4, 0],
  ]) {
    c.beginPath();
    c.arc(sx, sy, 1.5, 0, Math.PI * 2);
    c.fill();
  }

  // Wicked Cat Ears + Horns facing left toward player
  c.fillStyle = '#991b1b';
  c.strokeStyle = '#fca5a5';
  c.lineWidth = 1.6;
  c.beginPath();
  c.moveTo(-6, -12);
  c.lineTo(-10, -25);
  c.lineTo(-16, -13);
  c.closePath();
  c.fill();
  c.stroke();
  c.beginPath();
  c.moveTo(-16, -12);
  c.lineTo(-22, -25);
  c.lineTo(-24, -10);
  c.closePath();
  c.fill();
  c.stroke();

  drawPlayerAvatarOnCanvas(c, -15, -1 + bob * 0.3, 13.5, profile, {
    hitFlash: Math.floor(time * 8) % 2 === 0,
  });

  // Glowing angry red eyes + furrowed eyebrows over avatar
  c.fillStyle = '#fef08a';
  c.beginPath();
  c.arc(-19, -3 + bob * 0.3, 2.3, 0, Math.PI * 2);
  c.arc(-11, -3 + bob * 0.3, 2.3, 0, Math.PI * 2);
  c.fill();
  c.strokeStyle = '#ef4444';
  c.lineWidth = 2;
  c.beginPath();
  c.moveTo(-22, -7 + bob * 0.3);
  c.lineTo(-16, -4 + bob * 0.3);
  c.moveTo(-8, -7 + bob * 0.3);
  c.lineTo(-14, -4 + bob * 0.3);
  c.stroke();

  c.restore();
}

export function drawRabbitPlayer(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  hopBounce: number,
  profile: PlayerProfile
) {
  const accent = getPlayerAvatarFrameColor(profile);
  const stretchY = 1 + hopBounce * 0.16;
  const stretchX = 1 - hopBounce * 0.1;

  c.save();
  c.translate(x, y);

  // Shadow underneath
  c.fillStyle = 'rgba(0,0,0,0.34)';
  c.beginPath();
  c.ellipse(0, 14, 13 * stretchX, 5.5, 0, 0, Math.PI * 2);
  c.fill();

  c.translate(0, -hopBounce * 12);
  c.scale(stretchX, stretchY);

  // Fluffy white cotton tail
  c.fillStyle = '#fffaf2';
  c.beginPath();
  c.arc(0, 11, 5.5, 0, Math.PI * 2);
  c.fill();

  // Chubby Rabbit body with avatar-colored vest/collar
  c.fillStyle = '#f8fafc';
  c.strokeStyle = accent;
  c.lineWidth = 2.2;
  c.beginPath();
  c.ellipse(0, 4, 12, 11, 0, 0, Math.PI * 2);
  c.fill();
  c.stroke();

  // Little front paws
  c.fillStyle = '#fce7f3';
  c.beginPath();
  c.ellipse(-7, 10, 4, 2.8, 0, 0, Math.PI * 2);
  c.ellipse(7, 10, 4, 2.8, 0, 0, Math.PI * 2);
  c.fill();

  // Long Rabbit Ears behind avatar head
  for (const side of [-1, 1]) {
    c.save();
    c.translate(side * 6, -17);
    c.rotate(side * 0.16);
    c.fillStyle = '#fffaf2';
    c.strokeStyle = accent;
    c.lineWidth = 2;
    c.beginPath();
    c.ellipse(0, -6, 4.5, 11, 0, 0, Math.PI * 2);
    c.fill();
    c.stroke();
    c.fillStyle = '#f9a8d4';
    c.beginPath();
    c.ellipse(0, -6, 2.2, 6.5, 0, 0, Math.PI * 2);
    c.fill();
    c.restore();
  }

  // Player avatar centered on rabbit face!
  drawPlayerAvatarOnCanvas(c, 0, -5, 11.5, profile);
  c.restore();
}

export function drawDetailedSpiderEnemy(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  legPhase: number,
  scale = 1,
  hitFlash = false
) {
  c.save();
  c.translate(x, y);
  c.scale(scale, scale);

  // Drop shadow
  c.fillStyle = 'rgba(10, 4, 12, 0.46)';
  c.beginPath();
  c.ellipse(0, 15, 19, 7.5, 0, 0, Math.PI * 2);
  c.fill();

  // 8 3-segment spiked articulated legs with tarsus claws
  c.lineCap = 'round';
  c.lineJoin = 'round';
  for (const side of [-1, 1]) {
    for (let k = 0; k < 4; k++) {
      const spread = (k - 1.5) * 0.46;
      const step = Math.sin(legPhase * 12 + k * 1.45 + side) * 4.6;
      const rootX = side * 6;
      const rootY = spread * 5.5 + 3;
      const femurX = side * (16 + (k === 1 || k === 2 ? 5 : 1));
      const femurY = spread * 12 - 5;
      const tipX = side * (26 + (k === 1 || k === 2 ? 4 : 0));
      const tipY = spread * 24 + step;

      c.strokeStyle = hitFlash ? '#ffffff' : '#24053a';
      c.lineWidth = 3.6;
      c.beginPath();
      c.moveTo(rootX, rootY);
      c.lineTo(femurX, femurY);
      c.lineTo(tipX, tipY);
      c.stroke();

      c.strokeStyle = hitFlash ? '#ffffff' : '#a855f7';
      c.lineWidth = 1.4;
      c.beginPath();
      c.moveTo(rootX, rootY);
      c.lineTo(femurX, femurY);
      c.stroke();

      // Knee joint & claw tip
      c.fillStyle = hitFlash ? '#ffffff' : '#d946ef';
      c.beginPath();
      c.arc(femurX, femurY, 1.8, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = '#fef08a';
      c.beginPath();
      c.arc(tipX, tipY, 1.3, 0, Math.PI * 2);
      c.fill();
    }
  }

  // Segmented bulbous abdomen with arcane hourglass rune
  const abdGrad = c.createRadialGradient(-3, -10, 2, 0, -6, 15);
  abdGrad.addColorStop(0, hitFlash ? '#ffffff' : '#4c1d95');
  abdGrad.addColorStop(0.6, hitFlash ? '#ffffff' : '#1e1b2e');
  abdGrad.addColorStop(1, hitFlash ? '#ffffff' : '#0b0812');
  c.fillStyle = abdGrad;
  c.strokeStyle = '#c084fc';
  c.lineWidth = 1.8;
  c.beginPath();
  c.ellipse(0, -6, 13.5, 14.5, 0, 0, Math.PI * 2);
  c.fill();
  c.stroke();

  // Crimson hourglass & chitin banding
  c.fillStyle = hitFlash ? '#ffffff' : '#e11d48';
  c.beginPath();
  c.moveTo(-4.5, -13);
  c.lineTo(4.5, -13);
  c.lineTo(1.5, -7);
  c.lineTo(4.5, -1);
  c.lineTo(-4.5, -1);
  c.lineTo(-1.5, -7);
  c.closePath();
  c.fill();

  c.strokeStyle = '#e879f9';
  c.lineWidth = 1.6;
  c.beginPath();
  c.moveTo(-9, -9);
  c.quadraticCurveTo(0, -5, 9, -9);
  c.moveTo(-10, -2);
  c.quadraticCurveTo(0, 2, 10, -2);
  c.stroke();

  // Cephalothorax + 6 glowing eyes + chelicerae fangs & venom drops
  c.fillStyle = hitFlash ? '#ffffff' : '#2e1042';
  c.strokeStyle = '#a855f7';
  c.lineWidth = 1.6;
  c.beginPath();
  c.arc(0, 7, 9.2, 0, Math.PI * 2);
  c.fill();
  c.stroke();

  c.fillStyle = '#fb7185';
  for (const [ex, ey, er] of [
    [-4.8, 7.5, 1.8],
    [4.8, 7.5, 1.8],
    [-2.1, 10.2, 1.6],
    [2.1, 10.2, 1.6],
    [-6.2, 5.2, 1.1],
    [6.2, 5.2, 1.1],
  ]) {
    c.beginPath();
    c.arc(ex, ey, er, 0, Math.PI * 2);
    c.fill();
  }

  // Chelicerae fangs + dripping venom bead
  c.strokeStyle = '#fef08a';
  c.lineWidth = 2.1;
  c.beginPath();
  c.moveTo(-4, 14);
  c.quadraticCurveTo(-4.5, 18, -1.6, 20.5);
  c.moveTo(4, 14);
  c.quadraticCurveTo(4.5, 18, 1.6, 20.5);
  c.stroke();

  c.fillStyle = '#84cc16';
  c.beginPath();
  c.arc(-1.6, 21.5, 1.4, 0, Math.PI * 2);
  c.arc(1.6, 21.5, 1.4, 0, Math.PI * 2);
  c.fill();

  c.restore();
}

export function drawVoidBatImp(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  phase: number,
  scale = 1,
  hitFlash = false
) {
  const flap = Math.sin(phase * 14) * 0.42;
  c.save();
  c.translate(x, y);
  c.scale(scale, scale);

  // Drop shadow
  c.fillStyle = 'rgba(10, 4, 14, 0.36)';
  c.beginPath();
  c.ellipse(0, 17, 15, 5, 0, 0, Math.PI * 2);
  c.fill();

  // Scalloped bat wings with bone struts & glowing veins
  for (const side of [-1, 1]) {
    c.save();
    c.scale(side, 1);
    c.rotate(flap);

    c.fillStyle = hitFlash ? '#ffffff' : '#2e1065';
    c.strokeStyle = '#c084fc';
    c.lineWidth = 1.7;
    c.beginPath();
    c.moveTo(5, -2);
    c.quadraticCurveTo(18, -15, 29, -8);
    c.quadraticCurveTo(25, 2, 27, 9);
    c.quadraticCurveTo(19, 5, 15, 11);
    c.quadraticCurveTo(10, 6, 5, 8);
    c.closePath();
    c.fill();
    c.stroke();

    // Wing bone veins
    c.strokeStyle = hitFlash ? '#ffffff' : '#7e22ce';
    c.lineWidth = 1.3;
    c.beginPath();
    c.moveTo(6, -1);
    c.lineTo(27, -7);
    c.moveTo(15, -6);
    c.lineTo(25, 8);
    c.moveTo(12, -3);
    c.lineTo(15, 10);
    c.stroke();
    c.restore();
  }

  // Furred torso & clawed feet
  c.strokeStyle = '#fde047';
  c.lineWidth = 2;
  c.beginPath();
  c.moveTo(-4, 10);
  c.lineTo(-6, 15);
  c.moveTo(4, 10);
  c.lineTo(6, 15);
  c.stroke();

  const bodyGrad = c.createRadialGradient(-2, -3, 2, 0, 1, 12);
  bodyGrad.addColorStop(0, hitFlash ? '#ffffff' : '#581c87');
  bodyGrad.addColorStop(1, hitFlash ? '#ffffff' : '#1e0b36');
  c.fillStyle = bodyGrad;
  c.strokeStyle = '#e879f9';
  c.lineWidth = 1.8;
  c.beginPath();
  c.ellipse(0, 1, 9.5, 11, 0, 0, Math.PI * 2);
  c.fill();
  c.stroke();

  // Pointed horned bat ears
  for (const side of [-1, 1]) {
    c.fillStyle = hitFlash ? '#ffffff' : '#3b0764';
    c.beginPath();
    c.moveTo(side * 4, -8);
    c.lineTo(side * 10, -19);
    c.lineTo(side * 10, -5);
    c.closePath();
    c.fill();
    c.stroke();
  }

  // Glowing amber eyes & twin vampire fangs
  c.fillStyle = '#fbbf24';
  c.beginPath();
  c.ellipse(-3.6, -2, 2.2, 1.6, -0.25, 0, Math.PI * 2);
  c.ellipse(3.6, -2, 2.2, 1.6, 0.25, 0, Math.PI * 2);
  c.fill();

  c.fillStyle = '#fffbeb';
  c.beginPath();
  c.moveTo(-4, 4);
  c.lineTo(-2.5, 8);
  c.lineTo(-1, 4);
  c.moveTo(1, 4);
  c.lineTo(2.5, 8);
  c.lineTo(4, 4);
  c.fill();

  c.restore();
}

export function drawChitinScarab(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  phase: number,
  scale = 1,
  hitFlash = false
) {
  const wingSpread = 0.22 + Math.abs(Math.sin(phase * 18)) * 0.25;
  c.save();
  c.translate(x, y);
  c.scale(scale, scale);

  // Drop shadow
  c.fillStyle = 'rgba(6, 12, 10, 0.42)';
  c.beginPath();
  c.ellipse(0, 15, 15, 6, 0, 0, Math.PI * 2);
  c.fill();

  // 6 scurrying jointed beetle legs
  c.strokeStyle = hitFlash ? '#ffffff' : '#d97706';
  c.lineWidth = 2.4;
  c.lineCap = 'round';
  for (const side of [-1, 1]) {
    for (let k = 0; k < 3; k++) {
      const wiggle = Math.sin(phase * 15 + k * 1.9 + side) * 3;
      const ly = -5 + k * 6;
      c.beginPath();
      c.moveTo(side * 8, ly);
      c.lineTo(side * 15, ly - 2 + wiggle * 0.5);
      c.lineTo(side * 20, ly + 4 + wiggle);
      c.stroke();
    }
  }

  // Translucent fluttering inner wings beneath split carapace
  for (const side of [-1, 1]) {
    c.save();
    c.rotate(side * (wingSpread + 0.3));
    c.fillStyle = 'rgba(110, 231, 183, 0.35)';
    c.strokeStyle = 'rgba(167, 243, 208, 0.72)';
    c.lineWidth = 1.1;
    c.beginPath();
    c.ellipse(side * 10, -2, 11, 5, side * 0.25, 0, Math.PI * 2);
    c.fill();
    c.stroke();
    c.restore();
  }

  // Twin armored emerald-gold elytra wing shells
  for (const side of [-1, 1]) {
    c.save();
    c.rotate(side * wingSpread * 0.45);
    const shellGrad = c.createLinearGradient(0, -10, side * 12, 12);
    shellGrad.addColorStop(0, hitFlash ? '#ffffff' : '#10b981');
    shellGrad.addColorStop(0.55, hitFlash ? '#ffffff' : '#065f46');
    shellGrad.addColorStop(1, hitFlash ? '#ffffff' : '#022c22');
    c.fillStyle = shellGrad;
    c.strokeStyle = '#fbbf24';
    c.lineWidth = 1.7;
    c.beginPath();
    c.ellipse(side * 5.2, 0, 7, 13.5, side * 0.14, 0, Math.PI * 2);
    c.fill();
    c.stroke();
    c.restore();
  }

  // Ruby dorsal energy gem
  c.fillStyle = hitFlash ? '#fef08a' : '#f43f5e';
  c.strokeStyle = '#fde68a';
  c.lineWidth = 1.4;
  c.beginPath();
  c.moveTo(0, -7);
  c.lineTo(4.5, -1);
  c.lineTo(0, 6);
  c.lineTo(-4.5, -1);
  c.closePath();
  c.fill();
  c.stroke();

  // Horned mandibles & head
  c.fillStyle = hitFlash ? '#ffffff' : '#064e3b';
  c.strokeStyle = '#fbbf24';
  c.lineWidth = 1.5;
  c.beginPath();
  c.arc(0, 10, 6.5, 0, Math.PI * 2);
  c.fill();
  c.stroke();

  c.strokeStyle = '#fde047';
  c.lineWidth = 2.2;
  c.beginPath();
  c.moveTo(-4, 14);
  c.quadraticCurveTo(-7, 19, -2, 21);
  c.moveTo(4, 14);
  c.quadraticCurveTo(7, 19, 2, 21);
  c.stroke();

  c.fillStyle = '#fb7185';
  c.beginPath();
  c.arc(-2.5, 11, 1.5, 0, Math.PI * 2);
  c.arc(2.5, 11, 1.5, 0, Math.PI * 2);
  c.fill();

  c.restore();
}

export function drawDetailedCentipedeSegment(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  idx: number,
  angle: number,
  scale: number,
  wavePhase: number,
  hitFlash = false
) {
  c.save();
  c.translate(x, y);
  c.scale(scale, scale);
  c.rotate(angle);

  const isHead = idx === 0;
  const legKickA = Math.sin(wavePhase * 15 + idx * 0.9) * 4.8;
  const legKickB = Math.cos(wavePhase * 15 + idx * 0.9) * 4.2;

  // Twin pairs of 3-jointed spiked exoskeleton legs per segment
  c.lineCap = 'round';
  c.lineJoin = 'round';
  for (const side of [-1, 1]) {
    for (const [offX, kick] of [
      [-4, legKickA],
      [4, legKickB],
    ] as const) {
      c.strokeStyle = hitFlash ? '#ffffff' : '#4c0519';
      c.lineWidth = 3.1;
      c.beginPath();
      c.moveTo(offX, side * 9);
      c.lineTo(offX - 4, side * (16.5 + kick));
      c.lineTo(offX - 10, side * (22 + kick));
      c.stroke();

      c.strokeStyle = hitFlash ? '#ffffff' : '#e11d48';
      c.lineWidth = 1.2;
      c.beginPath();
      c.moveTo(offX, side * 9);
      c.lineTo(offX - 4, side * (16.5 + kick));
      c.stroke();

      c.fillStyle = '#fde047';
      c.beginPath();
      c.arc(offX - 10, side * (22 + kick), 1.3, 0, Math.PI * 2);
      c.fill();
    }
  }

  // Outer layered obsidian-crimson chitin armor plate
  const plateGrad = c.createRadialGradient(-2, -3, 2, 0, 0, isHead ? 18 : 15);
  plateGrad.addColorStop(
    0,
    hitFlash ? '#ffffff' : isHead ? '#881337' : idx % 2 === 0 ? '#4c0519' : '#6b0f2b'
  );
  plateGrad.addColorStop(1, hitFlash ? '#ffffff' : '#12050b');
  c.fillStyle = plateGrad;
  c.strokeStyle = isHead ? '#fda4af' : '#be123c';
  c.lineWidth = 2.2;
  c.beginPath();
  c.ellipse(0, 0, isHead ? 17.5 : 14.5, isHead ? 15 : 12.2, 0, 0, Math.PI * 2);
  c.fill();
  c.stroke();

  // Overlapping inner ridge & brass armor rivets
  c.strokeStyle = 'rgba(251, 191, 36, 0.55)';
  c.lineWidth = 1.4;
  c.beginPath();
  c.ellipse(-1, 0, isHead ? 11.5 : 9.5, isHead ? 10 : 8, 0, -Math.PI * 0.55, Math.PI * 0.55);
  c.stroke();

  c.fillStyle = '#fbbf24';
  for (const ry of [-8.5, 8.5]) {
    c.beginPath();
    c.arc(-2, ry, 1.4, 0, Math.PI * 2);
    c.fill();
  }

  // Glowing dorsal crystal spine node
  c.fillStyle = hitFlash ? '#fef08a' : isHead ? '#fb7185' : '#f43f5e';
  c.beginPath();
  c.moveTo(isHead ? 5 : 4, 0);
  c.lineTo(0, isHead ? 4.5 : 3.6);
  c.lineTo(isHead ? -5 : -4, 0);
  c.lineTo(0, isHead ? -4.5 : -3.6);
  c.closePath();
  c.fill();
  c.fillStyle = '#fef9c3';
  c.beginPath();
  c.arc(0, 0, isHead ? 2 : 1.5, 0, Math.PI * 2);
  c.fill();

  if (isHead) {
    // Segmented sensory antennae
    c.strokeStyle = '#fb7185';
    c.lineWidth = 1.8;
    for (const side of [-1, 1]) {
      c.beginPath();
      c.moveTo(10, side * 9);
      c.quadraticCurveTo(18, side * 16, 25, side * 14);
      c.stroke();
      c.fillStyle = '#fef08a';
      c.beginPath();
      c.arc(25, side * 14, 1.8, 0, Math.PI * 2);
      c.fill();
    }

    // Serrated venomous golden-ivory pincers
    c.strokeStyle = '#fde047';
    c.lineWidth = 2.8;
    c.beginPath();
    c.moveTo(13, -7);
    c.quadraticCurveTo(23, -10, 25, -2.5);
    c.moveTo(13, 7);
    c.quadraticCurveTo(23, 10, 25, 2.5);
    c.stroke();

    // Cluster of 4 glowing eyes
    c.fillStyle = '#fde047';
    for (const [ex, ey, er] of [
      [7, -5.5, 2.6],
      [7, 5.5, 2.6],
      [11, -3, 1.6],
      [11, 3, 1.6],
    ]) {
      c.beginPath();
      c.arc(ex, ey, er, 0, Math.PI * 2);
      c.fill();
    }
  }
  c.restore();
}

export function drawGermanSoldier(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  angle: number,
  walkPhase: number,
  hitFlash = false
) {
  const stride = Math.sin(walkPhase * 14) * 5;
  c.save();
  c.translate(x, y);

  // Drop shadow
  c.fillStyle = 'rgba(10, 10, 14, 0.42)';
  c.beginPath();
  c.ellipse(2, 4, 15, 13, 0, 0, Math.PI * 2);
  c.fill();

  c.save();
  c.rotate(angle);

  // Boots
  c.fillStyle = '#1c1917';
  c.beginPath();
  c.ellipse(5 + stride, -7, 6, 3.5, 0, 0, Math.PI * 2);
  c.ellipse(5 - stride, 7, 6, 3.5, 0, 0, Math.PI * 2);
  c.fill();

  // Field-grey Feldgrau uniform coat
  c.fillStyle = hitFlash ? '#ffffff' : '#576054';
  c.strokeStyle = '#292e27';
  c.lineWidth = 2;
  c.beginPath();
  c.roundRect(-9, -12, 18, 24, 7);
  c.fill();
  c.stroke();

  // Arms holding rifle
  c.fillStyle = hitFlash ? '#ffffff' : '#656e62';
  c.beginPath();
  c.roundRect(1, -14, 13, 5.5, 2.5);
  c.roundRect(2, 8.5, 14, 5.5, 2.5);
  c.fill();
  c.fillStyle = '#334155';
  c.fillRect(10, -2, 17, 4);
  c.fillStyle = '#78350f';
  c.fillRect(7, -1.5, 6, 3);

  // Iconic Stahlhelm steel helmet (top-down profile)
  c.fillStyle = hitFlash ? '#ffffff' : '#3f473c';
  c.strokeStyle = '#1e241c';
  c.lineWidth = 2;
  c.beginPath();
  c.arc(0, 0, 10.5, 0, Math.PI * 2);
  c.fill();
  c.stroke();
  // Red-white-black collar/shoulder trim
  c.fillStyle = '#dc2626';
  c.fillRect(-3, -10, 5, 2.5);
  c.fillRect(-3, 7.5, 5, 2.5);

  c.restore();
  c.restore();
}

export function drawArmoredPig(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  walkPhase: number,
  hitFlash: boolean,
  hp: number,
  maxHp: number,
  chieftain = false
) {
  const sc = chieftain ? 1.38 : 1.08;
  const step = Math.sin(walkPhase * 12) * 4;
  c.save();
  c.translate(x, y);
  c.scale(sc, sc);

  c.fillStyle = 'rgba(15, 6, 10, 0.38)';
  c.beginPath();
  c.ellipse(0, 23, 18, 6, 0, 0, Math.PI * 2);
  c.fill();

  // Steel-shod hooves
  c.fillStyle = hitFlash ? '#ffffff' : '#334155';
  c.fillRect(-10, 10 + Math.max(-2, step * 0.4), 7, 13);
  c.fillRect(3, 10 + Math.max(-2, -step * 0.4), 7, 13);

  // Iron chestplate torso
  c.fillStyle = hitFlash ? '#ffffff' : chieftain ? '#7f1d1d' : '#475569';
  c.strokeStyle = chieftain ? '#fbbf24' : '#cbd5e1';
  c.lineWidth = 2.4;
  c.beginPath();
  c.ellipse(0, 3, 16.5, 14, 0, 0, Math.PI * 2);
  c.fill();
  c.stroke();

  // Spiked pauldrons
  c.fillStyle = '#334155';
  c.beginPath();
  c.arc(-15, -4, 6, 0, Math.PI * 2);
  c.arc(15, -4, 6, 0, Math.PI * 2);
  c.fill();
  c.stroke();

  // Heavy shield & halberd
  c.fillStyle = chieftain ? '#b91c1c' : '#64748b';
  c.beginPath();
  c.roundRect(-21, -8, 8, 18, 3);
  c.fill();
  c.stroke();
  c.fillStyle = '#e2e8f0';
  c.fillRect(15, -18, 4.5, 24);
  c.fillStyle = '#f59e0b';
  c.beginPath();
  c.moveTo(15, -18);
  c.lineTo(25, -12);
  c.lineTo(15, -6);
  c.closePath();
  c.fill();

  // Pig head + Horned Iron Helm
  c.fillStyle = hitFlash ? '#ffffff' : '#f9a8d4';
  c.strokeStyle = '#be185d';
  c.lineWidth = 2;
  c.beginPath();
  c.arc(0, -13, 12, 0, Math.PI * 2);
  c.fill();
  c.stroke();

  // Helm cap + horns
  c.fillStyle = '#475569';
  c.beginPath();
  c.arc(0, -16, 12.2, Math.PI, 0);
  c.closePath();
  c.fill();
  c.strokeStyle = '#fef3c7';
  c.lineWidth = 2.5;
  c.beginPath();
  c.moveTo(-11, -18);
  c.quadraticCurveTo(-18, -24, -15, -29);
  c.moveTo(11, -18);
  c.quadraticCurveTo(18, -24, 15, -29);
  c.stroke();

  // Snout
  c.fillStyle = '#fbcfe8';
  c.beginPath();
  c.ellipse(0, -10, 6, 4.2, 0, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = '#9f1239';
  c.beginPath();
  c.arc(-2, -10, 1.3, 0, Math.PI * 2);
  c.arc(2, -10, 1.3, 0, Math.PI * 2);
  c.fill();

  if (maxHp > 1) {
    const bw = Math.min(44, maxHp * 6.5);
    c.fillStyle = '#1e1b18';
    c.fillRect(-bw / 2, -35, bw, 4.5);
    c.fillStyle = chieftain ? '#fbbf24' : '#38bdf8';
    c.fillRect(-bw / 2, -35, (bw * Math.max(0, hp)) / maxHp, 4.5);
  }
  c.restore();
}

export function drawDetailedStarfighter(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  tiltX: number,
  time: number,
  profile: PlayerProfile,
  laserGlow = false
) {
  const accent = getPlayerAvatarFrameColor(profile);
  c.save();
  c.translate(x, y);
  c.rotate(Math.max(-0.26, Math.min(0.26, tiltX)));

  // Twin plasma thrusters
  const flameH = 14 + Math.sin(time * 42) * 5;
  for (const tx of [-9, 9]) {
    c.fillStyle = laserGlow ? '#fef08a' : '#38bdf8';
    c.beginPath();
    c.moveTo(tx - 3.5, 22);
    c.lineTo(tx, 22 + flameH);
    c.lineTo(tx + 3.5, 22);
    c.closePath();
    c.fill();
  }

  // Swept wing cannons
  c.fillStyle = '#334155';
  c.fillRect(-26, 2, 4, 15);
  c.fillRect(22, 2, 4, 15);
  c.fillStyle = '#fb7185';
  c.fillRect(-25.5, 0, 3, 4);
  c.fillRect(22.5, 0, 3, 4);

  // Delta wing chassis
  c.fillStyle = accent;
  c.strokeStyle = '#fffaf2';
  c.lineWidth = 2;
  c.beginPath();
  c.moveTo(0, -30);
  c.lineTo(28, 16);
  c.lineTo(14, 22);
  c.lineTo(0, 14);
  c.lineTo(-14, 22);
  c.lineTo(-28, 16);
  c.closePath();
  c.fill();
  c.stroke();

  // Inner metallic plating
  c.fillStyle = '#1e293b';
  c.beginPath();
  c.moveTo(0, -22);
  c.lineTo(11, 12);
  c.lineTo(-11, 12);
  c.closePath();
  c.fill();

  drawPlayerAvatarOnCanvas(c, 0, 0, 11.5, profile);
  c.restore();
}

export function drawDreadnoughtMiniBoss(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  hp: number,
  maxHp: number,
  chargeRatio: number,
  hitFlash: boolean,
  time: number,
  avatarId: CharacterId = 'meff'
) {
  const ratio = Math.max(0, hp / Math.max(1, maxHp));
  const dmgTier = ratio <= 0.25 ? 3 : ratio <= 0.5 ? 2 : ratio <= 0.78 ? 1 : 0;

  c.save();
  c.translate(x, y);

  // Rear heavy plasma thruster plumes
  const thrustH = 14 + Math.sin(time * 32 + x) * 5;
  for (const tx of [-54, -22, 22, 54]) {
    c.fillStyle = 'rgba(56, 189, 248, 0.35)';
    c.beginPath();
    c.moveTo(tx - 6, -42);
    c.lineTo(tx, -42 - thrustH * 1.3);
    c.lineTo(tx + 6, -42);
    c.closePath();
    c.fill();
    c.fillStyle = '#fde047';
    c.beginPath();
    c.moveTo(tx - 3, -42);
    c.lineTo(tx, -42 - thrustH * 0.7);
    c.lineTo(tx + 3, -42);
    c.closePath();
    c.fill();
  }

  // Swept heavy outer dreadnought wings with glowing armor trims
  c.fillStyle = hitFlash ? '#ffffff' : '#1e1024';
  c.strokeStyle = '#fbbf24';
  c.lineWidth = 2.4;
  c.beginPath();
  c.moveTo(-40, -28);
  c.lineTo(-104, -10);
  c.lineTo(-92, 24);
  c.lineTo(-44, 18);
  c.closePath();
  c.fill();
  c.stroke();

  c.beginPath();
  c.moveTo(40, -28);
  c.lineTo(104, -10);
  c.lineTo(92, 24);
  c.lineTo(44, 18);
  c.closePath();
  c.fill();
  c.stroke();

  // Heavy side nacelles + armored hull
  c.fillStyle = hitFlash ? '#ffffff' : '#31132b';
  c.strokeStyle = '#fb7185';
  c.lineWidth = 2.8;
  c.beginPath();
  c.moveTo(0, 58);
  c.lineTo(-78, 12);
  c.lineTo(-88, -28);
  c.lineTo(-34, -44);
  c.lineTo(34, -44);
  c.lineTo(88, -28);
  c.lineTo(78, 12);
  c.closePath();
  c.fill();
  c.stroke();

  // Inner armor Citadel deck + glowing reactor veins
  c.fillStyle = hitFlash ? '#fde68a' : '#4c1d3d';
  c.beginPath();
  c.roundRect(-42, -34, 84, 52, 12);
  c.fill();
  c.stroke();

  c.strokeStyle = 'rgba(251, 191, 36, 0.5)';
  c.lineWidth = 1.6;
  c.beginPath();
  c.moveTo(-82, -6);
  c.lineTo(-42, -6);
  c.moveTo(82, -6);
  c.lineTo(42, -6);
  c.stroke();

  // Progressive structural holes & hull fractures as HP drops!
  if (dmgTier >= 1) {
    c.strokeStyle = '#0f070c';
    c.lineWidth = 2.6;
    c.beginPath();
    c.moveTo(-56, -12);
    c.lineTo(-38, -2);
    c.lineTo(-46, 12);
    c.stroke();
    c.fillStyle = '#090407';
    c.beginPath();
    c.arc(-44, -6, 7.5, 0, Math.PI * 2);
    c.fill();
  }
  if (dmgTier >= 2) {
    c.strokeStyle = '#fb923c';
    c.lineWidth = 2.4;
    c.beginPath();
    c.moveTo(48, -18);
    c.lineTo(34, -2);
    c.lineTo(44, 15);
    c.stroke();
    c.fillStyle = '#090407';
    c.beginPath();
    c.arc(42, -4, 9.5, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = 'rgba(251, 146, 60, 0.7)';
    c.beginPath();
    c.arc(42, -4, 4 + Math.sin(time * 18) * 1.5, 0, Math.PI * 2);
    c.fill();
  }
  if (dmgTier >= 3) {
    c.fillStyle = '#090407';
    c.beginPath();
    c.arc(-16, 14, 9, 0, Math.PI * 2);
    c.arc(18, -20, 8, 0, Math.PI * 2);
    c.fill();
    c.strokeStyle = '#fde047';
    c.lineWidth = 2;
    c.beginPath();
    c.moveTo(-22, -26);
    c.lineTo(-4, -8);
    c.lineTo(14, 16);
    c.stroke();
  }

  // Quad side & wing cannons
  for (const cx of [-82, -56, 56, 82]) {
    c.fillStyle = '#94a3b8';
    c.fillRect(cx - 4.5, 10, 9, 20);
    c.fillStyle = chargeRatio > 0.4 ? '#fde047' : '#ef4444';
    c.beginPath();
    c.arc(cx, 30, 3.8 + chargeRatio * 2.6, 0, Math.PI * 2);
    c.fill();
  }

  // Central Super-Laser Core + Boss Avatar
  if (chargeRatio > 0.05) {
    c.fillStyle = `rgba(251, 113, 133, ${0.35 + chargeRatio * 0.5})`;
    c.beginPath();
    c.arc(0, 48, 8 + chargeRatio * 14, 0, Math.PI * 2);
    c.fill();
  }
  drawCharacterAvatarOnCanvas(c, 0, -6, 20, avatarId, {
    ringColor: dmgTier >= 2 ? '#ef4444' : '#fb7185',
    angry: true,
    hitFlash,
    hideLabel: true,
  });

  // HP Bar above Dreadnought
  const bw = 114;
  c.fillStyle = '#1f0b14';
  c.fillRect(-bw / 2, -56, bw, 7);
  c.fillStyle = dmgTier >= 2 ? '#ef4444' : '#f472b6';
  c.fillRect(-bw / 2, -56, bw * ratio, 7);
  c.strokeStyle = '#fecdd3';
  c.lineWidth = 1.2;
  c.strokeRect(-bw / 2, -56, bw, 7);

  c.restore();
}

export function drawHaremBedroomBackground(
  c: CanvasRenderingContext2D,
  worldW: number,
  worldH: number,
  time: number
) {
  // Warm crimson velvet marble floor
  c.fillStyle = '#33141c';
  c.fillRect(0, 0, worldW, worldH);

  // Subtle marble floor tiles
  c.strokeStyle = 'rgba(253, 224, 166, 0.06)';
  c.lineWidth = 1.5;
  for (let gx = 0; gx <= worldW; gx += 64) {
    c.beginPath();
    c.moveTo(gx, 0);
    c.lineTo(gx, worldH);
    c.stroke();
  }
  for (let gy = 0; gy <= worldH; gy += 64) {
    c.beginPath();
    c.moveTo(0, gy);
    c.lineTo(worldW, gy);
    c.stroke();
  }

  // Royal Canopy Four-Poster Bed tucked neatly at top-center rear!
  const bedW = 240;
  const bedH = 118;
  const bx = (worldW - bedW) / 2;
  const by = 46;

  // Rug beneath bed & center floor
  c.fillStyle = '#6b1d30';
  c.strokeStyle = '#f59e0b';
  c.lineWidth = 3;
  c.beginPath();
  c.roundRect(worldW / 2 - 190, by + 30, 380, 310, 24);
  c.fill();
  c.stroke();
  c.strokeStyle = '#fde047';
  c.lineWidth = 1.4;
  c.strokeRect(worldW / 2 - 176, by + 44, 352, 282);

  // Wooden Headboard & Frame
  c.fillStyle = '#5c2c16';
  c.strokeStyle = '#fbbf24';
  c.lineWidth = 2.6;
  c.beginPath();
  c.roundRect(bx, by, bedW, bedH, 12);
  c.fill();
  c.stroke();

  // Crimson Satin Blanket & Sheets
  c.fillStyle = '#be123c';
  c.beginPath();
  c.roundRect(bx + 10, by + 34, bedW - 20, bedH - 42, 8);
  c.fill();
  c.fillStyle = '#fff1f2';
  c.fillRect(bx + 10, by + 26, bedW - 20, 14);

  // Heart Cushions & Silk Pillows
  for (const px of [bx + 54, bx + bedW - 54]) {
    c.fillStyle = '#fde68a';
    c.strokeStyle = '#d97706';
    c.lineWidth = 1.6;
    c.beginPath();
    c.roundRect(px - 28, by + 10, 56, 22, 7);
    c.fill();
    c.stroke();
  }
  drawHeartShape(c, worldW / 2, by + 70, 28, '#fda4af');

  // Four-poster gold pillars + draped velvet canopy curtains
  for (const [cx, cy] of [
    [bx + 4, by + 4],
    [bx + bedW - 4, by + 4],
    [bx + 4, by + bedH - 4],
    [bx + bedW - 4, by + bedH - 4],
  ]) {
    c.fillStyle = '#fbbf24';
    c.beginPath();
    c.arc(cx, cy, 8, 0, Math.PI * 2);
    c.fill();
  }

  // Flickering Warm Wall Sconces / Candelabras on sides
  for (const lx of [76, worldW - 76]) {
    for (const ly of [180, worldH - 180]) {
      const flk = Math.sin(time * 12 + lx + ly) * 2.5;
      c.fillStyle = 'rgba(251, 191, 36, 0.16)';
      c.beginPath();
      c.arc(lx, ly, 36 + flk, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = '#d97706';
      c.beginPath();
      c.arc(lx, ly, 7, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = '#fef08a';
      c.beginPath();
      c.arc(lx, ly - 1, 4, 0, Math.PI * 2);
      c.fill();
    }
  }
}

export interface ColiseumProp {
  kind: 'pillar' | 'table' | 'bench' | 'statue';
  x: number;
  y: number;
  w: number;
  h: number;
}

export function drawColiseumProps(
  c: CanvasRenderingContext2D,
  props: ColiseumProp[],
  time: number
) {
  for (const p of props) {
    c.save();
    if (p.kind === 'pillar') {
      c.fillStyle = 'rgba(0,0,0,0.34)';
      c.beginPath();
      c.ellipse(p.x + p.w * 0.5, p.y + p.h * 0.65, p.w * 0.62, p.h * 0.45, 0, 0, Math.PI * 2);
      c.fill();

      c.fillStyle = '#d6c7b2';
      c.strokeStyle = '#78624f';
      c.lineWidth = 2.4;
      c.beginPath();
      c.roundRect(p.x, p.y, p.w, p.h, 12);
      c.fill();
      c.stroke();

      c.fillStyle = '#f5efe6';
      c.beginPath();
      c.arc(p.x + p.w / 2, p.y + p.h / 2, p.w * 0.32, 0, Math.PI * 2);
      c.fill();
    } else if (p.kind === 'table') {
      c.fillStyle = 'rgba(0,0,0,0.32)';
      c.fillRect(p.x + 4, p.y + 5, p.w, p.h);
      c.fillStyle = '#7c4527';
      c.strokeStyle = '#d97706';
      c.lineWidth = 2;
      c.beginPath();
      c.roundRect(p.x, p.y, p.w, p.h, 6);
      c.fill();
      c.stroke();
      // Feast plates & chalice
      c.fillStyle = '#fef3c7';
      c.beginPath();
      c.arc(p.x + p.w * 0.3, p.y + p.h * 0.5, 5, 0, Math.PI * 2);
      c.arc(p.x + p.w * 0.72, p.y + p.h * 0.5, 4.5, 0, Math.PI * 2);
      c.fill();
    } else if (p.kind === 'bench') {
      c.fillStyle = '#5c341d';
      c.strokeStyle = '#b45309';
      c.lineWidth = 1.8;
      c.beginPath();
      c.roundRect(p.x, p.y, p.w, p.h, 4);
      c.fill();
      c.stroke();
    } else {
      // Crystal Torch Brazier Statue
      const pulse = 1 + Math.sin(time * 8 + p.x) * 0.12;
      c.fillStyle = 'rgba(244, 114, 182, 0.2)';
      c.beginPath();
      c.arc(p.x + p.w / 2, p.y + p.h / 2, 28 * pulse, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = '#475569';
      c.strokeStyle = '#f472b6';
      c.lineWidth = 2;
      c.beginPath();
      c.roundRect(p.x, p.y, p.w, p.h, 8);
      c.fill();
      c.stroke();
      drawCrystalGem(c, p.x + p.w / 2, p.y + p.h / 2, 8, time * 5);
    }
    c.restore();
  }
}

export function drawCobblestoneFloor(
  c: CanvasRenderingContext2D,
  w: number,
  h: number,
  startY: number,
  opts?: { base?: string; tileA?: string; tileB?: string; seam?: string; seedOffset?: number }
) {
  const base = opts?.base ?? '#251a19';
  const tileA = opts?.tileA ?? 'rgba(255, 240, 220, 0.045)';
  const tileB = opts?.tileB ?? 'rgba(0, 0, 0, 0.14)';
  const seam = opts?.seam ?? 'rgba(245, 200, 150, 0.08)';
  c.fillStyle = base;
  c.fillRect(0, startY, w, h - startY);

  const rowH = 38;
  const colW = 68;
  for (let row = 0; startY + row * rowH < h; row++) {
    const y = startY + row * rowH;
    const shift = (row % 2) * (colW * 0.5);
    for (let col = -1; col * colW + shift < w; col++) {
      const x = col * colW + shift;
      const hash = ((row * 31 + col * 17 + (opts?.seedOffset ?? 0)) & 7);
      c.fillStyle = hash < 3 ? tileA : hash > 5 ? tileB : 'transparent';
      if (c.fillStyle !== 'transparent') {
        c.beginPath();
        c.roundRect(x + 3, y + 3, colW - 6, rowH - 6, 5);
        c.fill();
      }
      c.strokeStyle = seam;
      c.lineWidth = 1.2;
      c.beginPath();
      c.roundRect(x + 2, y + 2, colW - 4, rowH - 4, 5);
      c.stroke();
    }
  }
}

export function drawBrazier(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  time: number,
  flameHex = '#fb923c',
  glowHex = 'rgba(251, 191, 36, 0.34)'
) {
  const pulse = 1 + Math.sin(time * 11 + x * 0.1 + y * 0.07) * 0.14;
  const grad = c.createRadialGradient(x, y, 2, x, y, 42 * pulse);
  grad.addColorStop(0, glowHex);
  grad.addColorStop(1, 'transparent');
  c.fillStyle = grad;
  c.beginPath();
  c.arc(x, y, 42 * pulse, 0, Math.PI * 2);
  c.fill();

  c.fillStyle = '#3f3633';
  c.strokeStyle = '#d6a36b';
  c.lineWidth = 2;
  c.beginPath();
  c.arc(x, y, 10, 0, Math.PI * 2);
  c.fill();
  c.stroke();

  c.fillStyle = flameHex;
  c.beginPath();
  c.arc(x, y - 1, 5.2 * pulse, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = '#fef9c3';
  c.beginPath();
  c.arc(x, y - 2, 2.4, 0, Math.PI * 2);
  c.fill();
}

export function drawGothicCathedralHall(
  c: CanvasRenderingContext2D,
  worldW: number,
  worldH: number,
  time: number,
  phase: number,
  quakeActive: boolean
) {
  // Obsidian & pale weathered-gold Anor Londo floor slabs
  drawCobblestoneFloor(c, worldW, worldH, 118, {
    base: '#191218',
    tileA: 'rgba(214, 180, 118, 0.06)',
    tileB: 'rgba(8, 5, 10, 0.28)',
    seam: quakeActive ? 'rgba(244, 63, 94, 0.2)' : 'rgba(214, 175, 115, 0.09)',
  });

  // Upper Cathedral Nave Arch Wall & Glowing Stained Glass Rose Windows
  c.fillStyle = '#120c13';
  c.fillRect(0, 0, worldW, 122);
  c.fillStyle = '#291c24';
  c.fillRect(0, 112, worldW, 12);

  for (const wx of [130, 232, worldW * 0.5, worldW - 232, worldW - 130]) {
    const isCenter = Math.abs(wx - worldW * 0.5) < 5;
    const isMid = Math.abs(wx - 232) < 5 || Math.abs(wx - (worldW - 232)) < 5;
    const rad = isCenter ? 46 : isMid ? 22 : 30;
    const wy = isCenter ? 60 : isMid ? 68 : 64;
    const winGlow = c.createRadialGradient(wx, wy, 4, wx, wy, rad * 2.1);
    winGlow.addColorStop(
      0,
      phase >= 3 ? 'rgba(239, 68, 68, 0.38)' : 'rgba(245, 158, 11, 0.34)'
    );
    winGlow.addColorStop(1, 'transparent');
    c.fillStyle = winGlow;
    c.beginPath();
    c.arc(wx, wy, rad * 2.1, 0, Math.PI * 2);
    c.fill();

    c.fillStyle = phase >= 3 ? '#7f1d1d' : '#78350f';
    c.strokeStyle = '#d4a359';
    c.lineWidth = isMid ? 2 : 2.6;
    c.beginPath();
    c.arc(wx, wy, rad, 0, Math.PI * 2);
    c.fill();
    c.stroke();

    // Gothic stained glass spokes & warm ember core
    c.strokeStyle = '#1c1218';
    c.lineWidth = isMid ? 1.5 : 2;
    for (let s = 0; s < 8; s++) {
      const a = (s * Math.PI) / 4;
      c.beginPath();
      c.moveTo(wx, wy);
      c.lineTo(wx + Math.cos(a) * rad, wy + Math.sin(a) * rad);
      c.stroke();
    }
    c.fillStyle = phase >= 3 ? '#fb7185' : '#fde68a';
    c.beginPath();
    c.arc(wx, wy, rad * 0.28, 0, Math.PI * 2);
    c.fill();
  }

  // Grand Crimson & Gold Cathedral Carpet Runner leading to Simon's Cage & Lord's Dais
  const rugW = 186;
  c.fillStyle = '#4c1122';
  c.fillRect(worldW * 0.5 - rugW * 0.5, 118, rugW, worldH - 136);
  c.strokeStyle = '#d4a359';
  c.lineWidth = 3;
  c.strokeRect(worldW * 0.5 - rugW * 0.5, 118, rugW, worldH - 136);
  c.strokeStyle = 'rgba(253, 224, 71, 0.32)';
  c.lineWidth = 1.4;
  c.strokeRect(worldW * 0.5 - rugW * 0.5 + 8, 124, rugW - 16, worldH - 148);

  // Ornate Ritual Dais Ring beneath Lord Mouse
  c.save();
  c.strokeStyle = phase >= 3 ? 'rgba(244, 63, 94, 0.45)' : 'rgba(212, 163, 89, 0.35)';
  c.lineWidth = 4;
  c.beginPath();
  c.ellipse(worldW * 0.5, 224, 240, 74, 0, 0, Math.PI * 2);
  c.stroke();
  c.setLineDash([10, 8]);
  c.lineWidth = 2;
  c.beginPath();
  c.ellipse(worldW * 0.5, 224, 215, 62, 0, 0, Math.PI * 2);
  c.stroke();
  c.restore();

  // Flanking Outer & Inner Cathedral Nave Pillars + Flickering Iron Braziers
  c.strokeStyle = '#3c2a24';
  c.lineWidth = 14;
  c.strokeRect(7, 7, worldW - 14, worldH - 14);
  for (const px of [36, worldW - 36]) {
    for (const py of [150, 320, 490, worldH - 46]) {
      c.fillStyle = '#2d232a';
      c.strokeStyle = '#8a6b48';
      c.lineWidth = 2;
      c.beginPath();
      c.roundRect(px - 14, py - 14, 28, 28, 6);
      c.fill();
      c.stroke();
      drawBrazier(
        c,
        px,
        py,
        time,
        phase >= 3 ? '#fb7185' : '#fb923c',
        phase >= 3 ? 'rgba(244, 63, 94, 0.36)' : 'rgba(251, 191, 36, 0.32)'
      );
    }
  }
  for (const px of [worldW * 0.5 - 152, worldW * 0.5 + 152]) {
    for (const py of [156, 480]) {
      c.fillStyle = '#281e24';
      c.strokeStyle = '#8a6b48';
      c.lineWidth = 2;
      c.beginPath();
      c.roundRect(px - 12, py - 12, 24, 24, 6);
      c.fill();
      c.stroke();
      drawBrazier(
        c,
        px,
        py,
        time,
        phase >= 3 ? '#fb7185' : '#fb923c',
        phase >= 3 ? 'rgba(244, 63, 94, 0.34)' : 'rgba(251, 191, 36, 0.3)'
      );
    }
  }
}

export function drawDetailedKnife(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  angle: number,
  variant = 0,
  tipOffset = 0
) {
  c.save();
  c.translate(x, y);
  c.rotate(angle);
  c.translate(0, tipOffset);

  const bladeLeft =
    variant >= 5 ? '#fda4af' : variant >= 2 ? '#94a3b8' : '#cbd5e1';
  const bladeRight =
    variant >= 5 ? '#fff1f2' : variant >= 2 ? '#e0f2fe' : '#f8fafc';
  const gemColor =
    variant >= 5 ? '#f43f5e' : variant >= 2 ? '#38bdf8' : '#fde047';
  const guardFill = variant >= 5 ? '#b45309' : '#d97706';

  // Drop shadow along elongated silhouette
  c.fillStyle = 'rgba(0, 0, 0, 0.3)';
  c.beginPath();
  c.moveTo(2.2, -50);
  c.quadraticCurveTo(8, -28, 7.5, -10);
  c.lineTo(2.2, 21);
  c.lineTo(-4.5, -10);
  c.quadraticCurveTo(-5, -28, 2.2, -50);
  c.closePath();
  c.fill();

  // Sleek elongated double-edged blade (left & right bevel halves)
  c.fillStyle = bladeLeft;
  c.beginPath();
  c.moveTo(0, -52);
  c.quadraticCurveTo(-6.2, -31, -5.8, -11);
  c.lineTo(0, -11);
  c.closePath();
  c.fill();

  c.fillStyle = bladeRight;
  c.beginPath();
  c.moveTo(0, -52);
  c.quadraticCurveTo(6.2, -31, 5.8, -11);
  c.lineTo(0, -11);
  c.closePath();
  c.fill();

  // Crisp metallic edge highlight & central spine
  c.strokeStyle = 'rgba(255, 255, 255, 0.72)';
  c.lineWidth = 0.9;
  c.beginPath();
  c.moveTo(0, -51);
  c.quadraticCurveTo(5.6, -31, 5.2, -12);
  c.stroke();

  // Central engraved fuller & rune glint
  c.strokeStyle = 'rgba(51, 65, 85, 0.65)';
  c.lineWidth = 1.4;
  c.beginPath();
  c.moveTo(0, -42);
  c.lineTo(0, -14);
  c.stroke();

  c.fillStyle = gemColor;
  c.beginPath();
  c.moveTo(0, -21);
  c.lineTo(2.1, -17.5);
  c.lineTo(0, -14);
  c.lineTo(-2.1, -17.5);
  c.closePath();
  c.fill();

  // Winged ornate brass crossguard
  c.fillStyle = guardFill;
  c.strokeStyle = '#fef3c7';
  c.lineWidth = 1.1;
  c.beginPath();
  c.moveTo(-12.5, -13);
  c.quadraticCurveTo(-7, -9.5, 0, -10.5);
  c.quadraticCurveTo(7, -9.5, 12.5, -13);
  c.lineTo(10.5, -7.5);
  c.quadraticCurveTo(0, -6, -10.5, -7.5);
  c.closePath();
  c.fill();
  c.stroke();

  // Slender elongated leather-wrapped hilt
  c.fillStyle = '#5c2c16';
  c.beginPath();
  c.roundRect(-3.6, -7.5, 7.2, 22.5, 2.6);
  c.fill();
  c.strokeStyle = '#d97706';
  c.lineWidth = 1.15;
  for (let gy = -4; gy <= 11; gy += 4) {
    c.beginPath();
    c.moveTo(-3.3, gy);
    c.lineTo(3.3, gy + 1.8);
    c.stroke();
  }

  // Jeweled faceted pommel
  c.fillStyle = '#f59e0b';
  c.strokeStyle = '#fef3c7';
  c.lineWidth = 0.9;
  c.beginPath();
  c.arc(0, 18.5, 4.4, 0, Math.PI * 2);
  c.fill();
  c.stroke();
  c.fillStyle = gemColor;
  c.beginPath();
  c.arc(0, 18.5, 2.2, 0, Math.PI * 2);
  c.fill();

  c.restore();
}

export function drawMilkGlass(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  time: number
) {
  const bob = Math.sin(time * 5 + x * 0.04) * 2.5;
  c.save();
  c.translate(x, y + bob);

  // Warm soft highlight halo
  c.fillStyle = 'rgba(255, 251, 235, 0.2)';
  c.beginPath();
  c.arc(0, 0, 19, 0, Math.PI * 2);
  c.fill();

  // Striped straw sticking out
  c.strokeStyle = '#fb7185';
  c.lineWidth = 3;
  c.lineCap = 'round';
  c.beginPath();
  c.moveTo(4, -5);
  c.lineTo(9, -18);
  c.lineTo(14, -20);
  c.stroke();

  // Tall tapered glass outline
  c.fillStyle = 'rgba(186, 230, 253, 0.35)';
  c.strokeStyle = '#e0f2fe';
  c.lineWidth = 1.8;
  c.beginPath();
  c.moveTo(-9, -11);
  c.lineTo(9, -11);
  c.lineTo(7, 13);
  c.lineTo(-7, 13);
  c.closePath();
  c.fill();
  c.stroke();

  // Creamy milk fill inside
  const wave = Math.sin(time * 7 + x) * 1.1;
  c.fillStyle = '#fffef7';
  c.beginPath();
  c.moveTo(-8, -4 + wave);
  c.quadraticCurveTo(0, -6 - wave, 8, -4 + wave);
  c.lineTo(6.4, 11.5);
  c.lineTo(-6.4, 11.5);
  c.closePath();
  c.fill();

  // Glass condensation shine
  c.strokeStyle = 'rgba(255,255,255,0.75)';
  c.lineWidth = 1.6;
  c.beginPath();
  c.moveTo(-5.5, -8);
  c.lineTo(-4.2, 8);
  c.stroke();

  c.restore();
}

export function drawCookieBoost(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  time: number
) {
  const pulse = 1 + Math.sin(time * 7) * 0.08;
  c.save();
  c.translate(x, y);
  c.scale(pulse, pulse);

  // Golden turbo aura
  c.fillStyle = 'rgba(251, 191, 36, 0.28)';
  c.beginPath();
  c.arc(0, 0, 20, 0, Math.PI * 2);
  c.fill();

  // Baked golden cookie disc
  c.fillStyle = '#d97706';
  c.strokeStyle = '#fef3c7';
  c.lineWidth = 2;
  c.beginPath();
  c.arc(0, 0, 13, 0, Math.PI * 2);
  c.fill();
  c.stroke();

  c.fillStyle = '#f59e0b';
  c.beginPath();
  c.arc(-1, -1, 10, 0, Math.PI * 2);
  c.fill();

  // Chocolate chips
  c.fillStyle = '#451a03';
  for (const [cx, cy, cr] of [
    [-4.5, -4, 2.3],
    [4.5, -3.5, 2.1],
    [-2, 4.5, 2.5],
    [5, 4, 2],
    [0.5, -0.5, 1.8],
  ]) {
    c.beginPath();
    c.arc(cx, cy, cr, 0, Math.PI * 2);
    c.fill();
  }

  c.restore();
}

export function drawCandyHeal(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  time: number
) {
  const bob = Math.sin(time * 6 + y * 0.05) * 2.5;
  c.save();
  c.translate(x, y + bob);
  c.rotate(Math.sin(time * 3.5) * 0.14);

  // Soft healing green glow
  c.fillStyle = 'rgba(110, 231, 183, 0.28)';
  c.beginPath();
  c.arc(0, 0, 20, 0, Math.PI * 2);
  c.fill();

  // Twisted wrapper wings
  c.fillStyle = '#f472b6';
  c.strokeStyle = '#fff1f2';
  c.lineWidth = 1.4;
  for (const dir of [-1, 1]) {
    c.beginPath();
    c.moveTo(dir * 9, 0);
    c.lineTo(dir * 18, -7);
    c.lineTo(dir * 16, 0);
    c.lineTo(dir * 18, 7);
    c.closePath();
    c.fill();
    c.stroke();
  }

  // Swirled candy core
  c.fillStyle = '#fff1f2';
  c.strokeStyle = '#ec4899';
  c.lineWidth = 2;
  c.beginPath();
  c.ellipse(0, 0, 10.5, 8.5, 0, 0, Math.PI * 2);
  c.fill();
  c.stroke();

  c.strokeStyle = '#fb7185';
  c.lineWidth = 2.6;
  c.beginPath();
  c.moveTo(-5, -6);
  c.quadraticCurveTo(0, 0, -2, 7);
  c.moveTo(2, -7);
  c.quadraticCurveTo(5, 0, 3, 6);
  c.stroke();

  // Tiny '+' heal sparkle
  c.fillStyle = '#10b981';
  c.fillRect(-1.5, -15, 3, 7);
  c.fillRect(-3.5, -13, 7, 3);

  c.restore();
}

export function drawSpaceWorm(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  segments: number,
  phase: number
) {
  c.save();
  for (let i = segments - 1; i >= 0; i--) {
    const sx = x + i * 15;
    const sy = y + Math.sin(phase * 6 + i * 0.75) * 9;
    const r = Math.max(7, 14 - i * 0.9);
    const isHead = i === 0;

    c.fillStyle = isHead ? '#7e22ce' : i % 2 === 0 ? '#581c87' : '#3b0764';
    c.strokeStyle = isHead ? '#fde047' : '#e879f9';
    c.lineWidth = 2;
    c.beginPath();
    c.arc(sx, sy, r, 0, Math.PI * 2);
    c.fill();
    c.stroke();

    // Glowing dorsal bio-spine
    c.fillStyle = isHead ? '#fb7185' : '#38bdf8';
    c.beginPath();
    c.moveTo(sx - 3, sy - r + 1);
    c.lineTo(sx, sy - r - 6);
    c.lineTo(sx + 3, sy - r + 1);
    c.closePath();
    c.fill();

    if (isHead) {
      // Glowing amber eyes + snapping cosmic mandibles
      c.fillStyle = '#fde047';
      c.beginPath();
      c.arc(sx - 5, sy - 4, 2.5, 0, Math.PI * 2);
      c.arc(sx - 5, sy + 4, 2.5, 0, Math.PI * 2);
      c.fill();

      c.strokeStyle = '#fecdd3';
      c.lineWidth = 2.4;
      c.beginPath();
      c.moveTo(sx - 11, sy - 5);
      c.quadraticCurveTo(sx - 20, sy - 8, sx - 21, sy - 2);
      c.moveTo(sx - 11, sy + 5);
      c.quadraticCurveTo(sx - 20, sy + 8, sx - 21, sy + 2);
      c.stroke();
    }
  }
  c.restore();
}

export function drawSoccerBall(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  rot: number
) {
  c.save();
  c.translate(x, y);

  // Soft pitch shadow
  c.fillStyle = 'rgba(0,0,0,0.32)';
  c.beginPath();
  c.ellipse(2, 4, r, r * 0.85, 0, 0, Math.PI * 2);
  c.fill();

  // White sphere base
  c.fillStyle = '#f8fafc';
  c.strokeStyle = '#0f172a';
  c.lineWidth = 2;
  c.beginPath();
  c.arc(0, 0, r, 0, Math.PI * 2);
  c.fill();
  c.stroke();

  c.save();
  c.beginPath();
  c.arc(0, 0, r - 1, 0, Math.PI * 2);
  c.clip();
  c.rotate(rot);

  // Center black pentagon
  c.fillStyle = '#1e293b';
  c.beginPath();
  for (let k = 0; k < 5; k++) {
    const a = (k * Math.PI * 2) / 5 - Math.PI / 2;
    const px = Math.cos(a) * r * 0.42;
    const py = Math.sin(a) * r * 0.42;
    if (k === 0) c.moveTo(px, py);
    else c.lineTo(px, py);
  }
  c.closePath();
  c.fill();

  // Panel seams + outer pentagon patches
  c.strokeStyle = '#334155';
  c.lineWidth = 1.4;
  for (let k = 0; k < 5; k++) {
    const a = (k * Math.PI * 2) / 5 - Math.PI / 2;
    c.beginPath();
    c.moveTo(Math.cos(a) * r * 0.4, Math.sin(a) * r * 0.4);
    c.lineTo(Math.cos(a) * r * 0.86, Math.sin(a) * r * 0.86);
    c.stroke();

    c.fillStyle = '#1e293b';
    c.beginPath();
    c.arc(Math.cos(a) * r * 0.94, Math.sin(a) * r * 0.94, r * 0.28, 0, Math.PI * 2);
    c.fill();
  }
  c.restore();

  // Glossy specular highlight
  c.fillStyle = 'rgba(255,255,255,0.45)';
  c.beginPath();
  c.ellipse(-r * 0.34, -r * 0.34, r * 0.25, r * 0.14, -0.6, 0, Math.PI * 2);
  c.fill();

  c.restore();
}

export function drawWolfEnemy(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  walkPhase: number,
  hitFlash: boolean,
  dir: 1 | -1,
  hp = 2,
  maxHp = 2
) {
  const stride = Math.sin(walkPhase * 15) * 5;
  c.save();
  c.translate(x, y);
  c.scale(dir, 1);

  // Shadow
  c.fillStyle = 'rgba(0,0,0,0.34)';
  c.beginPath();
  c.ellipse(0, 16, 20, 6, 0, 0, Math.PI * 2);
  c.fill();

  // Bushy tail
  c.fillStyle = hitFlash ? '#ffffff' : '#475569';
  c.beginPath();
  c.moveTo(-14, -1);
  c.quadraticCurveTo(-28, -12 + stride * 0.4, -24, 3);
  c.closePath();
  c.fill();

  // Running legs
  c.strokeStyle = hitFlash ? '#ffffff' : '#334155';
  c.lineWidth = 4;
  c.lineCap = 'round';
  for (const [lx, off] of [
    [-9, stride],
    [-4, -stride],
    [8, -stride],
    [12, stride],
  ]) {
    c.beginPath();
    c.moveTo(lx, 4);
    c.lineTo(lx + off * 0.6, 15);
    c.stroke();
  }

  // Wolf body + spiked iron collar
  c.fillStyle = hitFlash ? '#ffffff' : '#64748b';
  c.strokeStyle = '#1e293b';
  c.lineWidth = 2;
  c.beginPath();
  c.ellipse(0, 1, 17, 9.5, 0, 0, Math.PI * 2);
  c.fill();
  c.stroke();

  // Spiky shoulder ruff
  c.fillStyle = hitFlash ? '#ffffff' : '#94a3b8';
  c.beginPath();
  c.moveTo(6, -8);
  c.lineTo(13, -12);
  c.lineTo(14, 7);
  c.lineTo(5, 6);
  c.closePath();
  c.fill();

  // Snarling wolf head + pointed ears
  c.fillStyle = hitFlash ? '#ffffff' : '#475569';
  c.beginPath();
  c.arc(14, -6, 9, 0, Math.PI * 2);
  c.fill();
  c.stroke();

  c.beginPath();
  c.moveTo(9, -12);
  c.lineTo(7, -21);
  c.lineTo(14, -14);
  c.moveTo(15, -13);
  c.lineTo(16, -21);
  c.lineTo(20, -11);
  c.fill();

  // Snout & bared white fangs
  c.fillStyle = hitFlash ? '#ffffff' : '#334155';
  c.beginPath();
  c.moveTo(18, -8);
  c.lineTo(28, -4);
  c.lineTo(26, 0);
  c.lineTo(16, -1);
  c.closePath();
  c.fill();

  c.fillStyle = '#ffffff';
  c.beginPath();
  c.moveTo(21, -2);
  c.lineTo(22.5, 2.5);
  c.lineTo(24, -2);
  c.fill();

  // Glowing amber eye
  c.fillStyle = '#fbbf24';
  c.beginPath();
  c.arc(17, -8, 2.1, 0, Math.PI * 2);
  c.fill();

  if (maxHp > 1) {
    c.scale(dir, 1);
    const bw = 30;
    c.fillStyle = '#18181b';
    c.fillRect(-bw / 2, -27, bw, 4);
    c.fillStyle = '#f59e0b';
    c.fillRect(-bw / 2, -27, (bw * Math.max(0, hp)) / maxHp, 4);
  }

  c.restore();
}

export type KnightArchetype = 'shield' | 'halberd' | 'crossbow' | 'paladin';

export function drawKnightEnemy(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  kind: KnightArchetype,
  walkPhase: number,
  aimAngle: number,
  hitFlash: boolean,
  hp: number,
  maxHp: number
) {
  const sc = kind === 'paladin' ? 1.24 : 1.0;
  const stride = Math.sin(walkPhase * 12) * 4;
  const capeColor =
    kind === 'paladin'
      ? '#b91c1c'
      : kind === 'halberd'
      ? '#4338ca'
      : kind === 'crossbow'
      ? '#0f766e'
      : '#9f1239';

  c.save();
  c.translate(x, y);
  c.scale(sc, sc);

  // Shadow
  c.fillStyle = 'rgba(0,0,0,0.38)';
  c.beginPath();
  c.ellipse(0, 21, 16, 6, 0, 0, Math.PI * 2);
  c.fill();

  // Heraldic cape
  c.fillStyle = hitFlash ? '#ffffff' : capeColor;
  c.beginPath();
  c.moveTo(-12, -8);
  c.lineTo(-16, 17);
  c.lineTo(16, 17);
  c.lineTo(12, -8);
  c.closePath();
  c.fill();

  // Steel greaves
  c.fillStyle = '#334155';
  c.fillRect(-9, 10 + Math.max(-2, stride * 0.4), 6.5, 11);
  c.fillRect(2.5, 10 + Math.max(-2, -stride * 0.4), 6.5, 11);

  // Plate cuirass
  c.fillStyle = hitFlash ? '#ffffff' : kind === 'paladin' ? '#f59e0b' : '#94a3b8';
  c.strokeStyle = '#1e293b';
  c.lineWidth = 2;
  c.beginPath();
  c.roundRect(-13, -7, 26, 20, 7);
  c.fill();
  c.stroke();

  // Pauldrons
  c.fillStyle = hitFlash ? '#ffffff' : kind === 'paladin' ? '#fbbf24' : '#cbd5e1';
  c.beginPath();
  c.arc(-13, -3, 6, 0, Math.PI * 2);
  c.arc(13, -3, 6, 0, Math.PI * 2);
  c.fill();
  c.stroke();

  // Visored Greathelm + crest plume
  c.fillStyle = hitFlash ? '#ffffff' : '#64748b';
  c.beginPath();
  c.roundRect(-9.5, -24, 19, 18, 6);
  c.fill();
  c.stroke();

  // Plume feather on top
  c.fillStyle = capeColor;
  c.beginPath();
  c.ellipse(0, -27, 5, 4, 0, 0, Math.PI * 2);
  c.fill();

  // Glowing visor slit
  c.fillStyle = '#0f172a';
  c.fillRect(-7, -17, 14, 4);
  c.fillStyle = kind === 'paladin' ? '#fde047' : '#fb7185';
  c.fillRect(-5, -16, 3.5, 2);
  c.fillRect(1.5, -16, 3.5, 2);

  // Weapon / Shield overlay rotated cleanly around torso
  c.save();
  c.rotate(aimAngle);
  if (kind === 'shield' || kind === 'paladin') {
    c.fillStyle = kind === 'paladin' ? '#b91c1c' : '#334155';
    c.strokeStyle = '#fbbf24';
    c.lineWidth = 2;
    c.beginPath();
    c.roundRect(10, -12, 9, 24, 4);
    c.fill();
    c.stroke();
    c.fillStyle = '#e2e8f0';
    c.fillRect(4, -18, 4, 24);
  } else if (kind === 'halberd') {
    c.fillStyle = '#78350f';
    c.fillRect(4, -3, 28, 4);
    c.fillStyle = '#e2e8f0';
    c.beginPath();
    c.moveTo(26, -11);
    c.lineTo(36, 0);
    c.lineTo(26, 9);
    c.closePath();
    c.fill();
  } else {
    // Heavy steel crossbow
    c.fillStyle = '#78350f';
    c.fillRect(4, -2.5, 19, 5);
    c.strokeStyle = '#cbd5e1';
    c.lineWidth = 2.6;
    c.beginPath();
    c.arc(17, 0, 10, -Math.PI * 0.55, Math.PI * 0.55);
    c.stroke();
    c.fillStyle = '#fde047';
    c.fillRect(14, -1.2, 12, 2.4);
  }
  c.restore();

  if (maxHp > 1) {
    const bw = Math.min(38, maxHp * 5.5);
    c.fillStyle = '#18181b';
    c.fillRect(-bw / 2, -35, bw, 4);
    c.fillStyle = kind === 'paladin' ? '#fde047' : '#fb7185';
    c.fillRect(-bw / 2, -35, (bw * Math.max(0, hp)) / maxHp, 4);
  }
  c.restore();
}

export function drawArcaneEnemyShip(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  tier: 'scout' | 'warlock' | 'interceptor' | 'carrier' | 'behemoth',
  time: number,
  hitFlash: boolean,
  hp: number,
  maxHp: number
) {
  const sc =
    tier === 'behemoth'
      ? 1.88
      : tier === 'carrier'
      ? 1.48
      : tier === 'warlock'
      ? 1.2
      : 1.02;
  c.save();
  c.translate(x, y);
  c.scale(sc, sc);

  // Pulsing arcane warp aura & rotating rune halo on heavy tiers
  const glow = (tier === 'behemoth' ? 23 : 16) + Math.sin(time * 16 + x) * 3;
  c.fillStyle =
    tier === 'behemoth'
      ? 'rgba(225, 29, 72, 0.36)'
      : tier === 'carrier'
      ? 'rgba(244, 63, 94, 0.25)'
      : tier === 'warlock'
      ? 'rgba(168, 85, 247, 0.25)'
      : 'rgba(56, 189, 248, 0.22)';
  c.beginPath();
  c.arc(0, 0, glow + 7, 0, Math.PI * 2);
  c.fill();

  if (tier === 'behemoth' || tier === 'carrier') {
    c.save();
    c.rotate(time * (tier === 'behemoth' ? 1.4 : -1.1));
    c.strokeStyle = tier === 'behemoth' ? 'rgba(251, 191, 36, 0.42)' : 'rgba(251, 113, 133, 0.34)';
    c.lineWidth = 1.6;
    c.setLineDash([6, 5]);
    c.beginPath();
    c.arc(0, 0, tier === 'behemoth' ? 27 : 23, 0, Math.PI * 2);
    c.stroke();
    c.restore();
  }

  // Twin rear plasma thruster plumes
  const jet = 7 + Math.sin(time * 28 + x) * 2.5;
  for (const tx of tier === 'behemoth' ? [-14, 0, 14] : [-10, 10]) {
    c.fillStyle =
      tier === 'behemoth'
        ? 'rgba(251, 146, 60, 0.85)'
        : tier === 'warlock'
        ? 'rgba(192, 132, 252, 0.8)'
        : 'rgba(125, 211, 252, 0.8)';
    c.beginPath();
    c.moveTo(tx - 3, -15);
    c.lineTo(tx, -17 - jet);
    c.lineTo(tx + 3, -15);
    c.closePath();
    c.fill();
  }

  // Heavy outer armored hull / wings
  c.fillStyle = hitFlash
    ? '#ffffff'
    : tier === 'behemoth'
    ? '#260613'
    : tier === 'carrier'
    ? '#3b0718'
    : tier === 'warlock'
    ? '#2e1065'
    : '#1e293b';
  c.strokeStyle =
    tier === 'behemoth'
      ? '#fda4af'
      : tier === 'carrier'
      ? '#fb7185'
      : tier === 'warlock'
      ? '#c084fc'
      : '#38bdf8';
  c.lineWidth = tier === 'behemoth' ? 2.4 : 2;

  if (tier === 'behemoth') {
    // Articulated Leviathan dreadnought fins & sweeping bone-gold horns
    for (const side of [-1, 1]) {
      const finWave = Math.sin(time * 4 + side) * 2.5;
      c.fillStyle = hitFlash ? '#ffffff' : '#4c0519';
      c.strokeStyle = '#fb7185';
      c.lineWidth = 1.6;
      c.beginPath();
      c.moveTo(side * 22, -6);
      c.quadraticCurveTo(side * 35, -14 + finWave, side * 32, 4 + finWave);
      c.lineTo(side * 22, 10);
      c.closePath();
      c.fill();
      c.stroke();

      // Forward Leviathan pincer tusks
      c.fillStyle = hitFlash ? '#ffffff' : '#fbbf24';
      c.strokeStyle = '#78350f';
      c.lineWidth = 1.3;
      c.beginPath();
      c.moveTo(side * 8, 16);
      c.quadraticCurveTo(side * 14, 28, side * 5, 30);
      c.lineTo(side * 5, 19);
      c.closePath();
      c.fill();
      c.stroke();
    }

    // Main horned Leviathan hull
    c.fillStyle = hitFlash ? '#ffffff' : '#260613';
    c.strokeStyle = '#fda4af';
    c.lineWidth = 2.4;
    c.beginPath();
    c.moveTo(0, 24);
    c.lineTo(-14, 17);
    c.lineTo(-28, 3);
    c.lineTo(-25, -16);
    c.lineTo(-11, -21);
    c.lineTo(0, -14);
    c.lineTo(11, -21);
    c.lineTo(25, -16);
    c.lineTo(28, 3);
    c.lineTo(14, 17);
    c.closePath();
    c.fill();
    c.stroke();

    // Ribbed spine plates & dorsal armor scales
    c.fillStyle = hitFlash ? '#ffe4e6' : '#581129';
    c.beginPath();
    c.roundRect(-18, -11, 36, 20, 6);
    c.fill();
    c.stroke();

    c.strokeStyle = '#fbbf24';
    c.lineWidth = 1.5;
    for (const ry of [-6, 0, 6]) {
      c.beginPath();
      c.moveTo(-14, ry);
      c.lineTo(-7, ry + 2);
      c.moveTo(14, ry);
      c.lineTo(7, ry + 2);
      c.stroke();
    }

    // Glowing Leviathan eye slits
    c.fillStyle = '#fef08a';
    c.beginPath();
    c.ellipse(-8, 11, 3.2, 1.5, 0.35, 0, Math.PI * 2);
    c.ellipse(8, 11, 3.2, 1.5, -0.35, 0, Math.PI * 2);
    c.fill();
  } else {
    c.beginPath();
    c.moveTo(0, 21);
    c.lineTo(-24, -4);
    c.lineTo(-15, -17);
    c.lineTo(0, -10);
    c.lineTo(15, -17);
    c.lineTo(24, -4);
    c.closePath();
    c.fill();
    c.stroke();

    // Panel seam accents on scouts/warlocks/carriers
    c.strokeStyle =
      tier === 'carrier'
        ? 'rgba(251, 113, 133, 0.55)'
        : tier === 'warlock'
        ? 'rgba(216, 180, 254, 0.55)'
        : 'rgba(125, 211, 252, 0.55)';
    c.lineWidth = 1.3;
    c.beginPath();
    c.moveTo(-13, -10);
    c.lineTo(-7, 6);
    c.moveTo(13, -10);
    c.lineTo(7, 6);
    c.stroke();
  }

  // Wingtip & prow cannon pods
  c.fillStyle = tier === 'behemoth' ? '#f59e0b' : '#fbbf24';
  c.fillRect(-20, -2, 4.5, 10);
  c.fillRect(15.5, -2, 4.5, 10);
  if (tier === 'behemoth' || tier === 'carrier') {
    c.fillRect(-11, 11, 4, 9);
    c.fillRect(7, 11, 4, 9);
  }

  // Ornate multi-ring crystal energy core
  c.fillStyle =
    hitFlash
      ? '#fef08a'
      : tier === 'behemoth'
      ? '#e11d48'
      : tier === 'carrier'
      ? '#f43f5e'
      : tier === 'warlock'
      ? '#a855f7'
      : '#0ea5e9';
  c.strokeStyle = '#fde68a';
  c.lineWidth = 1.6;
  c.beginPath();
  c.arc(0, 0, tier === 'behemoth' ? 9.5 : 7, 0, Math.PI * 2);
  c.fill();
  c.stroke();
  c.fillStyle = '#fef9c3';
  c.beginPath();
  c.arc(0, -1, tier === 'behemoth' ? 4.2 : 3, 0, Math.PI * 2);
  c.fill();

  if (maxHp > 1) {
    const bw = tier === 'behemoth' ? 44 : 34;
    c.fillStyle = '#0f172a';
    c.fillRect(-bw / 2, -26, bw, 4.5);
    c.fillStyle =
      tier === 'behemoth' ? '#f43f5e' : tier === 'carrier' ? '#fb7185' : '#fde047';
    c.fillRect(-bw / 2, -26, (bw * Math.max(0, hp)) / maxHp, 4.5);
  }
  c.restore();
}

export function drawCarrotItem(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  time: number
) {
  const bob = Math.sin(time * 5 + x * 0.03) * 2.5;
  c.save();
  c.translate(x, y + bob);
  c.rotate(0.45);

  // Glow
  c.fillStyle = 'rgba(251, 146, 60, 0.25)';
  c.beginPath();
  c.arc(0, 0, 16, 0, Math.PI * 2);
  c.fill();

  // Leafy green plume
  c.fillStyle = '#22c55e';
  c.strokeStyle = '#15803d';
  c.lineWidth = 1.3;
  for (const ang of [-0.45, 0, 0.45]) {
    c.save();
    c.translate(0, -9);
    c.rotate(ang);
    c.beginPath();
    c.ellipse(0, -5, 3, 7, 0, 0, Math.PI * 2);
    c.fill();
    c.stroke();
    c.restore();
  }

  // Ribbed orange carrot root
  c.fillStyle = '#f97316';
  c.strokeStyle = '#ffedd5';
  c.lineWidth = 1.6;
  c.beginPath();
  c.moveTo(-6, -8);
  c.quadraticCurveTo(0, -11, 6, -8);
  c.lineTo(0, 14);
  c.closePath();
  c.fill();
  c.stroke();

  c.strokeStyle = '#c2410c';
  c.lineWidth = 1.3;
  c.beginPath();
  c.moveTo(-3.5, -3);
  c.lineTo(2, -3);
  c.moveTo(-2, 3);
  c.lineTo(2.5, 3);
  c.stroke();

  c.restore();
}

export function drawDetailedCrocodile(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  dir: 1 | -1,
  snapOpen: number,
  time: number
) {
  c.save();
  c.translate(x + w / 2, y + h / 2);
  c.scale(dir, 1);

  const tailSwish = Math.sin(time * 7 + y) * 3.5;

  // Water ripple shadow
  c.fillStyle = 'rgba(14, 116, 144, 0.45)';
  c.beginPath();
  c.ellipse(0, 3, w * 0.54, h * 0.56, 0, 0, Math.PI * 2);
  c.fill();

  // Segmented tapering tail
  c.fillStyle = '#15803d';
  c.strokeStyle = '#052e16';
  c.lineWidth = 1.8;
  c.beginPath();
  c.moveTo(-w * 0.25, -h * 0.26);
  c.quadraticCurveTo(-w * 0.56, -6 + tailSwish, -w * 0.62, tailSwish);
  c.quadraticCurveTo(-w * 0.56, 8 + tailSwish, -w * 0.25, h * 0.26);
  c.closePath();
  c.fill();
  c.stroke();

  // Webbed paddling claws
  c.fillStyle = '#166534';
  for (const [lx, ly] of [
    [-w * 0.14, -h * 0.45],
    [-w * 0.14, h * 0.45],
    [w * 0.14, -h * 0.45],
    [w * 0.14, h * 0.45],
  ]) {
    c.beginPath();
    c.ellipse(lx, ly, 7, 4, 0, 0, Math.PI * 2);
    c.fill();
  }

  // Armored 3D dorsal body
  c.fillStyle = '#16a34a';
  c.beginPath();
  c.ellipse(-2, 0, w * 0.34, h * 0.36, 0, 0, Math.PI * 2);
  c.fill();
  c.stroke();

  // Dorsal scute ridge plates
  c.fillStyle = '#4ade80';
  for (let rx = -w * 0.24; rx <= w * 0.16; rx += 11) {
    c.beginPath();
    c.roundRect(rx - 3, -5, 6, 10, 2);
    c.fill();
  }

  // Snout + snapping jaw teeth + golden predator eyes
  c.fillStyle = '#15803d';
  c.beginPath();
  c.roundRect(w * 0.16, -h * 0.27, w * 0.31, h * 0.54, 7);
  c.fill();
  c.stroke();

  // Teeth along snout edge when snapping
  c.fillStyle = '#fffbeb';
  const toothSpread = 1 + snapOpen * 2.5;
  for (let tx = w * 0.24; tx < w * 0.44; tx += 6) {
    c.beginPath();
    c.arc(tx, -h * 0.24 - toothSpread * 0.3, 1.8, 0, Math.PI * 2);
    c.arc(tx, h * 0.24 + toothSpread * 0.3, 1.8, 0, Math.PI * 2);
    c.fill();
  }

  // Reptilian eyes
  c.fillStyle = '#fde047';
  c.beginPath();
  c.arc(w * 0.19, -h * 0.2, 3.6, 0, Math.PI * 2);
  c.arc(w * 0.19, h * 0.2, 3.6, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = '#09090b';
  c.fillRect(w * 0.185, -h * 0.2 - 2.5, 1.4, 5);
  c.fillRect(w * 0.185, h * 0.2 - 2.5, 1.4, 5);

  c.restore();
}

export function drawDetailedTrainCar(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  isLocomotive: boolean,
  dir: 1 | -1,
  time: number
) {
  c.save();
  c.translate(x + w / 2, y + h / 2);
  c.scale(dir, 1);

  // Drop shadow & bogie wheel trucks
  c.fillStyle = 'rgba(0,0,0,0.45)';
  c.fillRect(-w * 0.48, -h * 0.42 + 4, w * 0.96, h * 0.88);

  c.fillStyle = '#1e293b';
  for (const wx of [-w * 0.32, w * 0.28]) {
    c.fillRect(wx - 10, -h * 0.5, 20, h);
  }

  // Main car body
  c.fillStyle = isLocomotive ? '#7f1d1d' : '#1e3a8a';
  c.strokeStyle = isLocomotive ? '#fbbf24' : '#93c5fd';
  c.lineWidth = 2.2;
  c.beginPath();
  c.roundRect(-w * 0.48, -h * 0.44, w * 0.94, h * 0.88, isLocomotive ? 7 : 5);
  c.fill();
  c.stroke();

  if (isLocomotive) {
    // 3D Boiler top dome + brass bands + cowcatcher + glowing headlight beam
    c.fillStyle = '#450a0a';
    c.fillRect(-w * 0.35, -h * 0.3, w * 0.65, h * 0.6);
    c.fillStyle = '#fbbf24';
    c.fillRect(-w * 0.05, -h * 0.44, 5, h * 0.88);
    c.fillRect(w * 0.2, -h * 0.44, 5, h * 0.88);

    // Smokestack + drifting puff
    c.fillStyle = '#0f172a';
    c.beginPath();
    c.arc(w * 0.27, 0, 6.5, 0, Math.PI * 2);
    c.fill();
    const puffOff = (time * 24) % 18;
    c.fillStyle = `rgba(226, 232, 240, ${(0.45 - puffOff * 0.02).toFixed(2)})`;
    c.beginPath();
    c.arc(w * 0.22 - puffOff, -2 - puffOff * 0.2, 6 + puffOff * 0.3, 0, Math.PI * 2);
    c.fill();

    // Cowcatcher wedge
    c.fillStyle = '#94a3b8';
    c.beginPath();
    c.moveTo(w * 0.46, -h * 0.38);
    c.lineTo(w * 0.54, 0);
    c.lineTo(w * 0.46, h * 0.38);
    c.closePath();
    c.fill();

    // Headlight beam cone
    const cone = c.createLinearGradient(w * 0.5, 0, w * 0.95, 0);
    cone.addColorStop(0, 'rgba(254, 240, 138, 0.55)');
    cone.addColorStop(1, 'transparent');
    c.fillStyle = cone;
    c.beginPath();
    c.moveTo(w * 0.5, -5);
    c.lineTo(w * 0.95, -24);
    c.lineTo(w * 0.95, 24);
    c.lineTo(w * 0.5, 5);
    c.closePath();
    c.fill();
  } else {
    // Illuminated warm passenger windows along sides + roof vent hatch
    c.fillStyle = '#3b82f6';
    c.fillRect(-w * 0.4, -h * 0.22, w * 0.8, h * 0.44);
    c.fillStyle = '#fef08a';
    for (let wx = -w * 0.36; wx < w * 0.32; wx += 18) {
      c.fillRect(wx, -h * 0.43, 10, 4);
      c.fillRect(wx, h * 0.43 - 4, 10, 4);
    }
  }

  c.restore();
}

export function drawNakedFatLordMouse(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale: number,
  phase: number,
  time: number,
  opts: {
    hitFlash?: boolean;
    stompOffset?: number;
    raging?: boolean;
    sway?: number;
    invulnerable?: boolean;
    action?: string;
  }
) {
  const hit = Boolean(opts.hitFlash);
  const rage = phase >= 3 || Boolean(opts.raging);
  const invuln = Boolean(opts.invulnerable);
  const stompY = opts.stompOffset ?? 0;
  const action = opts.action ?? 'idle';

  // Dynamic Flesh and Shading Palettes
  const skinBody = hit ? '#ffffff' : rage ? '#fca5a5' : phase === 2 ? '#f4b8a2' : '#f0c2a5';
  const skinBelly = hit ? '#fffbeb' : rage ? '#fecaca' : '#fae4d4';
  const skinShade = hit ? '#fde68a' : rage ? '#dc2626' : '#c97e5d';
  const skinDeep = hit ? '#f59e0b' : rage ? '#991b1b' : '#9a4e32';

  // Breathing and secondary belly jiggle physics
  const breath = Math.sin(time * 3.4) * 2.2;
  const bellyJiggleX = Math.sin(time * 7.5) * (rage ? 3.5 : 1.8);
  const bellyJiggleY = Math.cos(time * 7.5) * (rage ? 2.5 : 1.2);

  c.save();
  c.translate(x, y + stompY);
  c.scale(scale, scale);

  // 1. Giant Anatomical Floor Shadow with soft feathered edge
  c.fillStyle = 'rgba(15, 7, 10, 0.52)';
  c.beginPath();
  c.ellipse(0, 59, 82 + breath * 1.5, 23 + (invuln ? 4 : 0), 0, 0, Math.PI * 2);
  c.fill();

  // 2. Heavy Royal Velvet Mantle (fluttering from broad trapezius shoulders)
  c.fillStyle = rage ? '#831843' : '#701a28';
  c.strokeStyle = '#fbbf24';
  c.lineWidth = 2.4;
  c.beginPath();
  c.moveTo(-54, -34);
  c.quadraticCurveTo(-94, 18, -82, 52 + Math.sin(time * 5.2) * 5);
  c.lineTo(-14, 56 + Math.sin(time * 4.6) * 4);
  c.lineTo(14, 56 - Math.sin(time * 4.6) * 4);
  c.lineTo(82, 52 - Math.sin(time * 5.2) * 5);
  c.quadraticCurveTo(94, 18, 54, -34);
  c.closePath();
  c.fill();
  c.stroke();

  // Gold cape brooches on left and right shoulder
  for (const brooX of [-48, 48]) {
    c.fillStyle = '#fbbf24';
    c.strokeStyle = '#92400e';
    c.lineWidth = 1.8;
    c.beginPath();
    c.arc(brooX, -30, 5.5, 0, Math.PI * 2);
    c.fill();
    c.stroke();
    c.fillStyle = '#dc2626';
    c.beginPath();
    c.arc(brooX, -30, 2.5, 0, Math.PI * 2);
    c.fill();
  }

  // 3. ARTICULATED 2-SEGMENT HUMAN LEGS & GLADIATOR SANDALS
  const stepSpd = rage ? 7.5 : 5.2;
  const lStep = invuln ? 0 : Math.max(0, Math.sin(time * stepSpd)) * (rage ? 8.5 : 4.5);
  const rStep = invuln ? 0 : Math.max(0, -Math.sin(time * stepSpd)) * (rage ? 8.5 : 4.5);

  const legs = [
    { side: -1, x: -31, lift: lStep },
    { side: 1, x: 31, lift: rStep },
  ];

  for (const leg of legs) {
    const lx = leg.x;
    const ly = 32 - leg.lift;

    // Muscular Upper Thigh emerging from briefs
    c.fillStyle = skinBody;
    c.strokeStyle = skinShade;
    c.lineWidth = 2.4;
    c.beginPath();
    c.ellipse(lx, ly + 8, 17.5, 14, leg.side * 0.12, 0, Math.PI * 2);
    c.fill();
    c.stroke();

    // Distinct Patella (Kneecap) with lateral tendon creases
    const kneeY = ly + 18;
    c.fillStyle = skinBelly;
    c.strokeStyle = skinShade;
    c.lineWidth = 2.0;
    c.beginPath();
    c.ellipse(lx, kneeY, 8.5, 6.5, 0, 0, Math.PI * 2);
    c.fill();
    c.stroke();
    // Suprapatellar and infrapatellar skin folds
    c.beginPath();
    c.arc(lx, kneeY - 7, 7, 0.3, Math.PI - 0.3);
    c.arc(lx, kneeY + 6, 7, Math.PI + 0.3, -0.3);
    c.stroke();

    // Muscular Calf (Gastrocnemius) tapering into ankle
    const calfY = ly + 26;
    c.fillStyle = skinBody;
    c.beginPath();
    c.ellipse(lx, calfY, 14, 11, leg.side * 0.08, 0, Math.PI * 2);
    c.fill();
    c.stroke();

    // Prominent Ankle Bones (Medial and Lateral Malleoli)
    c.fillStyle = skinShade;
    c.beginPath();
    c.arc(lx - 11, calfY + 8, 2.8, 0, Math.PI * 2);
    c.arc(lx + 11, calfY + 8, 2.8, 0, Math.PI * 2);
    c.fill();

    // Gladiator Leather Sandal Sole with Tread
    const footY = ly + 36;
    c.fillStyle = '#451a03';
    c.strokeStyle = '#b45309';
    c.lineWidth = 2.0;
    c.beginPath();
    c.roundRect(lx - 16, footY, 32, 8.5, 3.5);
    c.fill();
    c.stroke();

    // Bare Human Toes (5 individual toes protruding from sandal front)
    for (let toe = -2; toe <= 2; toe++) {
      const toeX = lx + toe * 5.2;
      const toeR = toe === 0 ? 3.2 : 2.6;
      c.fillStyle = skinBody;
      c.strokeStyle = skinShade;
      c.lineWidth = 1.2;
      c.beginPath();
      c.arc(toeX, footY + 2.5, toeR, 0, Math.PI * 2);
      c.fill();
      c.stroke();
      // Toenail highlight
      c.fillStyle = '#fffbeb';
      c.beginPath();
      c.arc(toeX, footY + 1.2, 1.2, 0, Math.PI * 2);
      c.fill();
    }

    // Criss-cross Gladiator Sandal Leather Straps & Brass Buckles
    c.strokeStyle = '#78350f';
    c.lineWidth = 2.4;
    c.beginPath();
    c.moveTo(lx - 13, footY);
    c.lineTo(lx + 13, kneeY + 2);
    c.moveTo(lx + 13, footY);
    c.lineTo(lx - 13, kneeY + 2);
    c.stroke();

    c.fillStyle = '#fbbf24';
    c.beginPath();
    c.rect(lx - 2.5, kneeY + 1, 5, 4);
    c.fill();
  }

  // 4. MASSIVE POT-BELLIED HUMAN TORSO & MUSCLE CONTOURS
  const torsoGrad = c.createRadialGradient(-16, -10 + breath, 12, 0, 8, 76);
  torsoGrad.addColorStop(0, skinBelly);
  torsoGrad.addColorStop(0.55, skinBody);
  torsoGrad.addColorStop(0.92, skinShade);
  torsoGrad.addColorStop(1, skinDeep);
  c.fillStyle = torsoGrad;
  c.strokeStyle = rage ? '#991b1b' : '#854d38';
  c.lineWidth = 3.0;
  c.beginPath();
  c.ellipse(0, 5, 71 + breath, 53 + breath * 0.7, 0, 0, Math.PI * 2);
  c.fill();
  c.stroke();

  // Anatomical Clavicles (Collarbones) and Jugular Notch
  c.strokeStyle = skinShade;
  c.lineWidth = 2.4;
  c.beginPath();
  // Left clavicle
  c.moveTo(-6, -24);
  c.quadraticCurveTo(-26, -29, -46, -26);
  // Right clavicle
  c.moveTo(6, -24);
  c.quadraticCurveTo(26, -29, 46, -26);
  c.stroke();
  // Jugular notch hollow
  c.fillStyle = skinDeep;
  c.beginPath();
  c.ellipse(0, -25, 4.5, 2.5, 0, 0, Math.PI * 2);
  c.fill();

  // Heavy Rounded Pectoralis Major with Defined Lower Creases
  const pecY = -12 + breath * 0.5;
  for (const pecSide of [-1, 1]) {
    const pecX = pecSide * 25;
    c.strokeStyle = skinShade;
    c.lineWidth = 2.6;
    c.beginPath();
    c.arc(pecX, pecY, 17, 0.15, Math.PI - 0.15);
    c.stroke();

    // Subtle realistic areola and nipple
    c.fillStyle = rage ? '#dc2626' : '#d97706';
    c.beginPath();
    c.arc(pecSide * 27, pecY + 3, 3.8, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = '#fff7ed';
    c.beginPath();
    c.arc(pecSide * 27, pecY + 2.5, 1.4, 0, Math.PI * 2);
    c.fill();
  }

  // Giant Protruding Pot-Belly Oval Overhanging Waistband
  const bellyGrad = c.createRadialGradient(
    bellyJiggleX - 10,
    14 + bellyJiggleY,
    10,
    bellyJiggleX,
    16 + bellyJiggleY,
    62
  );
  bellyGrad.addColorStop(0, skinBelly);
  bellyGrad.addColorStop(0.68, skinBody);
  bellyGrad.addColorStop(1, skinShade);
  c.fillStyle = bellyGrad;
  c.strokeStyle = skinShade;
  c.lineWidth = 2.6;
  c.beginPath();
  c.ellipse(bellyJiggleX, 15 + bellyJiggleY, 57, 43, 0, 0, Math.PI * 2);
  c.fill();
  c.stroke();

  // 3 Horizontal Abdominal Fat Rolls with Deep Creases
  c.strokeStyle = skinDeep;
  c.lineWidth = 2.2;
  // Upper roll under ribs
  c.beginPath();
  c.arc(bellyJiggleX * 0.4, -2 + bellyJiggleY * 0.3, 32, 0.3, Math.PI - 0.3);
  c.stroke();
  // Middle massive roll
  c.beginPath();
  c.arc(bellyJiggleX * 0.7, 12 + bellyJiggleY * 0.6, 44, 0.22, Math.PI - 0.22);
  c.stroke();
  // Lower overhanging apron shelf shadow
  c.strokeStyle = 'rgba(80, 25, 15, 0.45)';
  c.lineWidth = 3.2;
  c.beginPath();
  c.arc(bellyJiggleX, 26 + bellyJiggleY, 48, 0.35, Math.PI - 0.35);
  c.stroke();

  // Deep Anatomical Umbilicus (Belly Button) with Hood and Shadow
  const navelX = bellyJiggleX;
  const navelY = 16 + bellyJiggleY;
  c.fillStyle = skinDeep;
  c.beginPath();
  c.ellipse(navelX, navelY, 4.8, 3.4, 0, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = '#450a0a';
  c.beginPath();
  c.ellipse(navelX, navelY + 0.6, 2.8, 1.8, 0, 0, Math.PI * 2);
  c.fill();
  c.strokeStyle = skinBelly;
  c.lineWidth = 1.4;
  c.beginPath();
  c.arc(navelX, navelY - 2.2, 3.6, Math.PI * 0.85, Math.PI * 0.15, true);
  c.stroke();

  // Rage Veins Pulsing on Chest and Deltoids
  if (rage) {
    const pulseA = 0.6 + Math.sin(time * 18) * 0.35;
    c.strokeStyle = `rgba(185, 28, 28, ${pulseA.toFixed(2)})`;
    c.lineWidth = 2.4;
    for (const vSide of [-1, 1]) {
      c.beginPath();
      c.moveTo(vSide * 42, -18);
      c.lineTo(vSide * 32, -6);
      c.lineTo(vSide * 38, 5);
      c.lineTo(vSide * 28, 14);
      c.stroke();
    }
  }

  // 5. WHITE BRIEFS WITH BRIGHT RED HEARTS (Stretched snugly under the huge belly)
  c.save();
  c.beginPath();
  c.moveTo(-54, 21);
  c.quadraticCurveTo(0, 32, 54, 21);
  c.lineTo(47, 46);
  c.quadraticCurveTo(20, 56, 0, 57);
  c.quadraticCurveTo(-20, 56, -47, 46);
  c.closePath();
  c.fillStyle = hit ? '#fef08a' : '#ffffff';
  c.fill();
  c.strokeStyle = '#94a3b8';
  c.lineWidth = 2.4;
  c.stroke();

  // Ribbed elastic waistband
  c.strokeStyle = '#cbd5e1';
  c.lineWidth = 4.2;
  c.beginPath();
  c.moveTo(-52, 23);
  c.quadraticCurveTo(0, 33, 52, 23);
  c.stroke();

  // Pattern of bright red hearts on briefs
  for (const [hx, hy, hs] of [
    [-30, 34, 8.5],
    [0, 39, 10.5],
    [30, 34, 8.5],
    [-15, 46, 7.2],
    [15, 46, 7.2],
  ]) {
    drawHeartShape(c, hx, hy, hs, '#ef4444', false);
  }
  c.restore();

  // 6. ARTICULATED 2-SEGMENT ARMS WITH DELTOIDS, ELBOWS, FOREARMS & ARTICULATED HANDS
  const isCasting = action === 'laser_prepare' || action === 'laser_fire';
  const isThrowing = action === 'brawl_cards' || action === 'food_toss';
  const isCharging = action === 'belly_charge';

  for (const side of [-1, 1]) {
    c.save();

    // Shoulder anchor at deltoid
    const shoulderX = side * 56;
    const shoulderY = -16 + breath * 0.4;

    // Compute dynamic arm angles based on current action
    let upperArmAng = side * 0.35 + Math.sin(time * 4) * 0.12;
    let forearmAng = side * 0.45;
    let handOpen = false;

    if (isCasting) {
      // Both arms raised high to channel dark eye lasers!
      upperArmAng = side * -0.95 + Math.sin(time * 12) * 0.08;
      forearmAng = side * -0.65;
      handOpen = true;
    } else if (isThrowing) {
      if (side === 1) {
        // Right throwing arm winds up or flings!
        upperArmAng = -0.7 + Math.sin(time * 14) * 0.6;
        forearmAng = 0.8;
      } else {
        upperArmAng = -0.4;
        forearmAng = -0.3;
      }
      handOpen = true;
    } else if (isCharging) {
      // Arms splayed wide like a charging juggernaut!
      upperArmAng = side * 1.15;
      forearmAng = side * 0.2;
      handOpen = true;
    } else if (invuln) {
      // Defensive stance with arms bent inward
      upperArmAng = side * 0.55;
      forearmAng = side * -0.75;
    }

    // Segment 1: Bulging Shoulder Deltoid & Bicep/Tricep
    c.fillStyle = skinBody;
    c.strokeStyle = skinShade;
    c.lineWidth = 2.4;
    c.beginPath();
    c.ellipse(shoulderX, shoulderY, 18, 15, upperArmAng, 0, Math.PI * 2);
    c.fill();
    c.stroke();

    // Segment 2: Forearm extending from elbow
    const armLen = 28;
    const elbowX = shoulderX + Math.sin(upperArmAng) * armLen * side;
    const elbowY = shoulderY + Math.cos(upperArmAng) * armLen;

    c.fillStyle = skinBody;
    c.beginPath();
    c.ellipse(elbowX, elbowY, 14, 19, upperArmAng + forearmAng, 0, Math.PI * 2);
    c.fill();
    c.stroke();

    // Elbow Joint Skin Fold Crease
    c.strokeStyle = skinShade;
    c.lineWidth = 2.0;
    c.beginPath();
    c.arc(elbowX - side * 4, elbowY - 2, 7, 0.4, Math.PI - 0.4);
    c.stroke();

    // Studded Heavy Leather Wristband on Wrist
    const handLen = 22;
    const wristX = elbowX + Math.sin(upperArmAng + forearmAng) * handLen * side;
    const wristY = elbowY + Math.cos(upperArmAng + forearmAng) * handLen;

    c.fillStyle = '#78350f';
    c.strokeStyle = '#b45309';
    c.lineWidth = 2.0;
    c.beginPath();
    c.roundRect(wristX - 9, wristY - 5, 18, 10, 3);
    c.fill();
    c.stroke();
    // Gold studs on wristband
    c.fillStyle = '#fbbf24';
    for (const studX of [-5, 0, 5]) {
      c.beginPath();
      c.arc(wristX + studX, wristY, 2, 0, Math.PI * 2);
      c.fill();
    }

    // Articulated Hand & Individual Knuckles / Fingers
    const handX = wristX + side * 4;
    const handY = wristY + 9;

    c.fillStyle = skinBelly;
    c.strokeStyle = skinShade;
    c.lineWidth = 1.8;

    if (handOpen) {
      // Splayed fingers with distinct joints
      c.beginPath();
      c.ellipse(handX, handY, 10, 8, side * 0.2, 0, Math.PI * 2);
      c.fill();
      c.stroke();
      for (let f = -1.5; f <= 1.5; f += 1) {
        c.beginPath();
        c.ellipse(handX + f * 4.2, handY + 6, 2.4, 5.5, f * 0.2, 0, Math.PI * 2);
        c.fill();
        c.stroke();
      }
    } else {
      // Powerful Clenched Fist with distinct knuckles
      c.beginPath();
      c.ellipse(handX, handY, 11, 10, side * 0.15, 0, Math.PI * 2);
      c.fill();
      c.stroke();
      // 4 Knuckle lines
      for (let k = -1.5; k <= 1.5; k += 1) {
        c.beginPath();
        c.arc(handX + k * 4.5, handY + 2, 2.8, 0.2, Math.PI - 0.2);
        c.stroke();
      }
    }

    c.restore();
  }

  // 7. Thick Human Neck & Double Chin supporting the head
  c.fillStyle = skinBody;
  c.strokeStyle = skinShade;
  c.lineWidth = 2.4;
  c.beginPath();
  c.ellipse(0, -16, 26, 12, 0, 0, Math.PI * 2);
  c.fill();
  c.stroke();

  // 8. Heavy Gold Link Chain Necklace with Royal Medallion
  c.strokeStyle = '#f59e0b';
  c.lineWidth = 3.6;
  c.beginPath();
  c.arc(0, -18, 17, 0.22, Math.PI - 0.22);
  c.stroke();
  // Individual Gold Chain Links
  for (let link = 0.3; link < Math.PI - 0.3; link += 0.38) {
    const lx = Math.cos(link) * 17;
    const ly = -18 + Math.sin(link) * 17;
    c.fillStyle = '#fbbf24';
    c.strokeStyle = '#b45309';
    c.lineWidth = 1.4;
    c.beginPath();
    c.ellipse(lx, ly, 3.2, 2.2, link, 0, Math.PI * 2);
    c.fill();
    c.stroke();
  }
  // Lion / Crown Gold Medallion dangling at chest center
  c.fillStyle = '#fde047';
  c.strokeStyle = '#b45309';
  c.lineWidth = 2.0;
  c.beginPath();
  c.arc(0, 0, 6.5, 0, Math.PI * 2);
  c.fill();
  c.stroke();
  c.fillStyle = '#ef4444';
  c.beginPath();
  c.arc(0, 0, 2.6, 0, Math.PI * 2);
  c.fill();

  // 9. Animated Glistening Sweat Droplets during rage and heavy moves
  c.fillStyle = '#38bdf8';
  for (const [swX, swY] of [
    [-24, -46 + Math.sin(time * 9.5) * 4],
    [26, -42 + Math.cos(time * 8.5) * 4],
    [-8, 6 + Math.sin(time * 11) * 6],
    [18, 10 + Math.cos(time * 10) * 5],
  ]) {
    c.beginPath();
    c.ellipse(swX, swY, 2.2, 3.8, 0, 0, Math.PI * 2);
    c.fill();
  }

  // 10. Prominent "Мышь" Avatar Head on Giant Human Body!
  drawCharacterAvatarOnCanvas(c, 0, -36, 30, 'boss_mouse', {
    ringColor: invuln ? '#38bdf8' : rage ? '#ef4444' : '#fbbf24',
    hitFlash: hit,
    angry: true,
    hideLabel: true,
  });

  // 11. Ornate Gold Royal Lord Crown atop the Mouse Avatar Head
  c.fillStyle = '#fbbf24';
  c.strokeStyle = '#92400e';
  c.lineWidth = 2.2;
  c.beginPath();
  c.moveTo(-22, -62);
  c.lineTo(-26, -80);
  c.lineTo(-11, -70);
  c.lineTo(0, -86);
  c.lineTo(11, -70);
  c.lineTo(26, -80);
  c.lineTo(22, -62);
  c.closePath();
  c.fill();
  c.stroke();
  c.fillStyle = '#ef4444';
  c.beginPath();
  c.arc(0, -72, 3.8, 0, Math.PI * 2);
  c.fill();

  // 12. 5-Second Invulnerable Energy Dome around Boss
  if (invuln) {
    const pulse = 0.28 + Math.abs(Math.sin(time * 8)) * 0.22;
    c.fillStyle = `rgba(56, 189, 248, ${pulse.toFixed(2)})`;
    c.beginPath();
    c.arc(0, 0, 92, 0, Math.PI * 2);
    c.fill();
    c.strokeStyle = '#7dd3fc';
    c.lineWidth = 4.5;
    c.setLineDash([14, 8]);
    c.beginPath();
    c.arc(0, 0, 92, time * 2.2, time * 2.2 + Math.PI * 2);
    c.stroke();
    c.setLineDash([]);
  }

  c.restore();
}

export function drawBrawlPhotoCard(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  rot: number,
  variant = 0
) {
  c.save();
  c.translate(x, y);
  c.rotate(rot);
  const w = size * 1.42;
  const h = size * 1.76;

  // Glossy drop shadow & bright comic card backing
  c.fillStyle = 'rgba(10, 6, 18, 0.48)';
  c.beginPath();
  c.roundRect(-w / 2 + 2, -h / 2 + 4, w, h, 5);
  c.fill();

  const pal = [
    { bg: '#2563eb', badge: '#fde047', rim: '#60a5fa' },
    { bg: '#dc2626', badge: '#fbbf24', rim: '#fca5a5' },
    { bg: '#7c3aed', badge: '#34d399', rim: '#c4b5fd' },
  ][Math.abs(variant) % 3];

  c.fillStyle = '#fffaf2';
  c.strokeStyle = '#fbbf24';
  c.lineWidth = 2.4;
  c.beginPath();
  c.roundRect(-w / 2, -h / 2, w, h, 5);
  c.fill();
  c.stroke();

  c.fillStyle = pal.bg;
  c.beginPath();
  c.roundRect(-w / 2 + 3, -h / 2 + 3, w - 6, h - 12, 3);
  c.fill();

  // Dynamic sunburst stripes inside picture frame
  c.fillStyle = pal.rim;
  c.beginPath();
  c.arc(0, -3, size * 0.42, 0, Math.PI * 2);
  c.fill();

  // Brawl Stars iconic skull/star emblem inside card
  drawStarShape(c, 0, -3, size * 0.36, pal.badge, '#451a03');
  c.fillStyle = '#1e1b4b';
  c.beginPath();
  c.arc(-size * 0.1, -4, 1.8, 0, Math.PI * 2);
  c.arc(size * 0.1, -4, 1.8, 0, Math.PI * 2);
  c.fill();

  // Bottom caption strip
  c.fillStyle = '#1e1b4b';
  c.font = `900 ${Math.max(6, Math.round(size * 0.32))}px Manrope, sans-serif`;
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillText('BS', 0, h * 0.37);

  c.restore();
}

export function drawGiantMagicPigBoss(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  time: number,
  opts: {
    hitFlash?: boolean;
    hp: number;
    maxHp: number;
    grounded?: boolean;
    casting?: boolean;
  }
) {
  const hit = Boolean(opts.hitFlash);
  const flap = opts.grounded ? 0.1 : Math.sin(time * 13) * 0.35;
  c.save();
  c.translate(x, y);

  // Dark magic circle aura around the Giant Sorcerer Pig
  const auraR = 64 + Math.sin(time * 5) * 5;
  c.strokeStyle = opts.casting ? 'rgba(244, 63, 94, 0.72)' : 'rgba(192, 132, 252, 0.42)';
  c.lineWidth = 2.6;
  c.setLineDash([10, 7]);
  c.beginPath();
  c.arc(0, 0, auraR, time * 1.4, time * 1.4 + Math.PI * 2);
  c.stroke();
  c.setLineDash([]);

  // Huge Demon-Bat Wings
  for (const side of [-1, 1]) {
    c.save();
    c.scale(side, 1);
    c.rotate(flap);
    c.fillStyle = hit ? '#ffffff' : '#581c87';
    c.strokeStyle = '#fb7185';
    c.lineWidth = 2.4;
    c.beginPath();
    c.moveTo(22, -6);
    c.quadraticCurveTo(58, -42, 82, -18);
    c.quadraticCurveTo(68, 8, 72, 24);
    c.quadraticCurveTo(46, 12, 24, 18);
    c.closePath();
    c.fill();
    c.stroke();
    c.restore();
  }

  // Grand Arcane Crimson & Gold Robe Torso
  c.fillStyle = hit ? '#ffffff' : '#6b1230';
  c.strokeStyle = '#fbbf24';
  c.lineWidth = 2.8;
  c.beginPath();
  c.ellipse(0, 12, 42, 34, 0, 0, Math.PI * 2);
  c.fill();
  c.stroke();

  // Giant Pig Belly / Armored Chest Plate with Arcane Gem
  c.fillStyle = hit ? '#fde68a' : '#f472b6';
  c.strokeStyle = '#be185d';
  c.lineWidth = 2.4;
  c.beginPath();
  c.ellipse(0, 12, 31, 24, 0, 0, Math.PI * 2);
  c.fill();
  c.stroke();

  drawCrystalGem(c, 0, 14, 11, time * 3);

  // Heavy Hooves
  c.fillStyle = '#1e1b18';
  c.beginPath();
  c.roundRect(-24, 38, 14, 15, 4);
  c.roundRect(10, 38, 14, 15, 4);
  c.fill();

  // Massive Giant Pig Head, Ears & Ivory Tusks
  for (const side of [-1, 1]) {
    c.fillStyle = hit ? '#ffffff' : '#db2777';
    c.strokeStyle = '#9f1239';
    c.lineWidth = 2.2;
    c.beginPath();
    c.moveTo(side * 16, -34);
    c.lineTo(side * 34, -54);
    c.lineTo(side * 28, -22);
    c.closePath();
    c.fill();
    c.stroke();
  }

  c.fillStyle = hit ? '#ffffff' : '#f9a8d4';
  c.strokeStyle = '#be185d';
  c.lineWidth = 2.8;
  c.beginPath();
  c.ellipse(0, -24, 29, 24, 0, 0, Math.PI * 2);
  c.fill();
  c.stroke();

  drawCharacterAvatarOnCanvas(c, 0, -25, 24, 'meff', {
    ringColor: '#ef4444',
    angry: true,
    hitFlash: hit,
    hideLabel: true,
  });

  // Ornate Sorcerer Crown
  c.fillStyle = '#fbbf24';
  c.strokeStyle = '#92400e';
  c.lineWidth = 2;
  c.beginPath();
  c.moveTo(-18, -44);
  c.lineTo(-22, -62);
  c.lineTo(-8, -50);
  c.lineTo(0, -66);
  c.lineTo(8, -50);
  c.lineTo(22, -62);
  c.lineTo(18, -44);
  c.closePath();
  c.fill();
  c.stroke();

  // Arcane Crystal War-Staff in Right Hand
  c.strokeStyle = '#78350f';
  c.lineWidth = 5;
  c.lineCap = 'round';
  c.beginPath();
  c.moveTo(42, -32);
  c.lineTo(36, 46);
  c.stroke();

  const orbR = 12 + Math.sin(time * 9) * 2.5;
  c.fillStyle = 'rgba(168, 85, 247, 0.45)';
  c.beginPath();
  c.arc(42, -40, orbR + 6, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = '#e879f9';
  c.strokeStyle = '#fde047';
  c.lineWidth = 2.2;
  c.beginPath();
  c.arc(42, -40, orbR, 0, Math.PI * 2);
  c.fill();
  c.stroke();

  // HP Bar above Giant Sorcerer Pig
  const bw = 116;
  const ratio = Math.max(0, Math.min(1, opts.hp / Math.max(1, opts.maxHp)));
  c.fillStyle = '#1f0b14';
  c.fillRect(-bw / 2, -78, bw, 7.5);
  c.fillStyle = '#e879f9';
  c.fillRect(-bw / 2, -78, bw * ratio, 7.5);
  c.strokeStyle = '#fde68a';
  c.lineWidth = 1.3;
  c.strokeRect(-bw / 2, -78, bw, 7.5);

  c.restore();
}

export function drawDetailedBossShield(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  time: number,
  shield: BossShieldState
) {
  c.save();
  c.translate(x, y);

  if (shield.activeTimer > 0) {
    const parry = isBossShieldParryWindow(shield);
    const fade = Math.min(1, shield.activeTimer / 0.22);
    const radius = 34 + Math.sin(time * 18) * 1.4;

    // Arcane/gold energy sphere fill
    const grad = c.createRadialGradient(0, 0, 6, 0, 0, radius);
    grad.addColorStop(0, parry ? 'rgba(254, 240, 138, 0.12)' : 'rgba(56, 189, 248, 0.08)');
    grad.addColorStop(0.7, parry ? 'rgba(251, 191, 36, 0.34)' : 'rgba(14, 165, 233, 0.26)');
    grad.addColorStop(1, parry ? 'rgba(245, 158, 11, 0.56)' : 'rgba(125, 211, 252, 0.52)');
    c.globalAlpha = fade;
    c.fillStyle = grad;
    c.beginPath();
    c.arc(0, 0, radius, 0, Math.PI * 2);
    c.fill();

    // Hexagonal/octagonal beveled outer rim
    c.save();
    c.rotate(time * 2.4);
    c.strokeStyle = parry ? '#fef08a' : '#7dd3fc';
    c.lineWidth = parry ? 3.4 : 2.6;
    c.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      const vx = Math.cos(a) * radius;
      const vy = Math.sin(a) * radius;
      if (i === 0) c.moveTo(vx, vy);
      else c.lineTo(vx, vy);
    }
    c.closePath();
    c.stroke();

    // Engraved inner rotating rune segments
    c.strokeStyle = parry ? '#fde047' : '#bae6fd';
    c.lineWidth = 1.6;
    c.setLineDash([7, 5]);
    c.beginPath();
    c.arc(0, 0, radius - 6, 0, Math.PI * 2);
    c.stroke();
    c.setLineDash([]);
    c.restore();

    // Miniature heraldic shield crest floating in front
    c.save();
    c.translate(18, 6);
    c.fillStyle = parry ? '#f59e0b' : '#0284c7';
    c.strokeStyle = '#fef3c7';
    c.lineWidth = 1.8;
    c.beginPath();
    c.moveTo(0, -11);
    c.lineTo(9, -7);
    c.lineTo(8, 3);
    c.quadraticCurveTo(4, 10, 0, 12);
    c.quadraticCurveTo(-4, 10, -8, 3);
    c.lineTo(-9, -7);
    c.closePath();
    c.fill();
    c.stroke();
    c.fillStyle = '#fde047';
    c.beginPath();
    c.arc(0, -1, 3, 0, Math.PI * 2);
    c.fill();
    c.restore();
  } else if (shield.cooldownTimer > 0) {
    // Subtle recharge arc under hero's feet so shield readiness is always readable
    const readyRatio = 1 - getBossShieldCooldownRatio(shield);
    c.strokeStyle = 'rgba(56, 189, 248, 0.25)';
    c.lineWidth = 2.5;
    c.beginPath();
    c.arc(0, 4, 24, 0, Math.PI * 2);
    c.stroke();
    c.strokeStyle = '#38bdf8';
    c.beginPath();
    c.arc(0, 4, 24, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * readyRatio);
    c.stroke();
  }

  c.restore();
}



