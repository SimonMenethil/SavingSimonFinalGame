interface LevelMusicTheme {
  stepMs: number;
  bass: number[];
  lead: number[];
  cutoff: number;
  bassGain: number;
  leadGain: number;
  hatEveryOdd?: boolean;
}

const LEVEL_MUSIC_THEMES: Record<number, LevelMusicTheme> = {
  // 1: Метатель клинков — Crisp wooden dojo tension
  1: {
    stepMs: 260,
    bass: [110, 110, 146.83, 130.81],
    lead: [440, 493.88, 523.25, 440, 659.25, 587.33, 523.25, 493.88],
    cutoff: 920,
    bassGain: 0.04,
    leadGain: 0.032,
  },
  // 2: Прыжок от стены — Vertical castle climb bounce
  2: {
    stepMs: 220,
    bass: [130.81, 164.81, 196.0, 146.83],
    lead: [392, 440, 523.25, 659.25, 587.33, 523.25, 440, 392],
    cutoff: 1050,
    bassGain: 0.038,
    leadGain: 0.034,
    hatEveryOdd: true,
  },
  // 3: Геометрический рывок — Driving Geometry Dash pulse
  3: {
    stepMs: 185,
    bass: [110, 110, 146.83, 110, 130.81, 130.81, 164.81, 146.83],
    lead: [
      440, 523.25, 659.25, 523.25, 587.33, 659.25, 783.99, 659.25,
      440, 523.25, 659.25, 880, 783.99, 659.25, 587.33, 523.25,
    ],
    cutoff: 1250,
    bassGain: 0.05,
    leadGain: 0.038,
    hatEveryOdd: true,
  },
  // 4: Радужный реактивный полёт — Upbeat Nyan-Cat cosmic pop
  4: {
    stepMs: 170,
    bass: [174.61, 196.0, 164.81, 220.0],
    lead: [523.25, 587.33, 659.25, 783.99, 659.25, 783.99, 880, 783.99],
    cutoff: 1280,
    bassGain: 0.036,
    leadGain: 0.035,
    hatEveryOdd: true,
  },
  // 5: Аэрохоккей-дуэль (Футбольный стадион) — Stadium groove
  5: {
    stepMs: 210,
    bass: [130.81, 130.81, 174.61, 196.0],
    lead: [392, 523.25, 493.88, 523.25, 659.25, 587.33, 523.25, 392],
    cutoff: 1120,
    bassGain: 0.045,
    leadGain: 0.034,
    hatEveryOdd: true,
  },
  // 6: Вихрь клинков — Fast swirling blade dash
  6: {
    stepMs: 195,
    bass: [123.47, 123.47, 146.83, 164.81],
    lead: [493.88, 587.33, 659.25, 739.99, 659.25, 587.33, 493.88, 440],
    cutoff: 1180,
    bassGain: 0.048,
    leadGain: 0.035,
    hatEveryOdd: true,
  },
  // 7: Щит отражения — Dark obsidian arcane duel
  7: {
    stepMs: 230,
    bass: [98.0, 110.0, 116.54, 130.81],
    lead: [392, 466.16, 523.25, 466.16, 392, 349.23, 392, 440],
    cutoff: 960,
    bassGain: 0.048,
    leadGain: 0.032,
  },
  // 8: Вагонетка в шахте — Chugging underground rail rush
  8: {
    stepMs: 185,
    bass: [110, 130.81, 146.83, 130.81],
    lead: [329.63, 392, 440, 523.25, 440, 392, 329.63, 293.66],
    cutoff: 1020,
    bassGain: 0.046,
    leadGain: 0.033,
    hatEveryOdd: true,
  },
  // 9: Цепной крюк — Sweeping golden canyon swing
  9: {
    stepMs: 245,
    bass: [146.83, 196.0, 220.0, 174.61],
    lead: [440, 587.33, 659.25, 587.33, 523.25, 440, 392, 440],
    cutoff: 1100,
    bassGain: 0.038,
    leadGain: 0.032,
  },
  // 10: Босс Поляна — Brooding eight-legged boss theme
  10: {
    stepMs: 205,
    bass: [87.31, 92.5, 98.0, 103.83],
    lead: [349.23, 415.3, 493.88, 415.3, 523.25, 493.88, 415.3, 349.23],
    cutoff: 920,
    bassGain: 0.056,
    leadGain: 0.035,
    hatEveryOdd: true,
  },
  // 11: Золотой бумеранг — Neon 80s Miami retro synthwave
  11: {
    stepMs: 190,
    bass: [110, 110, 164.81, 146.83, 130.81, 130.81, 146.83, 164.81],
    lead: [440, 659.25, 587.33, 523.25, 493.88, 523.25, 659.25, 783.99],
    cutoff: 1180,
    bassGain: 0.052,
    leadGain: 0.036,
    hatEveryOdd: true,
  },
  // 12: Перекрёсток и река — Jaunty arcade hopper bounce
  12: {
    stepMs: 240,
    bass: [130.81, 164.81, 196.0, 164.81],
    lead: [523.25, 659.25, 587.33, 523.25, 440, 523.25, 587.33, 659.25],
    cutoff: 1120,
    bassGain: 0.035,
    leadGain: 0.03,
  },
  // 13: Цветовая ловушка — Tense panicked color clockwork
  13: {
    stepMs: 200,
    bass: [123.47, 130.81, 116.54, 110],
    lead: [493.88, 523.25, 466.16, 440, 523.25, 587.33, 659.25, 523.25],
    cutoff: 980,
    bassGain: 0.044,
    leadGain: 0.034,
    hatEveryOdd: true,
  },
  // 14: Сплав по порогам — Rushing river adventure surge
  14: {
    stepMs: 215,
    bass: [146.83, 164.81, 196.0, 146.83],
    lead: [440, 493.88, 587.33, 659.25, 587.33, 523.25, 493.88, 440],
    cutoff: 1120,
    bassGain: 0.042,
    leadGain: 0.034,
    hatEveryOdd: true,
  },
  // 15: Босс Мужлан — Eccentric heavy bedroom boss synth
  15: {
    stepMs: 195,
    bass: [98.0, 123.47, 130.81, 146.83],
    lead: [392, 493.88, 587.33, 523.25, 659.25, 587.33, 493.88, 440],
    cutoff: 1080,
    bassGain: 0.054,
    leadGain: 0.036,
    hatEveryOdd: true,
  },
  // 16: Хрустальный колизей — Gladiator horde frenzy
  16: {
    stepMs: 175,
    bass: [110, 110, 130.81, 146.83],
    lead: [440, 523.25, 587.33, 659.25, 783.99, 659.25, 587.33, 523.25],
    cutoff: 1200,
    bassGain: 0.052,
    leadGain: 0.036,
    hatEveryOdd: true,
  },
  // 17: Галактический прорыв — Grand sci-fi starship armada
  17: {
    stepMs: 185,
    bass: [110, 146.83, 164.81, 196.0],
    lead: [440, 587.33, 659.25, 880, 783.99, 659.25, 587.33, 523.25],
    cutoff: 1260,
    bassGain: 0.048,
    leadGain: 0.036,
    hatEveryOdd: true,
  },
  // 18: Взлом замка — High-tension stealth clockwork pulse
  18: {
    stepMs: 250,
    bass: [110, 116.54, 110, 103.83],
    lead: [329.63, 440, 349.23, 440, 392, 440, 415.3, 440],
    cutoff: 900,
    bassGain: 0.036,
    leadGain: 0.028,
  },
  // 19: Штурм ворот цитадели — Heavy siege march
  19: {
    stepMs: 205,
    bass: [98.0, 98.0, 130.81, 116.54],
    lead: [392, 466.16, 523.25, 587.33, 523.25, 466.16, 440, 392],
    cutoff: 1020,
    bassGain: 0.054,
    leadGain: 0.035,
    hatEveryOdd: true,
  },
  // 20: Лорд Мышь — Grand dark Anor Londo gothic boss symphony
  20: {
    stepMs: 195,
    bass: [82.41, 98.0, 110.0, 92.5],
    lead: [329.63, 392, 493.88, 659.25, 587.33, 523.25, 493.88, 392],
    cutoff: 1120,
    bassGain: 0.06,
    leadGain: 0.038,
    hatEveryOdd: true,
  },
};

class SoundFX {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private muted = false;

  public setMuted(m: boolean) {
    this.muted = m;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(
        m ? 0 : 0.45,
        this.ctx.currentTime,
        0.03
      );
    }
    if (m) {
      this.stopMapMusic();
      this.stopLevelMusic();
      this.stopWeddingMusic();
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  private ensureContext(): { ctx: AudioContext; out: AudioNode } | null {
    if (this.muted || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioCtx) return null;

      const ctx = new AudioCtx();
      const compressor = ctx.createDynamicsCompressor();
      compressor.threshold.value = -20;
      compressor.knee.value = 26;
      compressor.ratio.value = 3.0;
      compressor.attack.value = 0.012;
      compressor.release.value = 0.22;

      const warmth = ctx.createBiquadFilter();
      warmth.type = 'lowpass';
      warmth.frequency.value = 1420;
      warmth.Q.value = 0.35;

      const master = ctx.createGain();
      master.gain.value = 0.45;

      master.connect(warmth);
      warmth.connect(compressor);
      compressor.connect(ctx.destination);

      this.ctx = ctx;
      this.masterGain = master;
    }

    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    if (!this.masterGain) return null;
    return { ctx: this.ctx, out: this.masterGain };
  }

  private getNoiseBuffer(ctx: AudioContext): AudioBuffer {
    if (this.noiseBuffer && this.noiseBuffer.sampleRate === ctx.sampleRate) {
      return this.noiseBuffer;
    }
    const len = Math.floor(ctx.sampleRate * 0.45);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    let prev = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      prev = prev * 0.72 + white * 0.28;
      data[i] = prev;
    }
    this.noiseBuffer = buf;
    return buf;
  }

  private playSoftTone(
    freq: number,
    endFreq: number,
    duration: number,
    peakGain = 0.085,
    delaySec = 0,
    cutoffHz = 1200
  ) {
    const audio = this.ensureContext();
    if (!audio) return;
    const { ctx, out } = audio;
    const start = ctx.currentTime + delaySec;

    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = 'sine';
    const jitter = 1 + (Math.random() - 0.5) * 0.012;
    osc.frequency.setValueAtTime(Math.max(45, freq * jitter), start);
    osc.frequency.exponentialRampToValueAtTime(
      Math.max(45, endFreq * jitter),
      start + duration
    );

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(cutoffHz, start);
    filter.Q.value = 0.4;

    const attack = Math.min(0.032, duration * 0.34);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(peakGain, start + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(out);

    osc.start(start);
    osc.stop(start + duration + 0.03);
  }

  private playWhisperBreath(
    duration: number,
    cutoffHz: number,
    peakGain: number,
    delaySec = 0
  ) {
    const audio = this.ensureContext();
    if (!audio) return;
    const { ctx, out } = audio;
    const start = ctx.currentTime + delaySec;

    const src = ctx.createBufferSource();
    src.buffer = this.getNoiseBuffer(ctx);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.Q.value = 0.35;
    filter.frequency.setValueAtTime(cutoffHz, start);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(peakGain, start + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(out);

    src.start(start);
    src.stop(start + duration + 0.03);
  }

  public knock() {
    this.playSoftTone(175, 112, 0.12, 0.095, 0, 750);
    this.playSoftTone(108, 72, 0.14, 0.065, 0.01, 520);
  }

  public gateOpen() {
    const chord = [261.63, 329.63, 392.0, 523.25];
    chord.forEach((n, idx) => {
      this.playSoftTone(n, n * 1.003, 0.65, 0.075, idx * 0.09, 1250);
    });
  }

  public runeSuccess() {
    this.playSoftTone(440.0, 440.0, 0.24, 0.08, 0, 1200);
    this.playSoftTone(523.25, 523.25, 0.28, 0.075, 0.07, 1250);
    this.playSoftTone(659.25, 659.25, 0.34, 0.065, 0.14, 1300);
  }

  public error() {
    this.playSoftTone(205, 168, 0.14, 0.075, 0, 620);
    this.playSoftTone(168, 138, 0.18, 0.07, 0.11, 580);
  }

  public jump() {
    this.playSoftTone(270, 410, 0.14, 0.075, 0, 1050);
    this.playSoftTone(405, 510, 0.1, 0.035, 0.02, 1100);
  }

  public throwKnife() {
    this.playWhisperBreath(0.085, 680, 0.03, 0);
    this.playSoftTone(360, 220, 0.09, 0.055, 0, 950);
  }

  public hit() {
    this.playSoftTone(130, 62, 0.17, 0.11, 0, 380);
    this.playWhisperBreath(0.08, 320, 0.025, 0);
  }

  public pickup() {
    this.playSoftTone(493.88, 493.88, 0.16, 0.07, 0, 1200);
    this.playSoftTone(659.25, 659.25, 0.22, 0.065, 0.06, 1250);
  }

  public heal() {
    this.playSoftTone(440, 523.25, 0.2, 0.07, 0, 1250);
    this.playSoftTone(587.33, 783.99, 0.26, 0.07, 0.07, 1320);
  }

  public slice() {
    this.playWhisperBreath(0.11, 780, 0.025, 0);
    this.playSoftTone(420, 560, 0.11, 0.045, 0.01, 1100);
  }

  public laser() {
    this.playSoftTone(240, 135, 0.18, 0.065, 0, 720);
    this.playSoftTone(180, 110, 0.18, 0.045, 0.02, 620);
  }

  public npcSpeak() {
    const base = 360 + Math.random() * 80;
    this.playSoftTone(base, base * 1.1, 0.09, 0.045, 0, 1050);
    this.playSoftTone(base * 1.2, base * 1.26, 0.09, 0.035, 0.065, 1100);
  }

  public victory() {
    const notes = [440.0, 523.25, 659.25, 880.0];
    notes.forEach((n, idx) => {
      this.playSoftTone(n, n, 0.38, 0.075, idx * 0.1, 1300);
    });
  }

  public defeat() {
    const notes = [349.23, 311.13, 261.63];
    notes.forEach((n, idx) => {
      this.playSoftTone(n, n * 0.97, 0.32, 0.07, idx * 0.13, 950);
    });
  }

  public comicFlyOff() {
    this.playSoftTone(520, 220, 0.34, 0.075, 0, 1150);
    this.playSoftTone(240, 680, 0.44, 0.065, 0.18, 1250);
  }

  public cageShatter() {
    this.playWhisperBreath(0.12, 720, 0.025, 0);
    this.playSoftTone(480, 310, 0.2, 0.07, 0, 1150);
    this.playSoftTone(660, 430, 0.22, 0.05, 0.05, 1200);
  }

  public sealOpen() {
    this.playWhisperBreath(0.24, 620, 0.035, 0);
    this.playSoftTone(392, 523.25, 0.36, 0.075, 0.05, 1250);
    this.playSoftTone(659.25, 783.99, 0.42, 0.065, 0.14, 1320);
  }

  public kissChime() {
    const chord = [523.25, 659.25, 783.99, 1046.5];
    chord.forEach((n, idx) => {
      this.playSoftTone(n, n * 1.01, 0.55, 0.068, idx * 0.07, 1360);
    });
  }

  private mapMusicTimer: ReturnType<typeof setInterval> | null = null;
  private mapMusicPlaying = false;
  private mapMusicStep = 0;
  private userUnlocked = false;

  public unlockAudio() {
    this.userUnlocked = true;
    this.ensureContext();
  }

  public startMapMusic() {
    if (this.muted || typeof window === 'undefined') {
      this.stopMapMusic();
      return;
    }
    if (this.mapMusicPlaying) return;
    this.mapMusicPlaying = true;
    this.mapMusicStep = 0;

    const progression = [
      [261.63, 329.63, 392.0, 493.88],
      [220.0, 261.63, 329.63, 392.0],
      [174.61, 220.0, 261.63, 329.63],
      [196.0, 246.94, 293.66, 329.63],
    ];

    const playStep = () => {
      if (!this.mapMusicPlaying || this.muted) return;
      if (!this.userUnlocked && (!this.ctx || this.ctx.state !== 'running')) return;
      const chordIdx = Math.floor(this.mapMusicStep / 4) % progression.length;
      const noteIdx = this.mapMusicStep % 4;
      const freq = progression[chordIdx][noteIdx];

      if (noteIdx === 0) {
        this.playSoftTone(freq * 0.5, freq * 0.5, 2.2, 0.028, 0, 480);
      }
      this.playSoftTone(freq, freq * 1.002, 0.95, 0.024, 0, 860);
      this.mapMusicStep++;
    };

    playStep();
    this.mapMusicTimer = setInterval(playStep, 680);
  }

  public stopMapMusic() {
    this.mapMusicPlaying = false;
    if (this.mapMusicTimer) {
      clearInterval(this.mapMusicTimer);
      this.mapMusicTimer = null;
    }
  }

  public firework() {
    this.playWhisperBreath(0.11, 460, 0.022, 0);
    const pitch = 560 + Math.random() * 190;
    this.playSoftTone(pitch, pitch * 1.08, 0.25, 0.055, 0.03, 1280);
  }

  public bossWarning() {
    this.playSoftTone(92, 68, 1.55, 0.135, 0, 420);
    this.playSoftTone(138.59, 130.81, 1.4, 0.095, 0.04, 640);
    this.playSoftTone(196.0, 185.0, 1.15, 0.075, 0.14, 780);
    this.playSoftTone(110, 78, 0.55, 0.105, 0.58, 460);
    this.playSoftTone(103.83, 73.42, 0.65, 0.1, 1.08, 440);
    this.playWhisperBreath(0.38, 620, 0.042, 0.08);
    this.playWhisperBreath(0.35, 540, 0.035, 0.72);
  }

  public boomerangThrow() {
    this.playWhisperBreath(0.14, 880, 0.038, 0);
    this.playSoftTone(310, 560, 0.13, 0.065, 0, 1150);
    this.playSoftTone(490, 390, 0.11, 0.04, 0.06, 1080);
  }

  public boomerangCatch() {
    this.playSoftTone(260, 175, 0.09, 0.075, 0, 780);
    this.playSoftTone(523.25, 659.25, 0.16, 0.06, 0.025, 1240);
  }

  public wallBounce() {
    this.playSoftTone(390, 270, 0.08, 0.075, 0, 960);
    this.playSoftTone(580, 420, 0.07, 0.045, 0.015, 1180);
  }

  public miamiKill(combo = 1) {
    const boost = Math.min(4, Math.max(0, combo - 1));
    const synthFreq = 440 * Math.pow(1.12, boost);
    this.playSoftTone(145, 58, 0.16, 0.12, 0, 460);
    this.playWhisperBreath(0.09, 640, 0.038, 0);
    this.playSoftTone(synthFreq, synthFreq * 1.18, 0.2, 0.075, 0.02, 1250);
  }

  public poopShot() {
    this.playSoftTone(240, 140, 0.085, 0.075, 0, 860);
    this.playWhisperBreath(0.06, 560, 0.028, 0.01);
  }

  public splat() {
    this.playSoftTone(190, 95, 0.11, 0.08, 0, 620);
    this.playWhisperBreath(0.09, 440, 0.032, 0.015);
  }

  public crocSnap() {
    this.playSoftTone(260, 110, 0.09, 0.095, 0, 920);
    this.playWhisperBreath(0.07, 680, 0.035, 0.02);
  }

  public splash() {
    this.playWhisperBreath(0.18, 720, 0.048, 0);
    this.playSoftTone(220, 340, 0.14, 0.045, 0.02, 920);
  }

  public explosion() {
    this.playSoftTone(115, 48, 0.36, 0.135, 0, 360);
    this.playSoftTone(165, 65, 0.28, 0.09, 0.02, 480);
    this.playWhisperBreath(0.28, 480, 0.055, 0.01);
  }

  public bombExplosion() {
    this.playSoftTone(96, 40, 0.45, 0.15, 0, 340);
    this.playSoftTone(220, 82, 0.34, 0.1, 0.02, 520);
    this.playWhisperBreath(0.34, 540, 0.065, 0);
  }

  public fallScream() {
    this.playSoftTone(620, 185, 0.56, 0.085, 0, 1180);
    this.playSoftTone(490, 145, 0.52, 0.045, 0.05, 980);
  }

  public phaseShift() {
    this.playSoftTone(130, 260, 0.42, 0.11, 0, 720);
    this.playSoftTone(195, 390, 0.45, 0.075, 0.08, 960);
    this.playSoftTone(293.66, 440, 0.48, 0.065, 0.16, 1150);
  }

  public flagRip() {
    this.playWhisperBreath(0.22, 1080, 0.05, 0);
    this.playSoftTone(340, 150, 0.16, 0.075, 0.04, 880);
  }

  public pigOink() {
    this.playSoftTone(175, 235, 0.08, 0.075, 0, 760);
    this.playSoftTone(185, 250, 0.09, 0.07, 0.095, 780);
  }

  public skullBreak() {
    this.playSoftTone(510, 190, 0.18, 0.09, 0, 1180);
    this.playSoftTone(140, 62, 0.28, 0.1, 0.02, 420);
    this.playWhisperBreath(0.16, 820, 0.04, 0);
  }

  public megaLaser() {
    this.playSoftTone(145, 195, 0.35, 0.105, 0, 780);
    this.playSoftTone(290, 330, 0.32, 0.065, 0.02, 1060);
  }

  public gearClick() {
    this.playSoftTone(560, 420, 0.045, 0.06, 0, 1220);
  }

  public weaponSwitch() {
    this.playSoftTone(380, 520, 0.08, 0.06, 0, 1180);
  }

  public shopBuy() {
    this.playSoftTone(523.25, 523.25, 0.18, 0.075, 0, 1250);
    this.playSoftTone(659.25, 659.25, 0.22, 0.075, 0.06, 1280);
    this.playSoftTone(783.99, 783.99, 0.28, 0.07, 0.12, 1320);
  }

  public armorBlock() {
    this.playSoftTone(420, 290, 0.12, 0.09, 0, 1120);
    this.playSoftTone(640, 460, 0.1, 0.05, 0.015, 1250);
  }

  public shieldParry() {
    this.playSoftTone(520, 780, 0.14, 0.085, 0, 1320);
    this.playSoftTone(880, 1046.5, 0.16, 0.055, 0.02, 1380);
    this.playWhisperBreath(0.07, 940, 0.025, 0);
  }

  public armorBreak() {
    this.playSoftTone(360, 115, 0.25, 0.11, 0, 920);
    this.playWhisperBreath(0.18, 720, 0.045, 0.02);
  }

  public armorRepair() {
    this.playSoftTone(330, 493.88, 0.14, 0.07, 0, 1180);
    this.playSoftTone(587.33, 783.99, 0.22, 0.075, 0.09, 1320);
  }

  public starCollect() {
    this.playSoftTone(659.25, 659.25, 0.14, 0.068, 0, 1280);
    this.playSoftTone(880.0, 880.0, 0.2, 0.065, 0.05, 1320);
  }

  public nyanBeam() {
    this.playSoftTone(523.25, 783.99, 0.16, 0.075, 0, 1350);
    this.playSoftTone(659.25, 987.77, 0.18, 0.06, 0.03, 1350);
  }

  public laserRifle() {
    this.playSoftTone(780, 210, 0.14, 0.085, 0, 1250);
    this.playWhisperBreath(0.06, 980, 0.025, 0);
  }

  public shotgunBlast() {
    this.playSoftTone(160, 58, 0.18, 0.12, 0, 440);
    this.playWhisperBreath(0.14, 760, 0.055, 0);
  }

  public minigunShot() {
    this.playSoftTone(320, 140, 0.055, 0.065, 0, 920);
    this.playWhisperBreath(0.035, 640, 0.022, 0);
  }

  public flame() {
    this.playWhisperBreath(0.12, 680, 0.042, 0);
    this.playSoftTone(210, 145, 0.11, 0.045, 0, 620);
  }

  public plasmaOrb() {
    this.playSoftTone(480, 260, 0.18, 0.08, 0, 1180);
    this.playSoftTone(720, 390, 0.15, 0.045, 0.02, 1260);
  }

  public railgunShot() {
    this.playSoftTone(860, 180, 0.24, 0.095, 0, 1360);
    this.playSoftTone(220, 90, 0.22, 0.08, 0, 680);
  }

  public turretShot() {
    this.playSoftTone(440, 280, 0.065, 0.04, 0, 980);
  }

  public bazookaLaunch() {
    this.playSoftTone(140, 95, 0.22, 0.095, 0, 520);
    this.playWhisperBreath(0.24, 620, 0.05, 0.02);
  }

  public frostShot() {
    this.playSoftTone(760, 540, 0.11, 0.065, 0, 1320);
    this.playWhisperBreath(0.08, 1100, 0.028, 0.01);
  }

  public sawShot() {
    this.playSoftTone(420, 620, 0.12, 0.07, 0, 1240);
    this.playWhisperBreath(0.1, 880, 0.032, 0.01);
  }

  public teslaZap() {
    this.playSoftTone(940, 320, 0.14, 0.085, 0, 1380);
    this.playSoftTone(680, 440, 0.12, 0.05, 0.03, 1320);
  }

  public voidCannon() {
    this.playSoftTone(110, 46, 0.28, 0.12, 0, 420);
    this.playSoftTone(260, 120, 0.24, 0.075, 0.02, 720);
  }

  // === PER-LEVEL & WEDDING PROCEDURAL SOUNDTRACKS ===

  private levelMusicTimer: ReturnType<typeof setInterval> | null = null;
  private levelMusicPlayingId: number | null = null;
  private levelMusicStep = 0;

  public startLevelMusic(levelId: number) {
    if (this.muted || typeof window === 'undefined') {
      this.stopLevelMusic();
      return;
    }
    if (this.levelMusicPlayingId === levelId && this.levelMusicTimer) return;
    this.stopLevelMusic();
    const theme = LEVEL_MUSIC_THEMES[levelId] || LEVEL_MUSIC_THEMES[1];
    this.levelMusicPlayingId = levelId;
    this.levelMusicStep = 0;

    const tick = () => {
      if (this.levelMusicPlayingId !== levelId || this.muted) return;
      if (!this.userUnlocked && (!this.ctx || this.ctx.state !== 'running')) return;
      const step = this.levelMusicStep;
      const bassHz = theme.bass[Math.floor(step / 2) % theme.bass.length];
      const leadHz = theme.lead[step % theme.lead.length];

      if (step % 2 === 0) {
        this.playSoftTone(126, 54, 0.1, 0.048, 0, 360);
        this.playSoftTone(bassHz, bassHz * 0.99, 0.21, theme.bassGain, 0, 520);
      } else if (theme.hatEveryOdd) {
        this.playWhisperBreath(0.04, 920, 0.015, 0);
      }

      this.playSoftTone(leadHz, leadHz * 1.004, 0.17, theme.leadGain, 0, theme.cutoff);
      this.levelMusicStep++;
    };

    tick();
    this.levelMusicTimer = setInterval(tick, theme.stepMs);
  }

  public stopLevelMusic() {
    this.levelMusicPlayingId = null;
    if (this.levelMusicTimer) {
      clearInterval(this.levelMusicTimer);
      this.levelMusicTimer = null;
    }
  }

  public startGeoMusic() {
    this.startLevelMusic(3);
  }

  public stopGeoMusic() {
    if (this.levelMusicPlayingId === 3) {
      this.stopLevelMusic();
    }
  }

  private weddingMusicTimer: ReturnType<typeof setInterval> | null = null;
  private weddingMusicPlaying = false;
  private weddingStep = 0;

  public startWeddingMusic() {
    if (this.muted || typeof window === 'undefined') {
      this.stopWeddingMusic();
      return;
    }
    if (this.weddingMusicPlaying) return;
    this.stopMapMusic();
    this.stopLevelMusic();
    this.weddingMusicPlaying = true;
    this.weddingStep = 0;

    // Gentle fairytale Bridal Chorus / Wedding March harp & chime progression
    const notes = [
      261.63, 349.23, 349.23, 349.23,
      261.63, 392.0, 329.63, 349.23,
      261.63, 349.23, 466.16, 440.0,
      392.0, 349.23, 329.63, 392.0,
    ];
    const bassNotes = [174.61, 174.61, 130.81, 174.61, 174.61, 233.08, 196.0, 130.81];

    const tick = () => {
      if (!this.weddingMusicPlaying || this.muted) return;
      if (!this.userUnlocked && (!this.ctx || this.ctx.state !== 'running')) return;
      const n = notes[this.weddingStep % notes.length];
      if (this.weddingStep % 2 === 0) {
        const b = bassNotes[Math.floor(this.weddingStep / 2) % bassNotes.length];
        this.playSoftTone(b, b, 1.35, 0.032, 0, 560);
      }
      this.playSoftTone(n, n * 1.002, 0.72, 0.044, 0, 1240);
      this.playSoftTone(n * 2, n * 2, 0.48, 0.018, 0.03, 1350);
      this.weddingStep++;
    };

    tick();
    this.weddingMusicTimer = setInterval(tick, 540);
  }

  public stopWeddingMusic() {
    this.weddingMusicPlaying = false;
    if (this.weddingMusicTimer) {
      clearInterval(this.weddingMusicTimer);
      this.weddingMusicTimer = null;
    }
  }
}

export const sfx = new SoundFX();
