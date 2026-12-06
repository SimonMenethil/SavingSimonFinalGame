export interface Particle {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  life: number;
  maxLife: number;
  color: string;
  gravity: number;
}

export class ParticlePool {
  public readonly items: Particle[];
  private cursor = 0;

  constructor(capacity = 240) {
    this.items = Array.from({ length: capacity }, () => ({
      active: false,
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      size: 3,
      life: 0,
      maxLife: 1,
      color: '#ffffff',
      gravity: 0,
    }));
  }

  public spawn(
    x: number,
    y: number,
    vx: number,
    vy: number,
    color: string,
    size = 4,
    maxLife = 0.45,
    gravity = 180
  ): void {
    const p = this.items[this.cursor];
    this.cursor = (this.cursor + 1) % this.items.length;
    p.active = true;
    p.x = x;
    p.y = y;
    p.vx = vx;
    p.vy = vy;
    p.color = color;
    p.size = size;
    p.life = maxLife;
    p.maxLife = maxLife;
    p.gravity = gravity;
  }

  public burst(
    x: number,
    y: number,
    color: string,
    count = 14,
    speed = 180,
    size = 4
  ): void {
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
      const spd = speed * (0.45 + Math.random() * 0.7);
      this.spawn(
        x,
        y,
        Math.cos(ang) * spd,
        Math.sin(ang) * spd,
        color,
        size * (0.7 + Math.random() * 0.6),
        0.35 + Math.random() * 0.3,
        240
      );
    }
  }

  public emit(
    x: number,
    y: number,
    count = 8,
    color = '#fde047',
    speed = 140,
    maxLife = 0.4,
    size = 4
  ): void {
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = speed * (0.35 + Math.random() * 0.75);
      this.spawn(
        x,
        y,
        Math.cos(ang) * spd,
        Math.sin(ang) * spd,
        color,
        size * (0.75 + Math.random() * 0.5),
        maxLife * (0.8 + Math.random() * 0.4),
        120
      );
    }
  }

  public update(dt: number): void {
    for (let i = 0; i < this.items.length; i++) {
      const p = this.items[i];
      if (!p.active) continue;
      p.life -= dt;
      if (p.life <= 0) {
        p.active = false;
        continue;
      }
      p.vy += p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }
  }

  public draw(ctx: CanvasRenderingContext2D): void {
    for (let i = 0; i < this.items.length; i++) {
      const p = this.items[i];
      if (!p.active) continue;
      const alpha = Math.max(0, p.life / p.maxLife);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, Math.max(0.8, p.size * alpha), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  public activeCount(): number {
    let c = 0;
    for (let i = 0; i < this.items.length; i++) {
      if (this.items[i].active) c++;
    }
    return c;
  }
}

export class ShakeController {
  public trauma = 0;

  public add(amount: number): void {
    this.trauma = Math.min(1, this.trauma + amount);
  }

  public trigger(pxAmount: number): void {
    this.add(Math.min(1, Math.max(0, pxAmount / 12)));
  }

  public update(dt: number): void {
    this.trauma = Math.max(0, this.trauma - dt * 2.4);
  }

  public getOffset(maxPx = 12): { x: number; y: number } {
    if (this.trauma <= 0.001) return { x: 0, y: 0 };
    const mag = this.trauma * this.trauma * maxPx;
    return {
      x: (Math.random() * 2 - 1) * mag,
      y: (Math.random() * 2 - 1) * mag,
    };
  }
}
