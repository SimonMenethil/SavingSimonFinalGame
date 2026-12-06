import React, { useEffect, useState } from 'react';
import { ArrowDown, ArrowRight, ArrowUp, Sparkles, X } from 'lucide-react';

interface OnboardingTourOverlayProps {
  onComplete: () => void;
}

interface TourStep {
  targetSelector: string;
  title: string;
  description: string;
  arrowDir: 'down' | 'up';
}

const TOUR_STEPS: TourStep[] = [
  {
    targetSelector: '[data-testid="nav-tab-shop"]',
    title: 'Лавка оружия',
    description:
      'Зарабатывай звёзды в испытаниях и открывай Нян-луч, лазер, дробовик, пулемёт и базуку для сложных боссов!',
    arrowDir: 'down',
  },
  {
    targetSelector: '[data-testid="map-settings-btn"]',
    title: 'Настройки управления',
    description:
      'Здесь всегда можно переключить джойстик, стрелки или управление пальцем под свой стиль игры.',
    arrowDir: 'up',
  },
  {
    targetSelector: '[data-testid="nav-tab-profile"]',
    title: 'Профиль героини',
    description:
      'Настрой свою аватарку, титул, цвет рамки и смотри подробную статистику всех побед.',
    arrowDir: 'down',
  },
  {
    targetSelector: '[data-testid="nav-tab-heroes"]',
    title: 'Досье героев и врагов',
    description:
      'Узнавай союзников и противников по мере прохождения — здесь хранятся их истории и реплики.',
    arrowDir: 'down',
  },
];

export const OnboardingTourOverlay: React.FC<OnboardingTourOverlayProps> = ({
  onComplete,
}) => {
  const [stepIdx, setStepIdx] = useState(0);
  const [rect, setRect] = useState<{
    left: number;
    top: number;
    width: number;
    height: number;
  } | null>(null);

  const step = TOUR_STEPS[stepIdx];

  useEffect(() => {
    const updateRect = () => {
      const el = document.querySelector(step.targetSelector);
      if (!el) {
        setRect(null);
        return;
      }
      const r = el.getBoundingClientRect();
      setRect({
        left: r.left,
        top: r.top,
        width: r.width,
        height: r.height,
      });
    };

    updateRect();
    window.addEventListener('resize', updateRect);
    const raf = requestAnimationFrame(updateRect);
    return () => {
      window.removeEventListener('resize', updateRect);
      cancelAnimationFrame(raf);
    };
  }, [step.targetSelector, stepIdx]);

  const handleNext = () => {
    if (stepIdx + 1 >= TOUR_STEPS.length) {
      onComplete();
    } else {
      setStepIdx((i) => i + 1);
    }
  };

  const viewW = typeof window !== 'undefined' ? window.innerWidth : 400;
  const viewH = typeof window !== 'undefined' ? window.innerHeight : 700;

  const targetCx = rect ? rect.left + rect.width / 2 : viewW / 2;
  const cardW = Math.min(316, viewW - 24);
  const cardLeft = Math.max(12, Math.min(viewW - cardW - 12, targetCx - cardW / 2));

  const cardStyle: React.CSSProperties = rect
    ? step.arrowDir === 'down'
      ? {
          left: cardLeft,
          bottom: Math.max(78, viewH - rect.top + 38),
          width: cardW,
        }
      : {
          left: cardLeft,
          top: rect.top + rect.height + 38,
          width: cardW,
        }
    : {
        left: '50%',
        top: '50%',
        transform: 'translate(-50%, -50%)',
        width: cardW,
      };

  return (
    <div
      data-testid="onboarding-tour-overlay"
      className="fixed inset-0 z-50 bg-[#2b1a16]/60"
      role="dialog"
      aria-modal="true"
      aria-label="Путеводитель по карте"
    >
      {/* Spotlight Highlight Ring */}
      {rect && (
        <>
          <div
            className="fixed rounded-2xl border-[3px] border-[#fde047] shadow-[0_0_0_9999px_rgba(32,18,14,0.52),0_0_24px_rgba(253,224,71,0.75)] pointer-events-none transition-all duration-300"
            style={{
              left: rect.left - 5,
              top: rect.top - 5,
              width: rect.width + 10,
              height: rect.height + 10,
            }}
          />

          {/* Bouncing Guiding Arrow */}
          <div
            className="fixed z-50 pointer-events-none -translate-x-1/2 flex flex-col items-center animate-bounce"
            style={
              step.arrowDir === 'down'
                ? { left: targetCx, top: rect.top - 36 }
                : { left: targetCx, top: rect.top + rect.height + 8 }
            }
          >
            <div className="w-8 h-8 rounded-full bg-[#fde047] border-2 border-[#fffaf2] text-[#3c241d] flex items-center justify-center shadow-lg">
              {step.arrowDir === 'down' ? (
                <ArrowDown className="w-5 h-5 stroke-[2.8]" />
              ) : (
                <ArrowUp className="w-5 h-5 stroke-[2.8]" />
              )}
            </div>
          </div>
        </>
      )}

      {/* Callout Card */}
      <div
        className="fixed z-50 rounded-3xl bg-[#fffaf2] border-2 border-[#e0a24a] border-b-4 border-b-[#bc791b] p-4 shadow-2xl space-y-3"
        style={cardStyle}
      >
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <Sparkles className="w-4 h-4 text-[#d2882c] shrink-0" />
            <span className="text-[11px] font-extrabold text-[#9e5a16] font-tabular">
              Подсказка {stepIdx + 1} из {TOUR_STEPS.length}
            </span>
          </div>
          <button
            type="button"
            onClick={onComplete}
            aria-label="Пропустить подсказки"
            className="w-7 h-7 rounded-xl bg-[#f5e6d3] hover:bg-[#ead4ba] text-[#5e3a2e] flex items-center justify-center cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>

        <div>
          <h3 className="font-display text-xl font-bold text-[#3c241d] leading-snug">
            {step.title}
          </h3>
          <p className="text-xs text-[#5c4034] mt-1 leading-relaxed">
            {step.description}
          </p>
        </div>

        <div className="flex items-center justify-between gap-2 pt-1">
          <button
            type="button"
            onClick={onComplete}
            className="px-3 py-1.5 rounded-xl text-xs font-bold text-[#8a6a5a] hover:text-[#3c241d] cursor-pointer"
          >
            Пропустить
          </button>
          <button
            type="button"
            data-testid="tour-next-btn"
            onClick={handleNext}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#f2b24c] hover:bg-[#f7be63] border border-[#d69029] border-b-[3px] border-b-[#bc791b] text-[#3c241d] text-xs font-extrabold cursor-pointer active:translate-y-0.5 transition-all"
          >
            <span>
              {stepIdx + 1 >= TOUR_STEPS.length ? 'Начать путь!' : 'Дальше'}
            </span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
};
