import React, { useEffect, useRef, useState } from 'react';
import {
  BookOpen,
  Compass,
  Crown,
  Gamepad2,
  Hand,
  Heart,
  Lock,
  MapPin,
  Play,
  Settings,
  Star,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import polyanaRealmCard from '../assets/images/loc_polyana_realm_1796401369380.jpg';
import muzhlanRealmCard from '../assets/images/loc_muzhlan_realm_1796401369795.jpg';
import mouseCitadelCard from '../assets/images/loc_anor_londo_citadel_1796401370178.jpg';
import { LEVELS } from '../data/levels';
import { ControlMode, GameSaveData } from '../types/game';
import { sfx } from '../utils/audio';
import {
  getLevelMaxHearts,
  hasAnyShopRecommendation,
  isArmorBroken,
  isBossLevelId,
  recommendedShopUsesWeapons,
} from '../utils/storage';
import { CharacterAvatar } from './CharacterAvatar';
import { PlayerAvatarBadge } from './PlayerAvatarBadge';

interface VerticalWorldMapProps {
  saveData: GameSaveData;
  onSelectLevel: (levelId: number) => void;
  onToggleMute?: () => void;
  onChangeControlMode: (mode: ControlMode) => void;
  onOpenShop?: () => void;
  onOpenWedding?: () => void;
}

type ZoneId = 'polyana' | 'muzhlan' | 'mouse';

interface ZoneMeta {
  id: ZoneId;
  shortLabel: string;
  title: string;
  range: string;
  y: number;
  jumpLevelId: number;
  image: string;
  accent: string;
  about: string;
  story: string;
  bossName: string;
}

export const VerticalWorldMap: React.FC<VerticalWorldMapProps> = ({
  saveData,
  onSelectLevel,
  onToggleMute,
  onChangeControlMode,
  onOpenShop,
  onOpenWedding,
}) => {
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const activeNodeRef = useRef<HTMLButtonElement>(null);
  const nodeRefs = useRef<Record<number, HTMLButtonElement | null>>({});
  const [showSettings, setShowSettings] = useState(false);
  const shopNeeded = hasAnyShopRecommendation(saveData);
  const shopSuggestsWeapons = recommendedShopUsesWeapons(saveData);
  const armorBroken = isArmorBroken(saveData);

  const initialZone: ZoneId =
    saveData.unlockedLevel >= 16
      ? 'mouse'
      : saveData.unlockedLevel >= 11
      ? 'muzhlan'
      : 'polyana';
  const [selectedZoneId, setSelectedZoneId] = useState<ZoneId | null>(() => {
    if (typeof window !== 'undefined' && window.innerWidth >= 900) {
      return initialZone;
    }
    return null;
  });

  // Scroll smoothly to current highest unlocked level (bottom-to-top progression)
  useEffect(() => {
    const timer = setTimeout(() => {
      activeNodeRef.current?.scrollIntoView({
        behavior: 'smooth',
        block: 'center',
      });
    }, 120);
    return () => clearTimeout(timer);
  }, [saveData.unlockedLevel]);

  const mapHeight = 3840;
  const completedCount = Object.values(saveData.levels).filter(
    (l) => l.completed
  ).length;
  const totalHeartsEarned = LEVELS.reduce((sum, lvl) => {
    return sum + (saveData.levels[lvl.id]?.completed ? getLevelMaxHearts(lvl.id) : 0);
  }, 0);
  const totalHeartsMax = LEVELS.reduce((sum, lvl) => sum + getLevelMaxHearts(lvl.id), 0);

  // Compute node X/Y positions from bottom (level 1) to top (level 20)
  const nodes = LEVELS.map((lvl, idx) => {
    const t = idx / (LEVELS.length - 1);
    const zonePush = lvl.id >= 16 ? 210 : lvl.id >= 11 ? 140 : lvl.id >= 5 ? 70 : 0;
    const y = mapHeight - 180 - t * 3150 - zonePush;
    const waveX = 50 + Math.sin(idx * 0.92) * 24; // percentage 26%..74%
    return { lvl, xPct: waveX, y };
  });

  const nodeById = (id: number) => nodes.find((n) => n.lvl.id === id)!;
  const zoneHeaders: ZoneMeta[] = [
    {
      id: 'polyana',
      shortLabel: 'Поляна',
      title: 'Локация: Босс Поляна',
      range: 'Уровни 5–10 · Логово паутины',
      y: nodeById(10).y - 108,
      jumpLevelId: 10,
      image: polyanaRealmCard,
      accent:
        'border-[#c084fc] bg-[#2e162c]/95 text-[#fce7f3] hover:border-[#e9d5ff]',
      about:
        'Сумеречный заколдованный лес с древними дубами, лиловыми фонарями и серебряной паутиной. Здесь скрываются арены клинков, глубокие шахты и высокий золотой каньон.',
      story:
        'Королева паутины Поляна ревнует Симона и оплела путь к башне коконами и многоножками. С помощью Омлета и Депро героиня пробивается через логово и разрушает её тёмную сеть.',
      bossName: 'Паучиха Поляна (8 лап · 2 фазы)',
    },
    {
      id: 'muzhlan',
      shortLabel: 'Мужлан',
      title: 'Локация: Босс Мужлан',
      range: 'Уровни 11–15 · Царство папочки',
      y: nodeById(15).y - 108,
      jumpLevelId: 15,
      image: muzhlanRealmCard,
      accent:
        'border-[#fb923c] bg-[#451a14]/95 text-[#ffedd5] hover:border-[#fed7aa]',
      about:
        'Пышный закатный дворец из терракоты и позолоты: здесь шумные клубы с охраной, многополосные трассы, рушащиеся цветовые плиты и бурные пороги реки.',
      story:
        'Самозваный король кринжа Мужлан перекрыл переправу к замку и заперся в бархатной спальне под охраной флагов. Пройди его испытания и свергни «папочку» в двухфазной дуэли.',
      bossName: 'Мужлан в розовых трусах (2 фазы)',
    },
    {
      id: 'mouse',
      shortLabel: 'Цитадель',
      title: 'Зловещая Цитадель Секса',
      range: 'Уровни 16–20 · Анор Лондо Лорда Мыши',
      y: nodeById(20).y - 115,
      jumpLevelId: 20,
      image: mouseCitadelCard,
      accent:
        'border-[#fb7185] bg-[#2c1119]/95 text-[#ffe4e6] hover:border-[#fecdd3]',
      about:
        'Мрачный готический замок из чёрного камня и тусклого золота в духе Анор Лондо: витражные розы, факельные мосты над бездной, Хрустальный колизей и неприступные стены со свиньями.',
      story:
        'Финальный рубеж на пути к Симону. После штурма флота Меффа, взлома замков и осады ворот цитадели на вершине собора тебя ждёт сам Лорд Мышь — владыка трёх фаз ярости.',
      bossName: 'Лорд Мышь (3 фазы ярости)',
    },
  ];

  const selectedZone = zoneHeaders.find((z) => z.id === selectedZoneId) ?? null;

  const pathPoints = nodes
    .map((n, i) => `${i === 0 ? 'M' : 'L'} ${n.xPct * 4} ${n.y}`)
    .join(' ');

  const handleOpenZone = (id: ZoneId) => {
    setSelectedZoneId(id);
    sfx.weaponSwitch();
  };

  const handleJumpToZone = (lvlId: number) => {
    const targetBtn = nodeRefs.current[lvlId];
    if (targetBtn) {
      targetBtn.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
    sfx.knock();
  };

  return (
    <div className="relative w-full h-full flex flex-col bg-[#f7ecde]">
      {/* Cozy parchment header bar */}
      <header className="relative z-20 shrink-0 px-3 sm:px-4 py-2.5 bg-[#fff9f0] border-b-2 border-[#dfc3a5] flex items-center justify-between gap-2 shadow-[0_3px_0_rgba(166,120,76,0.1)]">
        <div className="flex items-center gap-2.5 min-w-0">
          <PlayerAvatarBadge profile={saveData.profile} size={40} />
          <div className="min-w-0">
            <p className="text-sm font-extrabold text-[#3c241d] truncate">
              {saveData.profile.nickname}
            </p>
            <p className="text-xs font-semibold text-[#9e5a16] truncate">
              {saveData.profile.title}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <div className="px-2 py-1 rounded-xl bg-[#fbf0df] border border-[#e2c4a3] text-center">
            <div className="flex items-center justify-center gap-1 text-xs font-extrabold text-[#b86d10] font-tabular">
              <Star className="w-3.5 h-3.5 fill-[#f59e0b] text-[#d97706]" />
              <span>{saveData.starCoins}</span>
            </div>
            <p className="text-[10px] font-bold text-[#7d5d51]">Звёзды</p>
          </div>

          <div className="px-2 py-1 rounded-xl bg-[#fbf0df] border border-[#e2c4a3] text-right">
            <div className="flex items-center justify-end gap-1 text-xs font-extrabold text-[#b83f52] font-tabular">
              <Heart className="w-3.5 h-3.5 fill-[#e15364] text-[#e15364]" />
              <span>
                {totalHeartsEarned}/{totalHeartsMax}
              </span>
            </div>
            <p className="text-[10px] font-bold text-[#7d5d51] font-tabular">
              {completedCount}/20 ур.
            </p>
          </div>

          <button
            type="button"
            onClick={() =>
              setSelectedZoneId((prev) => (prev ? null : initialZone))
            }
            aria-label="Локации и сюжет"
            data-testid="toggle-lore-panel-btn"
            className="hidden sm:flex items-center gap-1.5 px-2.5 h-9 rounded-xl bg-[#fbf0df] hover:bg-[#f5e1c3] border border-[#dfc19e] border-b-[3px] text-[#5e3a2e] text-xs font-extrabold cursor-pointer active:translate-y-0.5 transition-all whitespace-nowrap shrink-0"
          >
            <BookOpen className="w-3.5 h-3.5 text-[#8c5218]" />
            <span>Локации</span>
          </button>

          <button
            type="button"
            onClick={() => setShowSettings(true)}
            aria-label="Настройки управления"
            data-testid="map-settings-btn"
            className="w-9 h-9 rounded-xl bg-[#fbf0df] hover:bg-[#f5e1c3] border border-[#dfc19e] border-b-[3px] text-[#5e3a2e] flex items-center justify-center cursor-pointer active:translate-y-0.5 transition-all"
          >
            <Settings className="w-4 h-4 text-[#8c5218]" />
          </button>

          {onToggleMute && (
            <button
              type="button"
              onClick={onToggleMute}
              aria-label={saveData.muted ? 'Включить музыку и звук' : 'Выключить звук'}
              className="w-9 h-9 rounded-xl bg-[#fbf0df] hover:bg-[#f5e1c3] border border-[#dfc19e] border-b-[3px] text-[#5e3a2e] flex items-center justify-center cursor-pointer active:translate-y-0.5 transition-all"
            >
              {saveData.muted ? (
                <VolumeX className="w-4 h-4 text-[#9e5a5a]" />
              ) : (
                <Volume2 className="w-4 h-4 text-[#8c5218]" />
              )}
            </button>
          )}
        </div>
      </header>

      {/* Quick Control Settings Modal */}
      {showSettings && (
        <div className="fixed inset-0 z-40 bg-[#2b1a16]/65 flex items-center justify-center p-4">
          <div className="w-full max-w-sm bg-[#fffaf2] border-2 border-[#e3cbb3] border-b-4 border-b-[#ccb093] rounded-3xl p-5 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Settings className="w-5 h-5 text-[#c77424]" />
                <h2 className="font-display text-2xl font-bold text-[#3c241d]">
                  Настройки
                </h2>
              </div>
              <button
                type="button"
                aria-label="Закрыть настройки"
                onClick={() => setShowSettings(false)}
                className="w-8 h-8 rounded-xl bg-[#f5e6d3] text-[#5e3a2e] flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2">
              <p className="text-xs font-bold text-[#6e4e40]">
                Способ перемещения в уровнях
              </p>
              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    { id: 'joystick', label: 'Джойстик', sub: 'По умолч.' },
                    { id: 'dpad', label: 'Кнопки', sub: 'Стрелки' },
                    { id: 'touch', label: 'Палец', sub: 'По экрану' },
                  ] as { id: ControlMode; label: string; sub: string }[]
                ).map((opt) => {
                  const active = saveData.controlMode === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => {
                        onChangeControlMode(opt.id);
                        sfx.weaponSwitch();
                      }}
                      className={`p-2.5 rounded-2xl border-2 text-center cursor-pointer transition-all ${
                        active
                          ? 'bg-[#fde7c5] border-[#d99238] text-[#5c3312]'
                          : 'bg-[#f9efe1] border-[#e8d2ba] text-[#5c4034]'
                      }`}
                    >
                      {opt.id === 'touch' ? (
                        <Hand className="w-4 h-4 mx-auto mb-1 text-[#b36c20]" />
                      ) : (
                        <Gamepad2 className="w-4 h-4 mx-auto mb-1 text-[#b36c20]" />
                      )}
                      <p className="text-xs font-extrabold">{opt.label}</p>
                      <p className="text-[10px] text-[#8a6a5a]">{opt.sub}</p>
                    </button>
                  );
                })}
              </div>
            </div>

            <button
              type="button"
              onClick={() => setShowSettings(false)}
              className="w-full py-2.5 rounded-xl bg-[#f2b24c] hover:bg-[#f7be63] border border-[#d69029] border-b-[3px] border-b-[#bc791b] text-[#3c241d] font-extrabold text-sm cursor-pointer"
            >
              Готово
            </button>
          </div>
        </div>
      )}

      {/* Main Map + Right-Hand Location Story Inspector */}
      <div className="relative flex-1 flex min-h-0 overflow-hidden">
        {/* Scrollable Bottom-to-Top World Map */}
        <div
          ref={scrollContainerRef}
          className="relative flex-1 overflow-y-auto overflow-x-hidden pb-20 custom-scroll"
        >
          <div
            className="relative w-full"
            style={{
              height: mapHeight,
              background:
                'linear-gradient(to top, #5f8252 0%, #788f59 24%, #9c744d 52%, #7d3e42 78%, #261420 100%)',
            }}
          >
            <div
              className="relative w-full max-w-2xl mx-auto"
              style={{ height: mapHeight }}
            >
              {/* Winding River, Bridges, Cobblestone Road & Environmental Props (SVG) */}
              <svg
                viewBox={`0 0 400 ${mapHeight}`}
                preserveAspectRatio="none"
                className="absolute inset-0 w-full h-full pointer-events-none"
              >
                {Array.from({ length: 24 }).map((_, i) => (
                  <ellipse
                    key={`patch-${i}`}
                    cx={((i * 97) % 380) + 10}
                    cy={mapHeight - 100 - i * 105}
                    rx="48"
                    ry="18"
                    fill="rgba(255,250,240,0.06)"
                  />
                ))}

                {/* Winding Sunlit Stream */}
                <path
                  d={`M -20 ${mapHeight * 0.68} Q 180 ${mapHeight * 0.63}, 240 ${mapHeight * 0.56} T 420 ${mapHeight * 0.45}`}
                  fill="none"
                  stroke="#4f8b83"
                  strokeWidth="44"
                  strokeLinecap="round"
                  opacity="0.82"
                />
                <path
                  d={`M -20 ${mapHeight * 0.68} Q 180 ${mapHeight * 0.63}, 240 ${mapHeight * 0.56} T 420 ${mapHeight * 0.45}`}
                  fill="none"
                  stroke="#b8ebe2"
                  strokeWidth="10"
                  strokeDasharray="16 24"
                  opacity="0.45"
                />

                {/* Upper gothic moat */}
                <path
                  d={`M -20 ${mapHeight * 0.24} Q 200 ${mapHeight * 0.28}, 420 ${mapHeight * 0.21}`}
                  fill="none"
                  stroke="#3b5e66"
                  strokeWidth="36"
                  opacity="0.82"
                />

                {/* Road shadow & warm sandstone path */}
                <path
                  d={pathPoints}
                  fill="none"
                  stroke="rgba(35,18,20,0.4)"
                  strokeWidth="22"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <path
                  d={pathPoints}
                  fill="none"
                  stroke="#f2c478"
                  strokeWidth="12"
                  strokeDasharray="14 10"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  opacity="0.92"
                />

                {/* Wooden Plank Bridges */}
                {[mapHeight * 0.59, mapHeight * 0.245].map((by, bi) => {
                  const bx = bi === 0 ? 152 : 162;
                  return (
                    <g key={`bridge-${bi}`}>
                      <rect
                        x={bx}
                        y={by - 18}
                        width="84"
                        height="38"
                        rx="7"
                        fill="#8a522f"
                        stroke="#f6d59b"
                        strokeWidth="2"
                      />
                      {[0, 1, 2, 3, 4].map((p) => (
                        <line
                          key={p}
                          x1={bx + 12 + p * 15}
                          y1={by - 15}
                          x2={bx + 12 + p * 15}
                          y2={by + 17}
                          stroke="#5e341c"
                          strokeWidth="2"
                        />
                      ))}
                    </g>
                  );
                })}

                {/* Cozy Trees & Citadel Spires along path */}
                {nodes.map((n, i) => {
                  const treeX = n.xPct > 50 ? 45 : 355;
                  return (
                    <g key={`tree-${i}`} transform={`translate(${treeX}, ${n.y})`}>
                      <circle cx="0" cy="0" r="18" fill="rgba(25, 14, 18, 0.28)" />
                      <circle
                        cx="0"
                        cy="-4"
                        r="16"
                        fill={i > 14 ? '#522938' : i > 9 ? '#ba7229' : '#4a7034'}
                      />
                      <circle
                        cx="-4"
                        cy="-8"
                        r="10"
                        fill={i > 14 ? '#803d52' : i > 9 ? '#d8933d' : '#6b9448'}
                        opacity="0.82"
                      />
                    </g>
                  );
                })}
              </svg>

              {/* Top Boss Citadel Banner */}
              <div className="absolute top-4 inset-x-4 z-10 flex flex-col items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleOpenZone('mouse')}
                  className="bg-[#fffaf2] hover:bg-[#fff3e2] border-2 border-[#dfc3a5] border-b-4 rounded-2xl px-4 py-2.5 flex items-center gap-3 shadow-md cursor-pointer transition-colors text-left"
                >
                  <CharacterAvatar charId="simon" size={44} />
                  <div>
                    <p className="text-xs font-bold text-[#b84b59]">
                      Вершина: Зловещая Цитадель Секса
                    </p>
                    <p className="text-sm font-extrabold text-[#3c241d]">
                      {saveData.simonRescued
                        ? 'Симон спасён · Победа любви'
                        : 'Уровень 20: Спаси Симона от Лорда Мыши'}
                    </p>
                  </div>
                  <Crown className="w-5 h-5 text-[#d2882c] shrink-0" />
                </button>
                {saveData.simonRescued && onOpenWedding && (
                  <button
                    type="button"
                    data-testid="map-wedding-btn"
                    onClick={onOpenWedding}
                    className="px-5 py-2 rounded-2xl bg-[#e11d48] hover:bg-[#be123c] border-2 border-[#ffe4e6] text-white text-xs font-extrabold flex items-center gap-2 shadow-lg cursor-pointer"
                  >
                    <Heart className="w-4 h-4 fill-current" />
                    <span>Сыграть свадьбу</span>
                  </button>
                )}
              </div>

              {/* Clickable Boss Realm Location Banners (Levels 5-10, 11-15, 16-20) */}
              {zoneHeaders.map((zh) => {
                const active = selectedZoneId === zh.id;
                return (
                  <div
                    key={zh.id}
                    data-testid={`zone-banner-${zh.id}`}
                    className="absolute inset-x-4 -translate-y-1/2 z-10 flex justify-center pointer-events-none"
                    style={{ top: zh.y }}
                  >
                    <button
                      type="button"
                      onClick={() => handleOpenZone(zh.id)}
                      aria-label={`Подробнее о локации ${zh.title}`}
                      className={`pointer-events-auto flex items-center gap-3 px-3 py-2 rounded-2xl border-2 shadow-lg max-w-sm w-full cursor-pointer transition-transform hover:scale-[1.02] active:scale-[0.99] text-left ${
                        zh.accent
                      } ${active ? 'ring-2 ring-[#fde68a]' : ''}`}
                    >
                      <img
                        src={zh.image}
                        alt={zh.title}
                        referrerPolicy="no-referrer"
                        className="w-20 h-12 rounded-xl object-cover border border-white/30 shrink-0"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="text-[11px] font-semibold opacity-85 truncate">
                          {zh.range}
                        </p>
                        <p className="text-xs sm:text-sm font-extrabold leading-tight mt-0.5 truncate">
                          {zh.title}
                        </p>
                        <p className="text-[10px] font-semibold text-[#fde68a] mt-0.5 flex items-center gap-1">
                          <BookOpen className="w-3 h-3 shrink-0" />
                          <span>Сюжет и описание</span>
                        </p>
                      </div>
                    </button>
                  </div>
                );
              })}

              {/* 20 Interactive Level Nodes */}
              {nodes.map(({ lvl, xPct, y }) => {
                const isUnlocked = lvl.id <= saveData.unlockedLevel;
                const prog = saveData.levels[lvl.id];
                const isCompleted = Boolean(prog?.completed);
                const isCurrent = lvl.id === saveData.unlockedLevel;
                const isBoss = isBossLevelId(lvl.id);
                const nodeHearts = getLevelMaxHearts(lvl.id);

                return (
                  <div
                    key={lvl.id}
                    className="absolute -translate-x-1/2 -translate-y-1/2 z-10 flex flex-col items-center"
                    style={{ left: `${xPct}%`, top: y }}
                  >
                    <button
                      ref={(el) => {
                        nodeRefs.current[lvl.id] = el;
                        if (isCurrent) activeNodeRef.current = el;
                      }}
                      type="button"
                      disabled={!isUnlocked}
                      onClick={() => isUnlocked && onSelectLevel(lvl.id)}
                      aria-label={`Уровень ${lvl.id}: ${lvl.title}`}
                      className={`relative group flex items-center justify-center rounded-full border-4 transition-transform cursor-pointer disabled:cursor-not-allowed ${
                        isBoss ? 'w-20 h-20' : 'w-16 h-16'
                      } ${
                        isCurrent
                          ? isBoss
                            ? 'bg-[#e35d6a] border-[#fffaf2] text-[#fffaf2] scale-110 shadow-[0_5px_0_#992e3b]'
                            : 'bg-[#f2b24c] border-[#fffaf2] text-[#3c241d] scale-110 shadow-[0_5px_0_#b57b24]'
                          : isCompleted
                          ? isBoss
                            ? 'bg-[#943547] border-[#fde7c5] text-[#fffaf2] hover:scale-105 shadow-[0_4px_0_#611d2a]'
                            : 'bg-[#548e66] border-[#eef7f0] text-[#fffaf2] hover:scale-105 shadow-[0_4px_0_#386346]'
                          : isUnlocked
                          ? isBoss
                            ? 'bg-[#d8616f] border-[#fff6e6] text-[#fffaf2] hover:scale-105 shadow-[0_4px_0_#8f343f]'
                            : 'bg-[#f4c067] border-[#fff6e6] text-[#3c241d] hover:scale-105 shadow-[0_4px_0_#bd8832]'
                          : 'bg-[#f0e3d3]/92 border-[#d4baa1] text-[#8f6e62]'
                      }`}
                    >
                      {isBoss && (
                        <span className="absolute -top-2.5 px-2 py-0.5 rounded-full bg-[#b83748] border border-[#fffaf2] text-[9px] font-extrabold tracking-wider text-[#fffaf2] uppercase shadow-sm">
                          Босс
                        </span>
                      )}

                      {isUnlocked ? (
                        <div className="flex flex-col items-center leading-none">
                          <span className="text-lg font-extrabold font-tabular">
                            {lvl.id}
                          </span>
                          {isCurrent && <Play className="w-3.5 h-3.5 mt-0.5 fill-current" />}
                        </div>
                      ) : (
                        <div className="flex flex-col items-center leading-none">
                          <Lock className="w-4 h-4 mb-0.5" />
                          <span className="text-[11px] font-bold font-tabular">
                            {lvl.id}
                          </span>
                        </div>
                      )}

                      {/* Player Avatar Pin sitting beside current active level */}
                      {isCurrent && (
                        <div className="absolute -left-11 top-1/2 -translate-y-1/2 pointer-events-none">
                          <PlayerAvatarBadge
                            profile={saveData.profile}
                            size={38}
                            showBadge={false}
                          />
                        </div>
                      )}
                    </button>

                    {/* Warm Handcrafted Label card with 3 Hearts (or 5 Hearts on Bosses!) */}
                    <div
                      className={`mt-1.5 px-3 py-1.5 rounded-2xl border-2 border-b-[3px] text-center max-w-[216px] shadow-sm ${
                        isBoss
                          ? 'bg-[#fff3f2] border-[#e4a6ad]'
                          : 'bg-[#fffaf2] border-[#e0c4a6]'
                      }`}
                    >
                      <p className="text-xs font-extrabold text-[#3c241d] leading-tight">
                        {lvl.title}
                      </p>
                      {isUnlocked && (
                        <p className="text-[11px] text-[#7d5d51] mt-0.5">
                          {lvl.subtitle}
                        </p>
                      )}
                      <div
                        className="flex items-center justify-center gap-0.5 mt-1"
                        aria-label={`${nodeHearts} сердец`}
                      >
                        {Array.from({ length: nodeHearts }).map((_, hi) => (
                          <Heart
                            key={hi}
                            className={`w-3 h-3 ${
                              isCompleted
                                ? 'fill-[#e15364] text-[#c7384a]'
                                : 'fill-[#f3e1d3] text-[#c9a997]'
                            }`}
                          />
                        ))}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right-Hand Location Info & Brief Story Panel */}
        {selectedZone && (
          <aside
            data-testid="location-lore-panel"
            aria-label="Описание и сюжет локации"
            className="fixed inset-y-0 right-0 z-30 w-full max-w-sm md:static md:w-88 lg:w-96 shrink-0 bg-[#fff9f0] border-l-2 border-[#dfc3a5] flex flex-col shadow-2xl md:shadow-none pb-16 md:pb-14"
          >
            <div className="px-4 py-3 border-b border-[#e8d2ba] flex items-center justify-between gap-2 shrink-0">
              <div className="flex items-center gap-1.5 min-w-0">
                <Compass className="w-4 h-4 text-[#b36c20] shrink-0" />
                <span className="text-xs font-extrabold text-[#7d5d51] truncate">
                  Путеводитель по локациям
                </span>
              </div>
              <button
                type="button"
                aria-label="Закрыть панель локации"
                onClick={() => setSelectedZoneId(null)}
                className="w-8 h-8 rounded-xl bg-[#f5e6d3] hover:bg-[#ecd4b6] text-[#5e3a2e] flex items-center justify-center cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Interactive Zone Switcher Tabs */}
            <div className="px-4 pt-3 shrink-0">
              <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-[#efe1ce]">
                {zoneHeaders.map((zh) => {
                  const isSel = zh.id === selectedZone.id;
                  return (
                    <button
                      key={zh.id}
                      type="button"
                      onClick={() => handleOpenZone(zh.id)}
                      className={`px-2 py-1.5 rounded-lg text-xs font-extrabold transition-colors cursor-pointer whitespace-nowrap truncate ${
                        isSel
                          ? 'bg-[#fffaf2] text-[#3c241d] shadow-sm'
                          : 'text-[#7d5d51] hover:text-[#3c241d]'
                      }`}
                    >
                      {zh.shortLabel}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-4 custom-scroll">
              <div className="relative rounded-2xl overflow-hidden border-2 border-[#dfc19e] bg-[#2a171c] aspect-video">
                <img
                  src={selectedZone.image}
                  alt={selectedZone.title}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>

              <div>
                <p className="text-xs font-semibold text-[#9e5a16]">
                  {selectedZone.range}
                </p>
                <h2 className="font-display text-2xl font-bold text-[#3c241d] leading-snug mt-0.5">
                  {selectedZone.title}
                </h2>
              </div>

              <div className="space-y-1.5 pt-2 border-t border-[#ebd6be]">
                <h3 className="text-xs font-extrabold text-[#8c5218]">
                  О локации
                </h3>
                <p className="text-sm text-[#4a3027] leading-relaxed">
                  {selectedZone.about}
                </p>
              </div>

              <div className="space-y-1.5 pt-2 border-t border-[#ebd6be]">
                <h3 className="text-xs font-extrabold text-[#8c5218]">
                  Краткий сюжет
                </h3>
                <p className="text-sm text-[#4a3027] leading-relaxed">
                  {selectedZone.story}
                </p>
              </div>

              <div className="pt-2 border-t border-[#ebd6be] flex items-center justify-between gap-2 text-xs text-[#6e4e40]">
                <span className="font-bold">Владыка:</span>
                <span className="font-extrabold text-[#3c241d] text-right">
                  {selectedZone.bossName}
                </span>
              </div>

              <button
                type="button"
                onClick={() => handleJumpToZone(selectedZone.jumpLevelId)}
                className="w-full py-2.5 px-4 rounded-xl bg-[#f2b24c] hover:bg-[#f7be63] border border-[#d69029] border-b-[3px] border-b-[#bc791b] text-[#3c241d] font-extrabold text-sm flex items-center justify-center gap-2 cursor-pointer transition-colors"
              >
                <MapPin className="w-4 h-4" />
                <span>Показать на карте</span>
              </button>
            </div>
          </aside>
        )}

        {/* Helpful Floating Callout Banner after 3+ Action Losses or Broken Armor */}
        {(shopNeeded || armorBroken) && onOpenShop && (
          <div
            data-testid="map-shop-recommend-banner"
            className="fixed bottom-28 left-1/2 -translate-x-1/2 z-20 px-4 py-2 rounded-2xl bg-[#fffaf2] border-2 border-[#f59e0b] shadow-xl flex items-center gap-3 max-w-sm w-[92%]"
          >
            <div className="min-w-0 flex-1">
              <p className="text-xs font-extrabold text-[#9a460f]">
                {armorBroken
                  ? 'Твоя броня сломана! Почини её в магазине.'
                  : shopSuggestsWeapons
                    ? 'Непростой бой! Купи оружие, броню, турель или питомца.'
                    : 'Непростой бой! Возьми броню, аптечку, турель или питомца.'}
              </p>
            </div>
            <button
              type="button"
              onClick={onOpenShop}
              className="px-3 py-1.5 rounded-xl bg-[#f2b24c] hover:bg-[#f7be63] border border-[#d69029] text-[#3c241d] text-xs font-extrabold shrink-0 cursor-pointer"
            >
              В магазин ↓
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
