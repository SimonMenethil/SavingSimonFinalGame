import React, { useRef } from 'react';
import {
  Award,
  BarChart3,
  Clock,
  Flame,
  Gamepad2,
  Hand,
  Heart,
  RotateCcw,
  Star,
  Trophy,
  Upload,
} from 'lucide-react';
import { CHARACTER_LIST, isCharacterUnlocked } from '../data/characters';
import { LEVELS } from '../data/levels';
import { ControlMode, GameSaveData, PlayerProfile } from '../types/game';
import { sfx } from '../utils/audio';
import {
  extractImageDominantColor,
  getPlayerAvatarFrameColor,
} from '../utils/avatarRenderer';
import {
  BADGE_ICON_IDS,
  CARD_COLORS,
  PLAYER_TITLES,
  PRESET_AVATARS,
} from '../utils/storage';
import { BadgeSvg, normalizeBadgeId, PresetAvatarSvg } from './CustomIcons';
import { PlayerAvatarBadge } from './PlayerAvatarBadge';

interface ProfileViewProps {
  saveData: GameSaveData;
  onUpdateProfile: (patch: Partial<PlayerProfile>) => void;
  onChangeControlMode: (mode: ControlMode) => void;
  onResetProgress: () => void;
}

function formatPlayTime(sec: number): string {
  const s = Math.max(0, Math.round(sec));
  const mins = Math.floor(s / 60);
  const rem = s % 60;
  if (mins === 0) return `${rem} с`;
  return `${mins} м ${rem.toString().padStart(2, '0')} с`;
}

export const ProfileView: React.FC<ProfileViewProps> = ({
  saveData,
  onUpdateProfile,
  onChangeControlMode,
  onResetProgress,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { profile, stats } = saveData;

  const completedLevels = Object.values(saveData.levels).filter(
    (l) => l.completed
  ).length;
  const totalScore = Object.values(saveData.levels).reduce(
    (sum, l) => sum + (l.bestScore || 0),
    0
  );
  const totalAttempts = Object.values(saveData.levels).reduce(
    (sum, l) => sum + (l.attempts || 0),
    0
  );
  const totalWins = stats?.totalWins ?? completedLevels;
  const totalLosses = stats?.totalLosses ?? Math.max(0, totalAttempts - totalWins);
  const winRate =
    totalWins + totalLosses > 0
      ? Math.round((totalWins / (totalWins + totalLosses)) * 100)
      : 0;
  const unlockedHeroes = CHARACTER_LIST.filter((c) =>
    isCharacterUnlocked(c.id, saveData)
  ).length;
  const currentBadge = normalizeBadgeId(profile.badgeEmoji);

  const playedLevels = LEVELS.filter((lvl) => saveData.levels[lvl.id]);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      if (typeof reader.result === 'string') {
        const dataUrl = reader.result;
        const dominantHex = await extractImageDominantColor(dataUrl);
        onUpdateProfile({
          avatarId: 'custom',
          customAvatarDataUrl: dataUrl,
          customAvatarColor: dominantHex,
        });
        sfx.pickup();
      }
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="w-full h-full overflow-y-auto pb-24 px-4 pt-5 bg-[#f7ecde] custom-scroll">
      <div className="max-w-xl mx-auto space-y-5">
        {/* Cozy Cocoa Centerpiece Player Card */}
        <section
          className="rounded-3xl border-2 border-[#e0be96] p-5 shadow-[0_5px_0_#d8be9e] transition-colors text-[#fff9f0]"
          style={{ backgroundColor: profile.cardColor }}
        >
          <div className="flex items-center gap-4">
            <PlayerAvatarBadge profile={profile} size={76} />
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold text-[#fde0a6]">
                {profile.title}
              </p>
              <h1 className="font-display text-3xl font-bold text-[#fffaf2] truncate">
                {profile.nickname}
              </h1>
              <p className="text-xs text-[#f5e3ce] mt-0.5 font-tabular inline-flex items-center gap-1.5">
                <span>Открыто: {saveData.unlockedLevel}/20 · Симон:</span>
                {saveData.simonRescued ? (
                  <span className="inline-flex items-center gap-1 text-[#ffc2cb] font-bold">
                    Спасён <Heart className="w-3.5 h-3.5 fill-[#ff8fa3] text-[#ff8fa3]" />
                  </span>
                ) : (
                  <span>В замке Мыши</span>
                )}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2.5 mt-4 pt-4 border-t border-white/15 text-center">
            <div>
              <p className="text-lg font-extrabold text-[#fde0a6] font-tabular">
                {completedLevels}/20
              </p>
              <p className="text-[11px] text-[#f3dfc9]">Пройдено</p>
            </div>
            <div>
              <p className="text-lg font-extrabold text-[#bde8c7] font-tabular">
                {totalScore}
              </p>
              <p className="text-[11px] text-[#f3dfc9]">Сумма очков</p>
            </div>
            <div>
              <p className="text-lg font-extrabold text-[#ffd1a9] font-tabular">
                {totalAttempts}
              </p>
              <p className="text-[11px] text-[#f3dfc9]">Попыток</p>
            </div>
          </div>
        </section>

        {/* Detailed Game Statistics Section */}
        <section
          aria-labelledby="stats-heading"
          className="bg-[#fffaf2] border border-[#e3cbb3] rounded-3xl p-5 space-y-4 shadow-[0_3px_0_#e6ceb6]"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <BarChart3 className="w-5 h-5 text-[#c77424]" />
              <h2
                id="stats-heading"
                className="font-display text-2xl font-bold text-[#3c241d]"
              >
                Статистика игры
              </h2>
            </div>
            <span className="text-xs font-bold text-[#4a7c58] font-tabular">
              {Math.round((completedLevels / 20) * 100)}% пути
            </span>
          </div>

          <div className="h-3 w-full rounded-full bg-[#efe1d0] overflow-hidden border border-[#dec7ad]">
            <div
              className="h-full bg-gradient-to-r from-[#e59a38] to-[#d66573] transition-all duration-300"
              style={{ width: `${(completedLevels / 20) * 100}%` }}
            />
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            <div className="rounded-2xl bg-[#f9efe1] border border-[#e8d2ba] p-3 text-center">
              <Trophy className="w-4 h-4 text-[#c97a22] mx-auto mb-1" />
              <p className="text-base font-extrabold text-[#3c241d] font-tabular">
                {totalWins} / {totalLosses}
              </p>
              <p className="text-[11px] text-[#7d5d4f]">Побед / Пораж.</p>
            </div>

            <div className="rounded-2xl bg-[#f9efe1] border border-[#e8d2ba] p-3 text-center">
              <Award className="w-4 h-4 text-[#4a7c58] mx-auto mb-1" />
              <p className="text-base font-extrabold text-[#3a6b48] font-tabular">
                {winRate}%
              </p>
              <p className="text-[11px] text-[#7d5d4f]">Винрейт</p>
            </div>

            <div className="rounded-2xl bg-[#f9efe1] border border-[#e8d2ba] p-3 text-center">
              <Flame className="w-4 h-4 text-[#c75261] mx-auto mb-1" />
              <p className="text-base font-extrabold text-[#a63d4b] font-tabular">
                {stats?.bestStreak ?? 0}
              </p>
              <p className="text-[11px] text-[#7d5d4f]">Лучшая серия</p>
            </div>

            <div className="rounded-2xl bg-[#f9efe1] border border-[#e8d2ba] p-3 text-center">
              <Clock className="w-4 h-4 text-[#c97332] mx-auto mb-1" />
              <p className="text-base font-extrabold text-[#8c4e1c] font-tabular">
                {formatPlayTime(stats?.totalPlayTimeSec ?? 0)}
              </p>
              <p className="text-[11px] text-[#7d5d4f]">Время в игре</p>
            </div>
          </div>

          <div className="flex items-center justify-between text-xs text-[#735447] pt-1">
            <span>Открыто персонажей в досье:</span>
            <span className="font-bold text-[#a8621c] font-tabular">
              {unlockedHeroes} / {CHARACTER_LIST.length}
            </span>
          </div>

          {playedLevels.length > 0 && (
            <div className="pt-2 border-t border-[#efe0cf] space-y-1.5">
              <p className="text-[11px] font-bold text-[#7d5d4f]">
                Рекорды по пройденным испытаниям:
              </p>
              <div className="max-h-36 overflow-y-auto space-y-1.5 pr-1 custom-scroll">
                {playedLevels.map((lvl) => {
                  const pr = saveData.levels[lvl.id];
                  return (
                    <div
                      key={lvl.id}
                      className="flex items-center justify-between text-xs px-3 py-1.5 rounded-xl bg-[#f9efe1] border border-[#e8d2ba]"
                    >
                      <span className="truncate text-[#3c241d] font-medium">
                        Ур. {lvl.id} · {lvl.title}
                      </span>
                      <span className="font-tabular text-[#9e5d1d] font-bold shrink-0 ml-2">
                        {pr.bestScore} очк · {pr.attempts} поп.
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </section>

        {/* Nickname & Custom Hand-Drawn SVG Avatars */}
        <section className="bg-[#fffaf2] border border-[#e3cbb3] rounded-3xl p-4 space-y-4 shadow-[0_3px_0_#e6ceb6]">
          <div>
            <label
              htmlFor="profile-nickname"
              className="block text-xs font-bold text-[#6e4e40] mb-1.5"
            >
              Никнейм игрока
            </label>
            <input
              id="profile-nickname"
              type="text"
              maxLength={22}
              value={profile.nickname}
              onChange={(e) =>
                onUpdateProfile({ nickname: e.target.value || 'Героиня' })
              }
              className="w-full px-3.5 py-2 rounded-xl bg-[#f7ecde] border border-[#dcc2a6] text-[#3c241d] focus:outline-none focus:border-[#d98a26]"
            />
          </div>

          <div>
            <span className="block text-xs font-bold text-[#6e4e40] mb-2">
              Аватарка в мини-играх
            </span>
            <div className="grid grid-cols-5 gap-2.5 mb-3">
              {PRESET_AVATARS.map((av) => {
                const selected =
                  !profile.customAvatarDataUrl && profile.avatarId === av.id;
                return (
                  <button
                    key={av.id}
                    type="button"
                    aria-label={av.label}
                    onClick={() => {
                      onUpdateProfile({
                        avatarId: av.id,
                        customAvatarDataUrl: null,
                        customAvatarColor: null,
                      });
                      sfx.knock();
                    }}
                    className={`w-11 h-11 mx-auto rounded-full flex items-center justify-center border-2 cursor-pointer transition-transform ${
                      selected
                        ? 'border-[#d98a26] scale-105 shadow-md'
                        : 'border-[#e3cbb3]'
                    }`}
                    style={{ backgroundColor: av.bg }}
                  >
                    <PresetAvatarSvg id={av.id} size={28} />
                  </button>
                );
              })}
            </div>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleFileUpload}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="w-full py-2.5 px-4 rounded-xl bg-[#f5e7d5] hover:bg-[#eddac3] border border-[#dcc2a6] text-[#4a3026] text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer transition-colors"
            >
              <Upload className="w-4 h-4 text-[#b36c20]" />
              Загрузить своё фото с телефона / ПК
            </button>
          </div>
        </section>

        {/* Auto-Matched Avatar Frame Preview, Card Background, Custom SVG Badge, Title */}
        <section className="bg-[#fffaf2] border border-[#e3cbb3] rounded-3xl p-4 space-y-4 shadow-[0_3px_0_#e6ceb6]">
          <div className="flex items-center justify-between gap-3 rounded-2xl bg-[#f9efe1] border border-[#e8d2ba] px-3.5 py-2.5">
            <div>
              <p className="text-xs font-bold text-[#3c241d]">
                Цвет рамки персонажа
              </p>
              <p className="text-[11px] text-[#6e4e40]">
                Автоматически совпадает с цветом выбранной аватарки или фото
              </p>
            </div>
            <span
              className="w-7 h-7 rounded-full border-2 border-[#fffaf2] shadow shrink-0"
              style={{ backgroundColor: getPlayerAvatarFrameColor(profile) }}
              aria-label="Текущий цвет рамки"
            />
          </div>

          <div>
            <span className="block text-xs font-bold text-[#6e4e40] mb-2">
              Цвет фона карточки
            </span>
            <div className="flex flex-wrap gap-2">
              {CARD_COLORS.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  aria-label={c.name}
                  onClick={() => {
                    onUpdateProfile({ cardColor: c.id });
                    sfx.knock();
                  }}
                  className={`w-10 h-10 rounded-xl border-2 cursor-pointer transition-transform ${
                    profile.cardColor === c.id
                      ? 'border-[#d98a26] scale-105 shadow'
                      : 'border-[#e3cbb3]'
                  }`}
                  style={{ backgroundColor: c.id }}
                />
              ))}
            </div>
          </div>

          <div>
            <span className="block text-xs font-bold text-[#6e4e40] mb-2">
              Рисованный значок профиля
            </span>
            <div className="flex flex-wrap gap-2">
              {BADGE_ICON_IDS.map((bid) => (
                <button
                  key={bid}
                  type="button"
                  aria-label={`Значок ${bid}`}
                  onClick={() => {
                    onUpdateProfile({ badgeEmoji: bid });
                    sfx.knock();
                  }}
                  className={`w-10 h-10 rounded-xl border flex items-center justify-center cursor-pointer transition-colors ${
                    currentBadge === bid
                      ? 'bg-[#fde7c5] border-[#d99238]'
                      : 'bg-[#f9efe1] border-[#e8d2ba]'
                  }`}
                >
                  <BadgeSvg id={bid} size={20} />
                </button>
              ))}
            </div>
          </div>

          <div>
            <label
              htmlFor="profile-title"
              className="block text-xs font-bold text-[#6e4e40] mb-1.5"
            >
              Титул
            </label>
            <select
              id="profile-title"
              value={profile.title}
              onChange={(e) => onUpdateProfile({ title: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#f7ecde] border border-[#dcc2a6] text-[#3c241d] text-sm focus:outline-none focus:border-[#d98a26]"
            >
              {PLAYER_TITLES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>
        </section>

        {/* Control & Gameplay Settings */}
        <section
          aria-labelledby="settings-heading"
          className="bg-[#fffaf2] border border-[#e3cbb3] rounded-3xl p-4 space-y-3 shadow-[0_3px_0_#e6ceb6]"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Gamepad2 className="w-5 h-5 text-[#c77424]" />
              <h2
                id="settings-heading"
                className="font-display text-2xl font-bold text-[#3c241d]"
              >
                Настройки управления
              </h2>
            </div>
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-[#fbf0df] border border-[#e2c4a3] text-xs font-extrabold text-[#b86d10] font-tabular">
              <Star className="w-3.5 h-3.5 fill-[#f59e0b] text-[#d97706]" />
              {saveData.starCoins}
            </span>
          </div>
          <p className="text-xs text-[#6f5043]">
            Выбери удобный способ перемещения персонажа в мини-играх (кроме клавиатуры WASD):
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
                  className={`p-2.5 rounded-2xl border-2 text-center transition-all cursor-pointer ${
                    active
                      ? 'bg-[#fde7c5] border-[#d99238] text-[#5c3312] shadow-xs'
                      : 'bg-[#f9efe1] border-[#e8d2ba] text-[#5c4034] hover:bg-[#f4e5d2]'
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
        </section>

        <button
          type="button"
          onClick={onResetProgress}
          className="w-full py-2.5 px-4 rounded-xl bg-[#fffaf2] hover:bg-[#fcebe9] border border-[#e3cbb3] hover:border-[#dfa7ab] text-[#8a6a5a] hover:text-[#a63d4b] text-xs font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer"
        >
          <RotateCcw className="w-4 h-4" />
          Сбросить весь прогресс квеста
        </button>
      </div>
    </div>
  );
};
