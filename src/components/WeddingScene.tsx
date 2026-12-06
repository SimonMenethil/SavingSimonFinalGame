import React, { useEffect, useRef, useState } from 'react';
import { Heart, Map as MapIcon, RotateCcw, Sparkles } from 'lucide-react';
import weddingCathedralImgSrc from '../assets/images/bg_wedding_cathedral_1796409563547.jpg';
import { CHARACTERS } from '../data/characters';
import { CharacterId, PlayerProfile } from '../types/game';
import { sfx } from '../utils/audio';
import {
  drawCharacterAvatarOnCanvas,
  drawPlayerAvatarOnCanvas,
} from '../utils/avatarRenderer';

interface WeddingSceneProps {
  profile: PlayerProfile;
  muted: boolean;
  onExitToMap: () => void;
}

interface Petal {
  x: number;
  y: number;
  vx: number;
  vy: number;
  rot: number;
  vrot: number;
  size: number;
  color: string;
  isHeart: boolean;
}

const LOGICAL_W = 420;
const LOGICAL_H = 620;

const GUEST_CHARS: CharacterId[] = [
  'depro',
  'omlet',
  'sahiko',
  'benzi',
  'zeus',
  'dionis',
  'dezelings',
  'meff',
];

function drawGuestPerson(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  suitColor: string,
  charId: CharacterId | null,
  cheerPhase: number,
  clapping: boolean
) {
  const bounce = clapping ? Math.abs(Math.sin(cheerPhase)) * 5 : Math.sin(cheerPhase * 0.4) * 1.2;
  c.save();
  c.translate(x, y - bounce);

  // Seated pew shoulders/torso
  c.fillStyle = suitColor;
  c.strokeStyle = '#1f1215';
  c.lineWidth = 1.4;
  c.beginPath();
  c.roundRect(-13, 6, 26, 20, 6);
  c.fill();
  c.stroke();

  // Collar / tie detail
  c.fillStyle = '#fffaf2';
  c.beginPath();
  c.moveTo(-4, 6);
  c.lineTo(0, 14);
  c.lineTo(4, 6);
  c.closePath();
  c.fill();

  // Raised cheering / clapping arms
  const armLift = clapping ? Math.sin(cheerPhase * 2) * 5 : 0;
  c.strokeStyle = suitColor;
  c.lineWidth = 4.5;
  c.lineCap = 'round';
  c.beginPath();
  c.moveTo(-12, 10);
  c.lineTo(-17, clapping ? -2 + armLift : 14);
  c.moveTo(12, 10);
  c.lineTo(17, clapping ? -2 - armLift : 14);
  c.stroke();

  if (charId) {
    drawCharacterAvatarOnCanvas(c, 0, -2, 11, charId, { hideLabel: true });
  } else {
    c.fillStyle = '#f3cfb6';
    c.strokeStyle = '#3c241d';
    c.lineWidth = 1.3;
    c.beginPath();
    c.arc(0, -2, 9.5, 0, Math.PI * 2);
    c.fill();
    c.stroke();
    c.fillStyle = '#3b241d';
    c.beginPath();
    c.arc(0, -5, 9.5, Math.PI, Math.PI * 2);
    c.fill();
    c.fillStyle = '#111827';
    c.beginPath();
    c.arc(-3, -2, 1.3, 0, Math.PI * 2);
    c.arc(3, -2, 1.3, 0, Math.PI * 2);
    c.fill();
  }
  c.restore();
}

function drawSpeechBubble(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  text: string,
  accent = '#d24b5d'
) {
  c.save();
  c.font = '800 11.5px Manrope, sans-serif';
  const words = text.split(' ');
  const lines: string[] = [];
  let cur = '';
  for (const w of words) {
    const test = cur ? `${cur} ${w}` : w;
    if (c.measureText(test).width > 210 && cur) {
      lines.push(cur);
      cur = w;
    } else {
      cur = test;
    }
  }
  if (cur) lines.push(cur);

  const bw = Math.max(
    110,
    ...lines.map((l) => c.measureText(l).width + 24)
  );
  const bh = lines.length * 15 + 16;
  const bx = Math.max(12, Math.min(LOGICAL_W - bw - 12, x - bw / 2));
  const by = Math.max(12, y - bh);

  c.fillStyle = 'rgba(255, 250, 242, 0.96)';
  c.strokeStyle = accent;
  c.lineWidth = 2.2;
  c.beginPath();
  c.roundRect(bx, by, bw, bh, 14);
  c.fill();
  c.stroke();

  // Bubble pointer tail
  const tx = Math.max(bx + 18, Math.min(bx + bw - 18, x));
  c.fillStyle = 'rgba(255, 250, 242, 0.96)';
  c.beginPath();
  c.moveTo(tx - 6, by + bh - 1);
  c.lineTo(tx, by + bh + 9);
  c.lineTo(tx + 6, by + bh - 1);
  c.closePath();
  c.fill();

  c.fillStyle = '#3c241d';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  lines.forEach((line, idx) => {
    c.fillText(line, bx + bw / 2, by + 15 + idx * 15);
  });
  c.restore();
}

export const WeddingScene: React.FC<WeddingSceneProps> = ({
  profile,
  muted,
  onExitToMap,
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [replaySeed, setReplaySeed] = useState(0);
  const [showYesBtn, setShowYesBtn] = useState(false);
  const [yesBtnOpacity, setYesBtnOpacity] = useState(0);
  const [curtainClosed, setCurtainClosed] = useState(false);
  const [showReplayActions, setShowReplayActions] = useState(false);

  const stageRef = useRef<'walk' | 'vow' | 'kiss' | 'curtain'>('walk');
  const stageTimeRef = useRef(0);

  useEffect(() => {
    if (!muted) {
      sfx.unlockAudio();
      sfx.startWeddingMusic();
      return () => sfx.stopWeddingMusic();
    }
    sfx.stopWeddingMusic();
    return undefined;
  }, [muted, replaySeed]);

  useEffect(() => {
    stageRef.current = 'walk';
    stageTimeRef.current = 0;
    setShowYesBtn(false);
    setYesBtnOpacity(0);
    setCurtainClosed(false);
    setShowReplayActions(false);

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const bgImg = new Image();
    bgImg.src = weddingCathedralImgSrc;

    const petals: Petal[] = [];
    for (let i = 0; i < 28; i++) {
      petals.push({
        x: Math.random() * LOGICAL_W,
        y: Math.random() * LOGICAL_H,
        vx: (Math.random() - 0.5) * 18,
        vy: 18 + Math.random() * 24,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 2.5,
        size: 4 + Math.random() * 4,
        color: i % 2 === 0 ? '#fda4af' : '#fff1f2',
        isHeart: i % 5 === 0,
      });
    }

    let raf = 0;
    let lastTime = performance.now();
    let totalTime = 0;
    let vowTriggered = false;
    let curtainTimerStarted = false;

    const loop = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;
      totalTime += dt;
      stageTimeRef.current += dt;

      // Automatic walk -> vow progression (zero tapping required!)
      if (stageRef.current === 'walk' && stageTimeRef.current >= 6.8 && !vowTriggered) {
        vowTriggered = true;
        stageRef.current = 'vow';
        stageTimeRef.current = 0;
        sfx.npcSpeak();
        setShowYesBtn(true);
        setTimeout(() => setYesBtnOpacity(1), 160);
      }

      if (stageRef.current === 'kiss' && stageTimeRef.current >= 2.7 && !curtainTimerStarted) {
        curtainTimerStarted = true;
        stageRef.current = 'curtain';
        setCurtainClosed(true);
        setTimeout(() => setShowReplayActions(true), 1250);
      }

      // Update petals & hearts
      const kissBurst = stageRef.current === 'kiss' || stageRef.current === 'curtain';
      for (let i = petals.length - 1; i >= 0; i--) {
        const p = petals[i];
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.rot += p.vrot * dt;
        if (kissBurst && p.isHeart && p.vy < 0) {
          p.vy += 120 * dt;
        }
        if (p.y > LOGICAL_H + 30) {
          p.y = -18;
          p.x = Math.random() * LOGICAL_W;
          if (kissBurst) {
            p.vy = 45 + Math.random() * 65;
          }
        }
      }

      // === RENDER WEDDING SCENE ===
      ctx.clearRect(0, 0, LOGICAL_W, LOGICAL_H);

      // 1. Cathedral background image with warm soft framing
      if (bgImg.complete && bgImg.naturalWidth > 0) {
        const aspect = bgImg.naturalWidth / bgImg.naturalHeight;
        let dw = LOGICAL_W;
        let dh = LOGICAL_H;
        if (dw / dh < aspect) {
          dw = dh * aspect;
        } else {
          dh = dw / aspect;
        }
        ctx.drawImage(bgImg, (LOGICAL_W - dw) / 2, (LOGICAL_H - dh) / 2, dw, dh);
      } else {
        const g = ctx.createLinearGradient(0, 0, 0, LOGICAL_H);
        g.addColorStop(0, '#451d2e');
        g.addColorStop(0.5, '#8c4b5f');
        g.addColorStop(1, '#f7e4d4');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);
      }

      // Warm rosy sunbeam glaze + crimson carpet aisle perspective
      ctx.fillStyle = 'rgba(255, 240, 232, 0.14)';
      ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);

      // Red velvet aisle runner leading to altar
      ctx.save();
      ctx.fillStyle = '#9f1239';
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(LOGICAL_W * 0.42, 245);
      ctx.lineTo(LOGICAL_W * 0.58, 245);
      ctx.lineTo(LOGICAL_W * 0.68, LOGICAL_H);
      ctx.lineTo(LOGICAL_W * 0.32, LOGICAL_H);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      // 2. Seated Cheering Guests along left & right pews (rows back to front)
      const pewRows = [310, 385, 465, 545];
      const suitPalette = ['#334155', '#6d28d9', '#0f766e', '#9f1239', '#b45309', '#4338ca'];
      const clapping = stageRef.current === 'kiss' || stageRef.current === 'curtain';
      let gIdx = 0;
      for (let r = 0; r < pewRows.length; r++) {
        const py = pewRows[r];
        // Wooden pew bench
        ctx.fillStyle = '#5c331d';
        ctx.fillRect(10, py + 12, 120, 11);
        ctx.fillRect(LOGICAL_W - 130, py + 12, 120, 11);

        // Left guests (3 per pew)
        for (const gx of [34, 72, 108]) {
          const cid = gIdx < GUEST_CHARS.length ? GUEST_CHARS[gIdx] : null;
          drawGuestPerson(
            ctx,
            gx,
            py,
            suitPalette[(gIdx + r) % suitPalette.length],
            cid,
            totalTime * 7 + gIdx,
            clapping
          );
          gIdx++;
        }
        // Right guests (3 per pew)
        for (const gx of [LOGICAL_W - 108, LOGICAL_W - 72, LOGICAL_W - 34]) {
          const cid = gIdx < GUEST_CHARS.length ? GUEST_CHARS[gIdx] : null;
          drawGuestPerson(
            ctx,
            gx,
            py,
            suitPalette[(gIdx + r + 2) % suitPalette.length],
            cid,
            totalTime * 7 + gIdx + 1.5,
            clapping
          );
          gIdx++;
        }
      }

      // 3. Floral Wedding Altar Arch framing the Priest & Couple
      const altarY = 235;
      ctx.save();
      ctx.strokeStyle = '#fffaf2';
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.arc(LOGICAL_W / 2, altarY - 12, 92, Math.PI, Math.PI * 2);
      ctx.stroke();
      for (let a = Math.PI; a <= Math.PI * 2; a += 0.22) {
        const fx = LOGICAL_W / 2 + Math.cos(a) * 92;
        const fy = altarY - 12 + Math.sin(a) * 92;
        ctx.fillStyle = a % 0.44 < 0.22 ? '#fb7185' : '#fce7f3';
        ctx.beginPath();
        ctx.arc(fx, fy, 7.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#4ade80';
        ctx.beginPath();
        ctx.arc(fx + 5, fy + 4, 3.5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      // 4. Detailed Priest standing at center altar
      const priestX = LOGICAL_W / 2;
      const priestY = altarY - 10;
      ctx.save();
      ctx.translate(priestX, priestY);
      // White & gold cassock robe
      ctx.fillStyle = '#fffbeb';
      ctx.strokeStyle = '#92400e';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(-20, 48);
      ctx.lineTo(-14, 4);
      ctx.lineTo(14, 4);
      ctx.lineTo(20, 48);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Gold embroidered stole
      ctx.fillStyle = '#fbbf24';
      ctx.fillRect(-5, 6, 10, 38);
      ctx.strokeStyle = '#92400e';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, 12);
      ctx.lineTo(0, 22);
      ctx.moveTo(-4, 16);
      ctx.lineTo(4, 16);
      ctx.stroke();
      // Open ceremonial vow book
      ctx.fillStyle = '#7c2d12';
      ctx.fillRect(-11, 24, 22, 12);
      ctx.fillStyle = '#fffaf2';
      ctx.fillRect(-9, 25.5, 8, 9);
      ctx.fillRect(1, 25.5, 8, 9);
      // Priest head, miter hat & kind beard
      ctx.fillStyle = '#fde2c8';
      ctx.beginPath();
      ctx.arc(0, -8, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#e2e8f0'; // white beard
      ctx.beginPath();
      ctx.arc(0, -3, 10, 0.1 * Math.PI, 0.9 * Math.PI);
      ctx.fill();
      ctx.fillStyle = '#fffbeb';
      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(-10, -16);
      ctx.lineTo(0, -33);
      ctx.lineTo(10, -16);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#1e293b';
      ctx.beginPath();
      ctx.arc(-4, -9, 1.5, 0, Math.PI * 2);
      ctx.arc(4, -9, 1.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // 5. Simon in Groom Tuxedo standing on the right side of the altar
      const kissPull =
        stageRef.current === 'kiss' || stageRef.current === 'curtain'
          ? Math.min(1, stageTimeRef.current * 1.4)
          : 0;
      const simonX = LOGICAL_W / 2 + 46 - kissPull * 26;
      const simonY = altarY + 34;

      ctx.save();
      ctx.translate(simonX, simonY);
      // Tuxedo jacket & trousers
      ctx.fillStyle = '#1e293b';
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.roundRect(-14, 14, 28, 34, 5);
      ctx.fill();
      ctx.stroke();
      // White shirt V & bow tie
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.moveTo(-6, 14);
      ctx.lineTo(0, 30);
      ctx.lineTo(6, 14);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#e11d48';
      ctx.beginPath();
      ctx.moveTo(-5, 16);
      ctx.lineTo(5, 20);
      ctx.lineTo(5, 16);
      ctx.lineTo(-5, 20);
      ctx.closePath();
      ctx.fill();
      // Rose boutonniere
      ctx.fillStyle = '#fb7185';
      ctx.beginPath();
      ctx.arc(8, 22, 3, 0, Math.PI * 2);
      ctx.fill();
      drawCharacterAvatarOnCanvas(ctx, 0, 0, 17, 'simon', {
        hideLabel: true,
        ringColor: '#fbbf24',
      });
      ctx.restore();

      // 6. Player (Соня) in Detailed White Wedding Dress + Veil + Rose Bouquet
      let sonyaX = LOGICAL_W / 2;
      let sonyaY = LOGICAL_H - 72;
      let walkStep = 0;

      if (stageRef.current === 'walk') {
        const p = Math.min(1, stageTimeRef.current / 6.8);
        const smooth = p * p * (3 - 2 * p);
        sonyaY = (LOGICAL_H - 70) * (1 - smooth) + (altarY + 36) * smooth;
        sonyaX = LOGICAL_W / 2 * (1 - smooth) + (LOGICAL_W / 2 - 46) * smooth;
        walkStep = Math.sin(totalTime * 7) * 3.5;
      } else {
        sonyaY = altarY + 36;
        sonyaX = LOGICAL_W / 2 - 46 + kissPull * 26;
      }

      ctx.save();
      ctx.translate(sonyaX, sonyaY + walkStep * 0.35);

      // Flowing translucent bridal veil behind head
      ctx.fillStyle = 'rgba(255, 255, 255, 0.78)';
      ctx.beginPath();
      ctx.moveTo(-14, -14);
      ctx.quadraticCurveTo(-28, 12, -24, 48);
      ctx.lineTo(24, 48);
      ctx.quadraticCurveTo(28, 12, 14, -14);
      ctx.closePath();
      ctx.fill();

      // Layered white ballgown wedding dress
      const dressGrad = ctx.createLinearGradient(0, 14, 0, 56);
      dressGrad.addColorStop(0, '#ffffff');
      dressGrad.addColorStop(1, '#fce7f3');
      ctx.fillStyle = dressGrad;
      ctx.strokeStyle = '#f9a8d4';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(-10, 14);
      ctx.lineTo(10, 14);
      ctx.quadraticCurveTo(26, 36, 28, 54);
      ctx.quadraticCurveTo(0, 60, -28, 54);
      ctx.quadraticCurveTo(-26, 36, -10, 14);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Lace waist sash
      ctx.strokeStyle = '#fb7185';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-12, 22);
      ctx.quadraticCurveTo(0, 26, 12, 22);
      ctx.stroke();

      // Bridal rose bouquet held in front
      ctx.fillStyle = '#4ade80';
      ctx.beginPath();
      ctx.arc(8, 25, 7, 0, Math.PI * 2);
      ctx.fill();
      for (const [rx, ry, rc] of [
        [6, 23, '#f43f5e'],
        [10, 24, '#fda4af'],
        [8, 27, '#fff1f2'],
      ] as [number, number, string][]) {
        ctx.fillStyle = rc;
        ctx.beginPath();
        ctx.arc(rx, ry, 3.2, 0, Math.PI * 2);
        ctx.fill();
      }

      // Player Avatar head + sparkling tiara
      drawPlayerAvatarOnCanvas(ctx, 0, 0, 17, profile);
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.moveTo(-9, -14);
      ctx.lineTo(-5, -23);
      ctx.lineTo(0, -17);
      ctx.lineTo(5, -23);
      ctx.lineTo(9, -14);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      // 7. Dialogue Bubbles & Kiss Celebration Hearts
      if (stageRef.current === 'vow') {
        drawSpeechBubble(
          ctx,
          priestX,
          priestY - 46,
          'Клянетесь ли вы любить и беречь Симона вечно?',
          '#d97706'
        );
      } else if (stageRef.current === 'kiss' || stageRef.current === 'curtain') {
        // Floating glowing heart above kiss
        const pulse = 1 + Math.sin(totalTime * 10) * 0.14;
        ctx.save();
        ctx.translate(LOGICAL_W / 2, altarY + 8);
        ctx.scale(pulse, pulse);
        ctx.fillStyle = '#f43f5e';
        ctx.beginPath();
        ctx.moveTo(0, 6);
        ctx.bezierCurveTo(-16, -6, -16, -20, 0, -10);
        ctx.bezierCurveTo(16, -20, 16, -6, 0, 6);
        ctx.fill();
        ctx.restore();

        drawSpeechBubble(ctx, sonyaX - 28, sonyaY - 34, 'Да!', '#e11d48');
        drawSpeechBubble(ctx, simonX + 28, simonY - 34, 'Люблю тебя!', '#d97706');
      }

      // 8. Petals & Burst Hearts
      for (const p of petals) {
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        if (p.isHeart) {
          const s = p.size * 0.85;
          ctx.beginPath();
          ctx.moveTo(0, s * 0.45);
          ctx.bezierCurveTo(-s, -s * 0.3, -s, -s * 1.1, 0, -s * 0.45);
          ctx.bezierCurveTo(s, -s * 1.1, s, -s * 0.3, 0, s * 0.45);
          ctx.fill();
        } else {
          ctx.beginPath();
          ctx.ellipse(0, 0, p.size, p.size * 0.55, 0, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      raf = requestAnimationFrame(loop);
    };

    const spawnHeartExplosion = () => {
      for (let i = 0; i < 95; i++) {
        const ang = (i / 95) * Math.PI * 2 + Math.random() * 0.3;
        const spd = 70 + Math.random() * 210;
        petals.push({
          x: LOGICAL_W / 2 + (Math.random() - 0.5) * 26,
          y: 265 + (Math.random() - 0.5) * 20,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 45,
          rot: Math.random() * Math.PI * 2,
          vrot: (Math.random() - 0.5) * 5,
          size: 6 + Math.random() * 7,
          color: i % 3 === 0 ? '#f43f5e' : i % 3 === 1 ? '#fb7185' : '#fbcfe8',
          isHeart: true,
        });
      }
    };

    (canvas as unknown as { __spawnHearts?: () => void }).__spawnHearts = spawnHeartExplosion;

    raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
    };
  }, [profile, replaySeed]);

  const handleSayYes = () => {
    if (stageRef.current !== 'vow') return;
    stageRef.current = 'kiss';
    stageTimeRef.current = 0;
    setShowYesBtn(false);
    sfx.kissChime();
    sfx.victory();
    const canvas = canvasRef.current as
      | (HTMLCanvasElement & { __spawnHearts?: () => void })
      | null;
    canvas?.__spawnHearts?.();
  };

  return (
    <div
      data-testid="wedding-scene"
      className="relative w-full h-full flex flex-col items-center justify-center overflow-hidden select-none p-2 sm:p-4"
      style={{
        background:
          'radial-gradient(ellipse at 50% 25%, #6d243b 0%, #3d1423 62%, #1f0a12 100%)',
      }}
    >
      <div className="relative aspect-[420/620] w-full max-w-[420px] max-h-[90vh] rounded-3xl overflow-hidden border-2 border-[#f9a8d4]/60 shadow-[0_24px_60px_rgba(0,0,0,0.75)] bg-[#3a1624]">
        <canvas
          ref={canvasRef}
          width={LOGICAL_W}
          height={LOGICAL_H}
          data-testid="wedding-canvas"
          className="w-full h-full block"
        />

        {/* Single "ДА!" Button appearing smoothly after Priest's Vow */}
        {showYesBtn && (
          <div
            className="absolute inset-x-0 bottom-7 flex justify-center pointer-events-none transition-opacity duration-1000"
            style={{ opacity: yesBtnOpacity }}
          >
            <button
              type="button"
              data-testid="wedding-yes-btn"
              onClick={handleSayYes}
              className="pointer-events-auto px-10 py-3.5 rounded-2xl bg-[#e11d48] hover:bg-[#be123c] active:translate-y-0.5 border-2 border-[#ffe4e6] border-b-4 border-b-[#881337] text-white font-display text-2xl font-bold shadow-[0_10px_30px_rgba(225,29,72,0.65)] cursor-pointer transition-all"
            >
              ДА!
            </button>
          </div>
        )}

        {/* Pink Silk Theatrical Curtains Closing After Kiss */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 left-0 w-1/2 transition-transform duration-[1400ms] ease-in-out z-20"
          style={{
            transform: curtainClosed ? 'translateX(0%)' : 'translateX(-102%)',
            background:
              'repeating-linear-gradient(90deg, #be185d 0px, #db2777 18px, #f472b6 30px, #9d174d 42px)',
            boxShadow: 'inset -12px 0 28px rgba(0,0,0,0.35)',
          }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 right-0 w-1/2 transition-transform duration-[1400ms] ease-in-out z-20"
          style={{
            transform: curtainClosed ? 'translateX(0%)' : 'translateX(102%)',
            background:
              'repeating-linear-gradient(90deg, #9d174d 0px, #f472b6 14px, #db2777 26px, #be185d 42px)',
            boxShadow: 'inset 12px 0 28px rgba(0,0,0,0.35)',
          }}
        />

        {/* Post-Curtain Final Actions */}
        {showReplayActions && (
          <div className="absolute inset-0 z-30 flex items-center justify-center p-6 animate-fade-in">
            <div className="w-full max-w-xs rounded-3xl bg-[#fffaf2] border-2 border-[#f9a8d4] border-b-4 border-b-[#db2777] p-6 text-center space-y-4 shadow-2xl">
              <div className="w-12 h-12 rounded-full bg-[#ffe4e6] border-2 border-[#f43f5e] mx-auto flex items-center justify-center">
                <Heart className="w-6 h-6 text-[#e11d48] fill-[#e11d48]" />
              </div>
              <div>
                <p className="text-[11px] uppercase tracking-widest font-extrabold text-[#be185d]">
                  Счастливый финал
                </p>
                <h2 className="font-display text-2xl font-bold text-[#3c241d] mt-0.5">
                  Соня & Симон
                </h2>
                <p className="text-xs text-[#6d4f43] mt-1">
                  Любовь победила все 20 испытаний {CHARACTERS.boss_mouse.name}!
                </p>
              </div>
              <div className="space-y-2.5 pt-1">
                <button
                  type="button"
                  data-testid="wedding-replay-btn"
                  onClick={() => setReplaySeed((s) => s + 1)}
                  className="w-full py-3 rounded-xl bg-[#e11d48] hover:bg-[#be123c] text-white font-extrabold text-sm flex items-center justify-center gap-2 cursor-pointer shadow-md"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>Сыграть сценку еще раз</span>
                </button>
                <button
                  type="button"
                  data-testid="wedding-exit-btn"
                  onClick={onExitToMap}
                  className="w-full py-2.5 rounded-xl bg-[#fbf1e4] hover:bg-[#f5e3cc] border border-[#e3cbb3] text-[#3c241d] font-bold text-sm flex items-center justify-center gap-2 cursor-pointer"
                >
                  <MapIcon className="w-4 h-4" />
                  <span>Вернуться на карту</span>
                </button>
              </div>
              <div className="flex items-center justify-center gap-1 text-[10px] font-bold text-[#be185d]">
                <Sparkles className="w-3 h-3" />
                <span>Навсегда вместе</span>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
