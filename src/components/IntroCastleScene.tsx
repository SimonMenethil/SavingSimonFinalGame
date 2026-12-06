import React, { useEffect, useRef, useState } from 'react';
import { Check, Volume2, VolumeX } from 'lucide-react';
import castleGatesBg from '../assets/images/castle_gates_bg_1796320852620.jpg';
import { ENTRANCE_QUIZ, validateQuizAnswer } from '../data/quiz';
import { sfx } from '../utils/audio';

interface IntroCastleSceneProps {
  muted: boolean;
  onToggleMute: () => void;
  onComplete: () => void;
}

export const IntroCastleScene: React.FC<IntroCastleSceneProps> = ({
  muted,
  onToggleMute,
  onComplete,
}) => {
  const [questionIdx, setQuestionIdx] = useState(0);
  const [selectedOptions, setSelectedOptions] = useState<string[]>([]);
  const [shaking, setShaking] = useState(false);
  const [dissolving, setDissolving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  // Doors stage after 5 questions
  const [stage, setStage] = useState<'quiz' | 'doors' | 'opening'>('quiz');
  const [knocks, setKnocks] = useState(0);
  const [doorShake, setDoorShake] = useState(false);
  const [knockRipple, setKnockRipple] = useState(0);

  // Ambient starry / fog particle canvas
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const burstRef = useRef<{ x: number; y: number; color: string; count: number } | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let raf = 0;
    const stars = Array.from({ length: 65 }, () => ({
      x: Math.random(),
      y: Math.random(),
      r: 0.8 + Math.random() * 1.8,
      phase: Math.random() * Math.PI * 2,
    }));
    const sparks: {
      x: number;
      y: number;
      vx: number;
      vy: number;
      life: number;
      maxLife: number;
      color: string;
    }[] = [];

    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener('resize', resize);

    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;

      if (burstRef.current) {
        const b = burstRef.current;
        burstRef.current = null;
        for (let i = 0; i < b.count; i++) {
          const ang = (Math.PI * 2 * i) / b.count + Math.random() * 0.4;
          const spd = 70 + Math.random() * 190;
          sparks.push({
            x: b.x * canvas.width,
            y: b.y * canvas.height,
            vx: Math.cos(ang) * spd,
            vy: Math.sin(ang) * spd,
            life: 0.7 + Math.random() * 0.4,
            maxLife: 1.0,
            color: b.color,
          });
        }
      }

      ctx.clearRect(0, 0, canvas.width, canvas.height);

      // Warm twilight apricot-plum sky gradient
      const bg = ctx.createLinearGradient(0, 0, 0, canvas.height);
      bg.addColorStop(0, '#3e2328');
      bg.addColorStop(0.55, '#683938');
      bg.addColorStop(1, '#945247');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Warm golden fireflies / dusk embers
      const t = now * 0.001;
      for (const s of stars) {
        const alpha = 0.25 + 0.5 * (0.5 + 0.5 * Math.sin(t * 1.4 + s.phase));
        ctx.fillStyle = `rgba(255, 224, 150, ${alpha.toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(s.x * canvas.width, s.y * canvas.height, s.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // Sparks
      for (let i = sparks.length - 1; i >= 0; i--) {
        const sp = sparks[i];
        sp.life -= dt;
        if (sp.life <= 0) {
          sparks.splice(i, 1);
          continue;
        }
        sp.x += sp.vx * dt;
        sp.y += sp.vy * dt;
        sp.vy += 120 * dt;
        ctx.globalAlpha = Math.max(0, sp.life / sp.maxLife);
        ctx.fillStyle = sp.color;
        ctx.beginPath();
        ctx.arc(sp.x, sp.y, 3.2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
    };
  }, []);

  const currentQ = ENTRANCE_QUIZ[questionIdx];

  const triggerWrong = () => {
    sfx.error();
    setShaking(true);
    setErrorMsg('Неверный ответ Руна содрогнулась — попробуй ещё раз');
    setTimeout(() => setShaking(false), 450);
  };

  const triggerCorrect = () => {
    sfx.runeSuccess();
    setDissolving(true);
    setErrorMsg('');
    burstRef.current = { x: 0.5, y: 0.5, color: '#fbbf24', count: 28 };
    setTimeout(() => {
      setDissolving(false);
      setSelectedOptions([]);
      if (questionIdx + 1 >= ENTRANCE_QUIZ.length) {
        setStage('doors');
      } else {
        setQuestionIdx((q) => q + 1);
      }
    }, 450);
  };

  const handleOptionClick = (opt: string) => {
    if (dissolving) return;
    if (currentQ.multiSelect) {
      setSelectedOptions((prev) =>
        prev.includes(opt) ? prev.filter((x) => x !== opt) : [...prev, opt]
      );
      setErrorMsg('');
      return;
    }
    if (validateQuizAnswer(currentQ, [opt])) {
      triggerCorrect();
    } else {
      triggerWrong();
    }
  };

  const handleConfirmMulti = () => {
    if (dissolving) return;
    if (validateQuizAnswer(currentQ, selectedOptions)) {
      triggerCorrect();
    } else {
      triggerWrong();
    }
  };

  const handleKnock = () => {
    if (stage !== 'doors') return;
    const next = knocks + 1;
    setKnocks(next);
    setKnockRipple((r) => r + 1);
    sfx.knock();
    setDoorShake(true);
    burstRef.current = { x: 0.5, y: 0.52, color: '#f59e0b', count: 24 };
    setTimeout(() => setDoorShake(false), 260);

    if (next >= 5) {
      sfx.gateOpen();
      setStage('opening');
      setTimeout(() => {
        onComplete();
      }, 950);
    }
  };

  return (
    <div className="relative w-full h-full overflow-x-hidden overflow-y-auto custom-scroll flex flex-col items-center justify-start sm:justify-center p-4">
      {/* Generated Storybook Castle Gate Backdrop (blended warmly behind particle canvas) */}
      <img
        src={castleGatesBg}
        alt=""
        aria-hidden="true"
        referrerPolicy="no-referrer"
        className="absolute inset-0 w-full h-full object-cover opacity-35 pointer-events-none select-none"
      />
      <canvas
        ref={canvasRef}
        className="absolute inset-0 w-full h-full pointer-events-none opacity-85"
      />

      {/* Mute button top-right */}
      <button
        type="button"
        onClick={onToggleMute}
        aria-label={muted ? 'Включить звук' : 'Выключить звук'}
        className="absolute top-4 right-4 z-30 w-11 h-11 rounded-xl bg-[#fffaf2]/95 border border-[#e3cbb3] text-[#5e3a2e] flex items-center justify-center hover:bg-[#fde7c5] cursor-pointer transition-colors shadow-md"
      >
        {muted ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
      </button>

      {/* Floating Runic Shapes in background (drawn as custom SVGs) */}
      <div className="pointer-events-none absolute inset-0 z-10 overflow-hidden">
        {[
          { left: '8%', top: '18%', kind: 0, delay: '0s', size: 42 },
          { left: '86%', top: '22%', kind: 1, delay: '0.7s', size: 48 },
          { left: '12%', top: '72%', kind: 2, delay: '1.3s', size: 40 },
          { left: '84%', top: '75%', kind: 3, delay: '1.9s', size: 46 },
          { left: '22%', top: '42%', kind: 0, delay: '0.4s', size: 32 },
          { left: '78%', top: '48%', kind: 1, delay: '1.1s', size: 34 },
        ].map((r, i) => (
          <div
            key={i}
            className="absolute text-[#fde0a6]/30 animate-float-rune select-none"
            style={{ left: r.left, top: r.top, animationDelay: r.delay }}
            aria-hidden="true"
          >
            <svg width={r.size} height={r.size} viewBox="0 0 40 40" fill="none">
              {r.kind === 0 && (
                <path
                  d="M20 4L34 20L20 36L6 20Z"
                  stroke="currentColor"
                  strokeWidth="2.4"
                  fill="currentColor"
                  fillOpacity="0.16"
                />
              )}
              {r.kind === 1 && (
                <path
                  d="M20 3L23.8 16.2L37 20L23.8 23.8L20 37L16.2 23.8L3 20L16.2 16.2Z"
                  stroke="currentColor"
                  strokeWidth="2"
                  fill="currentColor"
                  fillOpacity="0.18"
                />
              )}
              {r.kind === 2 && (
                <polygon
                  points="20,5 35,33 5,33"
                  stroke="currentColor"
                  strokeWidth="2.4"
                  fill="currentColor"
                  fillOpacity="0.14"
                />
              )}
              {r.kind === 3 && (
                <polygon
                  points="20,4 34,12 34,28 20,36 6,28 6,12"
                  stroke="currentColor"
                  strokeWidth="2.4"
                  fill="currentColor"
                  fillOpacity="0.14"
                />
              )}
            </svg>
          </div>
        ))}
      </div>

      {/* Title Lockup in calm upper negative space */}
      <div className="relative z-20 mb-4 text-center select-none">
        <svg
          viewBox="0 0 380 68"
          className="w-72 sm:w-88 mx-auto drop-shadow-[0_4px_14px_rgba(45,20,18,0.45)]"
          aria-label="Спасение Симона"
        >
          <path
            d="M24 34 L48 16 L60 34 L48 52 Z"
            fill="#f2b24c"
            opacity="0.92"
          />
          <path
            d="M356 34 L332 16 L320 34 L332 52 Z"
            fill="#f2b24c"
            opacity="0.92"
          />
          <text
            x="190"
            y="43"
            textAnchor="middle"
            fill="#fff8ec"
            fontSize="31"
            fontWeight="700"
            fontFamily="Cormorant Garamond, Georgia, serif"
            letterSpacing="1.5"
          >
            Спасение Симона
          </text>
        </svg>
      </div>

      {stage === 'quiz' && (
        <div className="relative z-20 w-full max-w-lg flex flex-col items-center">
          {/* Progress runes row */}
          <div className="flex items-center gap-3 mb-5">
            {ENTRANCE_QUIZ.map((q, idx) => {
              const done = idx < questionIdx;
              const active = idx === questionIdx;
              return (
                <div
                  key={q.id}
                  className={`w-10 h-10 rotate-45 rounded-lg border-2 flex items-center justify-center transition-all duration-300 ${
                    done
                      ? 'bg-[#d5ebd9] border-[#5b9b71] text-[#285a3a] scale-90'
                      : active
                      ? 'bg-[#fffaf2] border-[#f2b24c] text-[#9e5a16] scale-110 shadow-md'
                      : 'bg-[#fffaf2]/25 border-[#fde4c3]/35 text-[#fde4c3]/80'
                  }`}
                >
                  <span className="-rotate-45 text-xs font-bold font-tabular flex items-center justify-center">
                    {done ? <Check className="w-4 h-4" /> : q.runeSymbol}
                  </span>
                </div>
              );
            })}
          </div>

          {/* Warm Cream Parchment Quiz Card */}
          <div
            className={`w-full rounded-3xl border-2 p-6 sm:p-7 transition-all duration-300 ${
              shaking
                ? 'animate-shake border-[#df6874] bg-[#fff2f3] shadow-xl'
                : dissolving
                ? 'opacity-0 scale-110 border-[#f2b24c] bg-[#fff9ea]'
                : 'border-[#e3cbb3] bg-[#fffaf2] shadow-[0_20px_50px_rgba(45,22,18,0.36)]'
            }`}
          >
            <div className="text-center mb-5">
              <p className="text-xs font-bold text-[#9e5a16] mb-1.5 font-tabular">
                Испытание {questionIdx + 1} из {ENTRANCE_QUIZ.length}
              </p>
              <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#3c241d] leading-snug">
                {currentQ.question}
              </h1>
              {currentQ.multiSelect && (
                <p className="text-xs text-[#7d5d51] mt-1.5">
                  Выбери ровно 3 верных варианта и нажми «Подтвердить»
                </p>
              )}
            </div>

            <div
              className={`grid gap-2.5 ${
                currentQ.options.length > 4
                  ? 'grid-cols-2'
                  : 'grid-cols-1 sm:grid-cols-2'
              }`}
            >
              {currentQ.options.map((opt) => {
                const isSelected = selectedOptions.includes(opt);
                return (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => handleOptionClick(opt)}
                    className={`min-h-[46px] px-4 py-2.5 rounded-xl border text-sm font-semibold transition-all flex items-center justify-between gap-2 text-left cursor-pointer ${
                      isSelected
                        ? 'bg-[#fde7c5] border-[#d2882c] text-[#3c241d]'
                        : 'bg-[#fbf1e4] border-[#e3cbb3] text-[#4b3027] hover:border-[#d2882c] hover:bg-[#fae9d3]'
                    }`}
                  >
                    <span>{opt}</span>
                    {currentQ.multiSelect && isSelected && (
                      <Check className="w-4 h-4 text-[#9e5a16] shrink-0" />
                    )}
                  </button>
                );
              })}
            </div>

            {currentQ.multiSelect && (
              <button
                type="button"
                onClick={handleConfirmMulti}
                className="mt-4 w-full py-3 px-6 rounded-xl bg-[#f2b24c] hover:bg-[#f7be63] text-[#3c241d] font-extrabold text-sm transition-colors cursor-pointer shadow-sm"
              >
                Подтвердить ({selectedOptions.length}/3)
              </button>
            )}

            {errorMsg && (
              <p className="mt-3 text-center text-xs font-bold text-[#be3a48]">
                {errorMsg}
              </p>
            )}
          </div>
        </div>
      )}

      {(stage === 'doors' || stage === 'opening') && (
        <div className="relative z-20 flex flex-col items-center justify-center w-full max-w-md">
          {/* Lightweight Animated Warm Mist Layers */}
          <div className="pointer-events-none fixed inset-0 z-10 overflow-hidden">
            <div
              className="absolute -inset-x-20 bottom-0 h-3/4 animate-fog"
              style={{
                background:
                  'radial-gradient(ellipse at 50% 88%, rgba(254,225,180,0.34) 0%, rgba(217,119,6,0.12) 48%, transparent 78%)',
              }}
            />
            <div
              className="absolute -inset-x-20 top-1/5 h-2/3 animate-fog"
              style={{
                animationDelay: '-3.5s',
                background:
                  'radial-gradient(ellipse at 50% 50%, rgba(254,215,205,0.2) 0%, rgba(168,162,158,0.08) 55%, transparent 80%)',
              }}
            />
          </div>

          <p className="relative z-20 text-sm font-bold text-[#fff5e4] bg-[#4a2b25]/90 px-4 py-1.5 rounded-xl border border-[#f2b24c]/55 mb-4 text-center shadow-lg">
            {stage === 'opening'
              ? 'Массивные врата замка распахиваются...'
              : `Древние врата запечатаны. Постучи 5 раз (${knocks}/5)`}
          </p>

          {/* Interactive Stone Archway & Detailed Oak Castle Doors */}
          <div className="relative z-20 p-3.5 pb-0 rounded-t-full bg-gradient-to-b from-[#7a5a4e] via-[#5c3d32] to-[#3f2820] border-[3px] border-[#f2b24c]/65 shadow-[0_20px_50px_rgba(18,8,6,0.6)]">
            {/* Warm Side Lantern Glows */}
            <div className="absolute -left-5 top-1/2 w-5 h-9 rounded-lg bg-[#f59e0b]/85 border-2 border-[#451a03] shadow-[0_0_20px_rgba(251,191,36,0.7)] flex items-center justify-center">
              <div className="w-2.5 h-4 rounded-full bg-[#fef3c7]" />
            </div>
            <div className="absolute -right-5 top-1/2 w-5 h-9 rounded-lg bg-[#f59e0b]/85 border-2 border-[#451a03] shadow-[0_0_20px_rgba(251,191,36,0.7)] flex items-center justify-center">
              <div className="w-2.5 h-4 rounded-full bg-[#fef3c7]" />
            </div>

            <button
              type="button"
              onClick={handleKnock}
              aria-label="Постучать в ворота замка"
              className={`relative w-68 h-84 sm:w-76 sm:h-96 rounded-t-full border-4 border-[#e0a24a] bg-[#2a1510] overflow-hidden cursor-pointer transition-transform ${
                doorShake ? 'scale-95' : 'hover:scale-[1.02]'
              }`}
            >
              {/* Left Oak Door Leaf with carved planks & iron straps */}
              <div
                className={`absolute inset-y-0 left-0 w-1/2 bg-gradient-to-b from-[#7f4f37] via-[#5f3726] to-[#3d2117] border-r-2 border-[#e0a24a]/70 transition-transform duration-700 origin-left ${
                  stage === 'opening' ? '-translate-x-full opacity-0' : ''
                }`}
              >
                {/* Wood plank lines */}
                <div className="absolute inset-y-0 left-1/3 w-px bg-[#2b140d]/55" />
                <div className="absolute inset-y-0 left-2/3 w-px bg-[#2b140d]/55" />
                {/* Iron Straps with rivets */}
                <div className="absolute inset-x-0 top-1/4 h-4 bg-[#374151] border-y border-[#6b7280]/50 flex items-center justify-around px-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#d1d5db]" />
                  <span className="w-1.5 h-1.5 rounded-full bg-[#d1d5db]" />
                  <span className="w-1.5 h-1.5 rounded-full bg-[#d1d5db]" />
                </div>
                <div className="absolute inset-x-0 bottom-1/4 h-4 bg-[#374151] border-y border-[#6b7280]/50 flex items-center justify-around px-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#d1d5db]" />
                  <span className="w-1.5 h-1.5 rounded-full bg-[#d1d5db]" />
                  <span className="w-1.5 h-1.5 rounded-full bg-[#d1d5db]" />
                </div>
                {/* Brass Knock Ring */}
                <div className="absolute right-3.5 top-1/2 -translate-y-1/2 w-6 h-6 rounded-full border-[3px] border-[#fbbf24] bg-[#451a03]/60 shadow" />
              </div>

              {/* Right Oak Door Leaf */}
              <div
                className={`absolute inset-y-0 right-0 w-1/2 bg-gradient-to-b from-[#7f4f37] via-[#5f3726] to-[#3d2117] border-l-2 border-[#e0a24a]/70 transition-transform duration-700 origin-right ${
                  stage === 'opening' ? 'translate-x-full opacity-0' : ''
                }`}
              >
                <div className="absolute inset-y-0 left-1/3 w-px bg-[#2b140d]/55" />
                <div className="absolute inset-y-0 left-2/3 w-px bg-[#2b140d]/55" />
                <div className="absolute inset-x-0 top-1/4 h-4 bg-[#374151] border-y border-[#6b7280]/50 flex items-center justify-around px-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#d1d5db]" />
                  <span className="w-1.5 h-1.5 rounded-full bg-[#d1d5db]" />
                  <span className="w-1.5 h-1.5 rounded-full bg-[#d1d5db]" />
                </div>
                <div className="absolute inset-x-0 bottom-1/4 h-4 bg-[#374151] border-y border-[#6b7280]/50 flex items-center justify-around px-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#d1d5db]" />
                  <span className="w-1.5 h-1.5 rounded-full bg-[#d1d5db]" />
                  <span className="w-1.5 h-1.5 rounded-full bg-[#d1d5db]" />
                </div>
                <div className="absolute left-3.5 top-1/2 -translate-y-1/2 w-6 h-6 rounded-full border-[3px] border-[#fbbf24] bg-[#451a03]/60 shadow" />
              </div>

              {/* Central Glowing Rune Lock Medallion (lights up per knock 0..5) */}
              {stage === 'doors' && (
                <div className="absolute left-1/2 top-[38%] -translate-x-1/2 -translate-y-1/2 z-10 pointer-events-none">
                  <div
                    key={knockRipple}
                    className="w-20 h-20 rounded-full border-2 border-[#fbbf24]/80 bg-[#2a1510]/85 flex flex-col items-center justify-center shadow-[0_0_24px_rgba(251,191,36,0.45)]"
                    style={{
                      boxShadow: `0 0 ${12 + knocks * 7}px rgba(251, 191, 36, ${0.25 + knocks * 0.14})`,
                    }}
                  >
                    <svg viewBox="0 0 40 40" className="w-9 h-9" aria-hidden="true">
                      <polygon
                        points="20,4 34,20 20,36 6,20"
                        fill={knocks > 0 ? '#f59e0b' : '#78350f'}
                        fillOpacity={0.25 + knocks * 0.14}
                        stroke="#fde047"
                        strokeWidth="2"
                      />
                      <circle cx="20" cy="20" r={4 + knocks * 0.8} fill="#fef08a" />
                    </svg>
                  </div>
                </div>
              )}

              {/* Warm golden light behind opening doors */}
              <div
                className={`absolute inset-0 bg-gradient-to-t from-[#fde68a]/95 via-[#fffbeb]/75 to-transparent transition-opacity duration-700 pointer-events-none ${
                  stage === 'opening' ? 'opacity-100' : 'opacity-0'
                }`}
              />

              {stage === 'doors' && (
                <span className="relative z-10 inline-block mt-52 px-4 py-1.5 rounded-xl bg-[#fffaf2]/95 border-2 border-[#e0a24a] text-[#3c241d] text-sm font-extrabold shadow-lg">
                  Постучать ({knocks}/5)
                </span>
              )}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
