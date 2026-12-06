import { CHARACTERS } from '../data/characters';
import { CharacterId, PlayerProfile } from '../types/game';
import { PRESET_AVATARS } from './storage';

const charImgCache = new Map<CharacterId, HTMLImageElement | 'error'>();
const customColorCache = new Map<string, string>();
let customPlayerImgUrl: string | null = null;
let customPlayerImg: HTMLImageElement | 'error' | null = null;

function sampleDominantHex(img: HTMLImageElement): string {
  try {
    if (typeof document === 'undefined') return '#b86b8d';
    const canvas = document.createElement('canvas');
    canvas.width = 16;
    canvas.height = 16;
    const ctx = canvas.getContext('2d');
    if (!ctx) return '#b86b8d';
    ctx.drawImage(img, 0, 0, 16, 16);
    const { data } = ctx.getImageData(0, 0, 16, 16);
    let rSum = 0;
    let gSum = 0;
    let bSum = 0;
    let weightSum = 0;
    let fallbackR = 0;
    let fallbackG = 0;
    let fallbackB = 0;
    let fallbackCount = 0;

    for (let i = 0; i < data.length; i += 4) {
      if (data[i + 3] < 80) continue;
      const r = data[i];
      const g = data[i + 1];
      const b = data[i + 2];
      fallbackR += r;
      fallbackG += g;
      fallbackB += b;
      fallbackCount++;
      const max = Math.max(r, g, b);
      const min = Math.min(r, g, b);
      const sat = max - min;
      // Favor colorful, non-washed pixels so frame reflects the avatar's signature tone
      if (sat > 18 || (max > 40 && max < 235)) {
        const w = 1 + sat / 64;
        rSum += r * w;
        gSum += g * w;
        bSum += b * w;
        weightSum += w;
      }
    }

    const r =
      weightSum > 0
        ? Math.round(rSum / weightSum)
        : fallbackCount > 0
        ? Math.round(fallbackR / fallbackCount)
        : 184;
    const g =
      weightSum > 0
        ? Math.round(gSum / weightSum)
        : fallbackCount > 0
        ? Math.round(fallbackG / fallbackCount)
        : 107;
    const b =
      weightSum > 0
        ? Math.round(bSum / weightSum)
        : fallbackCount > 0
        ? Math.round(fallbackB / fallbackCount)
        : 141;

    const toHex = (n: number) =>
      Math.max(0, Math.min(255, n)).toString(16).padStart(2, '0');
    return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
  } catch {
    return '#b86b8d';
  }
}

export function extractImageDominantColor(dataUrl: string): Promise<string> {
  const cached = customColorCache.get(dataUrl);
  if (cached) return Promise.resolve(cached);
  if (typeof Image === 'undefined') return Promise.resolve('#b86b8d');
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      const hex = sampleDominantHex(img);
      customColorCache.set(dataUrl, hex);
      resolve(hex);
    };
    img.onerror = () => resolve('#b86b8d');
    img.src = dataUrl;
  });
}

export function getPlayerAvatarFrameColor(profile: PlayerProfile): string {
  if (profile.customAvatarDataUrl) {
    if (profile.customAvatarColor) return profile.customAvatarColor;
    const cached = customColorCache.get(profile.customAvatarDataUrl);
    if (cached) return cached;
  }
  const preset =
    PRESET_AVATARS.find((a) => a.id === profile.avatarId) || PRESET_AVATARS[0];
  return preset.bg;
}

export function preloadCharacterImages(): void {
  if (typeof Image === 'undefined') return;
  (Object.keys(CHARACTERS) as CharacterId[]).forEach((id) => {
    if (charImgCache.has(id)) return;
    const info = CHARACTERS[id];
    const img = new Image();
    let triedPic = false;
    img.onload = () => {
      charImgCache.set(id, img);
    };
    img.onerror = () => {
      if (!triedPic) {
        triedPic = true;
        img.src = `./pic/${info.imageFile}`;
      } else {
        charImgCache.set(id, 'error');
      }
    };
    img.src = `./img/${info.imageFile}`;
  });
}

export function getPlayerCustomImage(
  dataUrl: string | null
): HTMLImageElement | null {
  if (!dataUrl || typeof Image === 'undefined') {
    customPlayerImgUrl = null;
    customPlayerImg = null;
    return null;
  }
  if (dataUrl !== customPlayerImgUrl) {
    customPlayerImgUrl = dataUrl;
    const img = new Image();
    img.onload = () => {
      customPlayerImg = img;
      if (!customColorCache.has(dataUrl)) {
        customColorCache.set(dataUrl, sampleDominantHex(img));
      }
    };
    img.onerror = () => {
      customPlayerImg = 'error';
    };
    img.src = dataUrl;
    customPlayerImg = img;
  }
  if (
    customPlayerImg &&
    customPlayerImg !== 'error' &&
    customPlayerImg.complete &&
    customPlayerImg.naturalWidth > 0
  ) {
    if (!customColorCache.has(dataUrl)) {
      customColorCache.set(dataUrl, sampleDominantHex(customPlayerImg));
    }
    return customPlayerImg;
  }
  return null;
}

function drawPresetAvatarVector(
  ctx: CanvasRenderingContext2D,
  avatarId: string,
  r: number
) {
  const s = r / 28;
  ctx.save();
  ctx.scale(s, s);

  if (avatarId === 'fox_spirit') {
    // Ears
    ctx.fillStyle = '#ea580c';
    ctx.beginPath();
    ctx.moveTo(-14, -2);
    ctx.lineTo(-12, -18);
    ctx.lineTo(-2, -9);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(14, -2);
    ctx.lineTo(12, -18);
    ctx.lineTo(2, -9);
    ctx.closePath();
    ctx.fill();
    // Head
    ctx.fillStyle = '#fb923c';
    ctx.beginPath();
    ctx.ellipse(0, 3, 15, 13, 0, 0, Math.PI * 2);
    ctx.fill();
    // Cream cheeks
    ctx.fillStyle = '#fff7ed';
    ctx.beginPath();
    ctx.ellipse(0, 8, 12, 7.5, 0, 0, Math.PI * 2);
    ctx.fill();
    // Eyes & nose
    ctx.fillStyle = '#1e1b4b';
    ctx.beginPath();
    ctx.arc(-6, 1, 2.2, 0, Math.PI * 2);
    ctx.arc(6, 1, 2.2, 0, Math.PI * 2);
    ctx.arc(0, 6.5, 2.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(251,113,133,0.6)';
    ctx.beginPath();
    ctx.ellipse(-9.5, 5, 2.6, 1.4, 0, 0, Math.PI * 2);
    ctx.ellipse(9.5, 5, 2.6, 1.4, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (avatarId === 'moon_cat') {
    ctx.fillStyle = '#6366f1';
    ctx.beginPath();
    ctx.moveTo(-13, -3);
    ctx.lineTo(-11, -18);
    ctx.lineTo(-1, -9);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(13, -3);
    ctx.lineTo(11, -18);
    ctx.lineTo(1, -9);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#818cf8';
    ctx.beginPath();
    ctx.ellipse(0, 3, 14.5, 12.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.arc(0, -5, 3.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#818cf8';
    ctx.beginPath();
    ctx.arc(1.8, -5.5, 2.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(-6, 2.5, 2.3, 0, Math.PI * 2);
    ctx.arc(6, 2.5, 2.3, 0, Math.PI * 2);
    ctx.fill();
  } else if (avatarId === 'star_knight') {
    ctx.fillStyle = '#10b981';
    ctx.beginPath();
    ctx.moveTo(0, -17);
    ctx.lineTo(14, -11);
    ctx.lineTo(13, 3);
    ctx.quadraticCurveTo(9, 14, 0, 18);
    ctx.quadraticCurveTo(-9, 14, -13, 3);
    ctx.lineTo(-14, -11);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const ang = -Math.PI / 2 + (i * Math.PI) / 5;
      const rad = i % 2 === 0 ? 8.5 : 3.8;
      const px = Math.cos(ang) * rad;
      const py = Math.sin(ang) * rad;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
  } else if (avatarId === 'rose_mage') {
    ctx.strokeStyle = '#4ade80';
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.moveTo(0, 4);
    ctx.lineTo(0, 18);
    ctx.stroke();
    ctx.fillStyle = '#e11d48';
    ctx.beginPath();
    ctx.arc(0, -3, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fb7185';
    ctx.beginPath();
    ctx.arc(0, -3, 7.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff1f2';
    ctx.beginPath();
    ctx.arc(0, -3, 3, 0, Math.PI * 2);
    ctx.fill();
  } else if (avatarId === 'dragon_heart') {
    ctx.fillStyle = '#fbbf24';
    ctx.beginPath();
    ctx.moveTo(-10, -8);
    ctx.lineTo(-14, -19);
    ctx.lineTo(-4, -12);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(10, -8);
    ctx.lineTo(14, -19);
    ctx.lineTo(4, -12);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#22d3ee';
    ctx.beginPath();
    ctx.ellipse(0, 2, 15, 13, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#a5f3fc';
    ctx.beginPath();
    ctx.ellipse(0, 8, 10, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(-6, 0, 2.4, 0, Math.PI * 2);
    ctx.arc(6, 0, 2.4, 0, Math.PI * 2);
    ctx.fill();
  } else if (avatarId === 'strawberry_bunny') {
    ctx.fillStyle = '#fbcfe8';
    ctx.beginPath();
    ctx.ellipse(-7, -14, 4, 10, 0, 0, Math.PI * 2);
    ctx.ellipse(7, -14, 4, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f472b6';
    ctx.beginPath();
    ctx.ellipse(-7, -13, 2, 6, 0, 0, Math.PI * 2);
    ctx.ellipse(7, -13, 2, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff1f2';
    ctx.beginPath();
    ctx.ellipse(0, 4, 14, 11.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#3c241d';
    ctx.beginPath();
    ctx.arc(-6, 2, 2.2, 0, Math.PI * 2);
    ctx.arc(6, 2, 2.2, 0, Math.PI * 2);
    ctx.fill();
  } else if (avatarId === 'sun_shiba') {
    ctx.fillStyle = '#d97706';
    ctx.beginPath();
    ctx.moveTo(-13, -3);
    ctx.lineTo(-11, -18);
    ctx.lineTo(-2, -9);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(13, -3);
    ctx.lineTo(11, -18);
    ctx.lineTo(2, -9);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#f59e0b';
    ctx.beginPath();
    ctx.ellipse(0, 3, 15, 13, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fffbeb';
    ctx.beginPath();
    ctx.ellipse(0, 8, 11, 7.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1e1b4b';
    ctx.beginPath();
    ctx.arc(-6, 2, 2.2, 0, Math.PI * 2);
    ctx.arc(6, 2, 2.2, 0, Math.PI * 2);
    ctx.arc(0, 6.5, 2.4, 0, Math.PI * 2);
    ctx.fill();
  } else if (avatarId === 'mint_owl') {
    ctx.fillStyle = '#2dd4bf';
    ctx.beginPath();
    ctx.ellipse(0, 2, 15, 13.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(-6, 0, 5.5, 0, Math.PI * 2);
    ctx.arc(6, 0, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(-6, 0, 2.5, 0, Math.PI * 2);
    ctx.arc(6, 0, 2.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fbbf24';
    ctx.beginPath();
    ctx.moveTo(0, 8);
    ctx.lineTo(-3.2, 3.5);
    ctx.lineTo(3.2, 3.5);
    ctx.closePath();
    ctx.fill();
  } else if (avatarId === 'berry_panda') {
    ctx.fillStyle = '#4c1d95';
    ctx.beginPath();
    ctx.arc(-11, -11, 5.2, 0, Math.PI * 2);
    ctx.arc(11, -11, 5.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#faf5ff';
    ctx.beginPath();
    ctx.ellipse(0, 3, 15, 12.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#5b21b6';
    ctx.beginPath();
    ctx.ellipse(-6.5, 1.5, 4.2, 3.3, -0.3, 0, Math.PI * 2);
    ctx.ellipse(6.5, 1.5, 4.2, 3.3, 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(-6.5, 1.5, 1.5, 0, Math.PI * 2);
    ctx.arc(6.5, 1.5, 1.5, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // crown_girl
    ctx.fillStyle = '#fbbf24';
    ctx.strokeStyle = '#fef3c7';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-14, 9);
    ctx.lineTo(-16, -8);
    ctx.lineTo(-7, 0);
    ctx.lineTo(0, -13);
    ctx.lineTo(7, 0);
    ctx.lineTo(16, -8);
    ctx.lineTo(14, 9);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(-14, 9, 28, 5);
    ctx.fillStyle = '#fb7185';
    ctx.beginPath();
    ctx.arc(0, 1, 3.2, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

export function drawPlayerAvatarOnCanvas(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  profile: PlayerProfile,
  opts?: { rotation?: number; scaleX?: number; scaleY?: number; hitFlash?: boolean }
): void {
  const frameHex = getPlayerAvatarFrameColor(profile);
  const preset =
    PRESET_AVATARS.find((a) => a.id === profile.avatarId) || PRESET_AVATARS[0];
  const img = getPlayerCustomImage(profile.customAvatarDataUrl);

  ctx.save();
  ctx.translate(x, y);
  if (opts?.rotation) ctx.rotate(opts.rotation);
  if (opts?.scaleX || opts?.scaleY) {
    ctx.scale(opts.scaleX ?? 1, opts.scaleY ?? 1);
  }

  // Outer aura matched to avatar color
  ctx.beginPath();
  ctx.arc(0, 0, radius + 3.5, 0, Math.PI * 2);
  ctx.fillStyle = opts?.hitFlash ? '#ffffff' : frameHex;
  ctx.fill();

  // Clip circle
  ctx.save();
  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, Math.PI * 2);
  ctx.clip();

  if (img) {
    const aspect = img.naturalWidth / img.naturalHeight;
    let dw = radius * 2;
    let dh = radius * 2;
    if (aspect > 1) dw = dh * aspect;
    else dh = dw / aspect;
    ctx.drawImage(img, -dw / 2, -dh / 2, dw, dh);
  } else {
    const grad = ctx.createRadialGradient(
      -radius * 0.25,
      -radius * 0.25,
      radius * 0.1,
      0,
      0,
      radius
    );
    grad.addColorStop(0, '#ffffff38');
    grad.addColorStop(1, preset.bg);
    ctx.fillStyle = preset.bg;
    ctx.fillRect(-radius, -radius, radius * 2, radius * 2);
    ctx.fillStyle = grad;
    ctx.fillRect(-radius, -radius, radius * 2, radius * 2);

    drawPresetAvatarVector(ctx, preset.id, radius);
  }

  if (opts?.hitFlash) {
    ctx.fillStyle = 'rgba(255,255,255,0.65)';
    ctx.fillRect(-radius, -radius, radius * 2, radius * 2);
  }
  ctx.restore();

  // Subtle light bevel inside the avatar-colored frame so rim reads crisply
  ctx.beginPath();
  ctx.arc(0, 0, radius - 0.5, 0, Math.PI * 2);
  ctx.lineWidth = 1.2;
  ctx.strokeStyle = 'rgba(255, 250, 242, 0.42)';
  ctx.stroke();

  // Crisp ring matching the player's avatar color
  ctx.beginPath();
  ctx.arc(0, 0, radius + 1.2, 0, Math.PI * 2);
  ctx.lineWidth = Math.max(2.2, radius * 0.14);
  ctx.strokeStyle = opts?.hitFlash ? '#ffffff' : frameHex;
  ctx.stroke();

  ctx.restore();
}

export function drawCharacterAvatarOnCanvas(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  charId: CharacterId,
  opts?: { ringColor?: string; hitFlash?: boolean; angry?: boolean; hideLabel?: boolean }
): void {
  const info = CHARACTERS[charId];
  const cached = charImgCache.get(charId);
  const ring = opts?.hitFlash ? '#ffffff' : opts?.ringColor ?? info.accentColor;

  ctx.save();
  ctx.translate(x, y);

  // Outer ring
  ctx.beginPath();
  ctx.arc(0, 0, radius + 3, 0, Math.PI * 2);
  ctx.fillStyle = ring;
  ctx.fill();

  ctx.save();
  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, Math.PI * 2);
  ctx.clip();

  if (
    cached &&
    cached !== 'error' &&
    cached.complete &&
    cached.naturalWidth > 0
  ) {
    const aspect = cached.naturalWidth / cached.naturalHeight;
    let dw = radius * 2;
    let dh = radius * 2;
    if (aspect > 1) dw = dh * aspect;
    else dh = dw / aspect;
    ctx.drawImage(cached, -dw / 2, -dh / 2, dw, dh);
  } else {
    ctx.fillStyle = info.bgColor;
    ctx.fillRect(-radius, -radius, radius * 2, radius * 2);

    const g = ctx.createRadialGradient(0, -radius * 0.2, 2, 0, 0, radius);
    g.addColorStop(0, info.accentColor + '55');
    g.addColorStop(1, 'transparent');
    ctx.fillStyle = g;
    ctx.fillRect(-radius, -radius, radius * 2, radius * 2);

    ctx.fillStyle = info.accentColor;
    ctx.beginPath();
    ctx.ellipse(0, radius * 0.85, radius * 0.72, radius * 0.48, 0, 0, Math.PI * 2);
    ctx.fill();

    const headR = radius * (charId === 'boss_mouse' ? 0.5 : 0.44);

    ctx.fillStyle = info.skinColor;
    ctx.beginPath();
    ctx.arc(0, -radius * 0.04, headR, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = info.hairColor;
    ctx.beginPath();
    ctx.arc(0, -radius * 0.14, headR * 1.02, Math.PI, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#0f172a';
    const eyeY = -radius * 0.06;
    const eyeX = headR * 0.36;
    if (charId === 'simon') {
      ctx.lineWidth = Math.max(1.5, radius * 0.07);
      ctx.strokeStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(-eyeX, eyeY + 2, headR * 0.16, Math.PI * 1.1, Math.PI * 1.9);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(eyeX, eyeY + 2, headR * 0.16, Math.PI * 1.1, Math.PI * 1.9);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.arc(-eyeX, eyeY, Math.max(1.5, radius * 0.07), 0, Math.PI * 2);
      ctx.arc(eyeX, eyeY, Math.max(1.5, radius * 0.07), 0, Math.PI * 2);
      ctx.fill();
    }

    if (opts?.angry || info.role === 'enemy') {
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = Math.max(1.5, radius * 0.06);
      ctx.beginPath();
      ctx.moveTo(-eyeX - 4, eyeY - 6);
      ctx.lineTo(-eyeX + 3, eyeY - 3);
      ctx.moveTo(eyeX + 4, eyeY - 6);
      ctx.lineTo(eyeX - 3, eyeY - 3);
      ctx.stroke();
    }

    ctx.strokeStyle = '#7c2d12';
    ctx.lineWidth = Math.max(1.5, radius * 0.06);
    ctx.beginPath();
    if (info.role === 'enemy') {
      ctx.arc(0, radius * 0.18, headR * 0.24, Math.PI * 1.15, Math.PI * 1.85);
    } else {
      ctx.arc(0, radius * 0.08, headR * 0.25, 0.15 * Math.PI, 0.85 * Math.PI);
    }
    ctx.stroke();

    if (!opts?.hideLabel) {
      ctx.fillStyle = 'rgba(15,23,42,0.78)';
      ctx.fillRect(-radius, radius * 0.5, radius * 2, radius * 0.55);
      ctx.fillStyle = '#f8fafc';
      ctx.font = `700 ${Math.max(8, Math.round(radius * 0.34))}px Manrope, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(info.name.slice(0, 7), 0, radius * 0.72);
    }
  }

  if (opts?.hitFlash) {
    ctx.fillStyle = 'rgba(255,255,255,0.65)';
    ctx.fillRect(-radius, -radius, radius * 2, radius * 2);
  }
  ctx.restore();

  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, Math.PI * 2);
  ctx.lineWidth = Math.max(2, radius * 0.12);
  ctx.strokeStyle = ring;
  ctx.stroke();

  ctx.restore();
}
