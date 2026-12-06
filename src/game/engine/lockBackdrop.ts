import { drawCobblestoneFloor } from './art';

export function drawLockVaultBackdrop(
  c: CanvasRenderingContext2D,
  width: number,
  height: number,
  time: number
) {
  c.save();
  drawCobblestoneFloor(c, width, height, 0, {
    base: '#191015',
    tileA: 'rgba(214, 175, 115, 0.04)',
    tileB: 'rgba(0, 0, 0, 0.2)',
    seam: 'rgba(214, 175, 115, 0.065)',
    seedOffset: 11,
  });

  const flicker = 0.16 + Math.sin(time * 9.5) * 0.04 + Math.cos(time * 15.2) * 0.025;
  for (const tx of [width * 0.11, width * 0.89]) {
    const tg = c.createRadialGradient(tx, height * 0.42, 4, tx, height * 0.42, width * 0.22);
    tg.addColorStop(0, `rgba(251, 146, 60, ${flicker.toFixed(3)})`);
    tg.addColorStop(1, 'rgba(251, 146, 60, 0)');
    c.fillStyle = tg;
    c.fillRect(0, 0, width, height);
  }
  c.restore();
}
