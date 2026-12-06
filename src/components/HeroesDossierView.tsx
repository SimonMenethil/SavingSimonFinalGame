import React, { useMemo, useState } from 'react';
import { Lock, Sparkles } from 'lucide-react';
import {
  CHARACTER_LIST,
  getCharacterLockHint,
  isCharacterUnlocked,
} from '../data/characters';
import { CharacterInfo, CharacterRole, GameSaveData } from '../types/game';
import { CharacterAvatar } from './CharacterAvatar';

interface HeroesDossierViewProps {
  saveData: GameSaveData;
}

const ROLE_META: Record<
  CharacterRole,
  { label: string; badgeClass: string; cardAccent: string }
> = {
  enemy: {
    label: 'Противник',
    badgeClass: 'bg-[#fce8e6] text-[#9e3843] border-[#e8b8bd]',
    cardAccent: 'border-t-4 border-t-[#d66573]',
  },
  ally: {
    label: 'Союзник',
    badgeClass: 'bg-[#e7f3e8] text-[#356b46] border-[#b7d6be]',
    cardAccent: 'border-t-4 border-t-[#5c946b]',
  },
  simon: {
    label: 'Главная цель',
    badgeClass: 'bg-[#fef2d6] text-[#8c5414] border-[#ebd094]',
    cardAccent: 'border-t-4 border-t-[#e59a38]',
  },
};

export const HeroesDossierView: React.FC<HeroesDossierViewProps> = ({
  saveData,
}) => {
  const [filter, setFilter] = useState<'all' | CharacterRole>('all');

  const unlockedCount = CHARACTER_LIST.filter((ch) =>
    isCharacterUnlocked(ch.id, saveData)
  ).length;

  const counts = useMemo(
    () => ({
      all: CHARACTER_LIST.length,
      enemy: CHARACTER_LIST.filter((c) => c.role === 'enemy').length,
      ally: CHARACTER_LIST.filter((c) => c.role === 'ally').length,
      simon: CHARACTER_LIST.filter((c) => c.role === 'simon').length,
    }),
    []
  );

  // For "all", sort chronologically by unlockLevel (with Simon at the very end)
  // so enemies and allies interleave naturally and the list looks distinct from "enemies".
  const filtered: CharacterInfo[] = useMemo(() => {
    const base = CHARACTER_LIST.filter((c) =>
      filter === 'all' ? true : c.role === filter
    );
    return [...base].sort((a, b) => {
      if (a.role === 'simon' && b.role !== 'simon') return 1;
      if (b.role === 'simon' && a.role !== 'simon') return -1;
      return a.unlockLevel - b.unlockLevel;
    });
  }, [filter]);

  const filterCaption =
    filter === 'all'
      ? 'Все персонажи по мере встречи в квесте — союзники и противники'
      : filter === 'enemy'
      ? 'Только противники, стоящие на пути к замку Мыши'
      : filter === 'ally'
      ? 'Верные друзья и союзники, поддерживающие тебя в испытаниях'
      : 'Тот самый герой, ради которого ты идёшь до 20 уровня';

  return (
    <div className="w-full h-full overflow-y-auto pb-24 px-4 pt-5 bg-[#f7ecde] custom-scroll">
      <div className="max-w-2xl mx-auto space-y-4">
        <div className="flex flex-col gap-3">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <div>
              <h1 className="font-display text-3xl font-bold text-[#3c241d]">
                Досье героев и врагов
              </h1>
              <p className="text-xs text-[#7d5d4f] font-tabular">
                Открыто персонажей: {unlockedCount} из {CHARACTER_LIST.length}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 p-1.5 bg-[#ecdcc8] rounded-2xl border border-[#dec7ad] self-start">
            {(
              [
                { id: 'all', label: `Все (${counts.all})` },
                { id: 'enemy', label: `Враги (${counts.enemy})` },
                { id: 'ally', label: `Союзники (${counts.ally})` },
                { id: 'simon', label: `Симон (${counts.simon})` },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                  filter === tab.id
                    ? 'bg-[#fffaf2] text-[#3c241d] shadow-sm border border-[#d9b68c]'
                    : 'text-[#735447] hover:text-[#3c241d]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <p className="text-xs font-medium text-[#7d5d4f]">{filterCaption}</p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          {filtered.map((ch) => {
            const unlocked = isCharacterUnlocked(ch.id, saveData);
            const roleMeta = ROLE_META[ch.role];

            if (!unlocked) {
              return (
                <article
                  key={ch.id}
                  data-testid={`dossier-locked-${ch.id}`}
                  className="bg-[#efe2d2] border border-[#dec8b0] rounded-2xl p-4 flex flex-col gap-3"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-14 h-14 rounded-full bg-[#e2d0bc] border-2 border-[#cbb297] flex items-center justify-center shrink-0">
                      <Lock className="w-5 h-5 text-[#8a6d5c]" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 mb-0.5">
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-md border ${roleMeta.badgeClass} opacity-80`}
                        >
                          {roleMeta.label}
                        </span>
                        <span className="text-[11px] font-semibold text-[#8a6d5c]">
                          Ур. {ch.unlockLevel}
                        </span>
                      </div>
                      <h2 className="text-base font-extrabold text-[#6c5244]">
                        Личность скрыта
                      </h2>
                    </div>
                  </div>

                  <div className="rounded-xl bg-[#e7d6c3]/80 border border-[#d6bfa6] px-3 py-2.5 text-xs text-[#6e5446] leading-relaxed">
                    {getCharacterLockHint(ch.id)}
                  </div>
                </article>
              );
            }

            return (
              <article
                key={ch.id}
                data-testid={`dossier-unlocked-${ch.id}`}
                className={`bg-[#fffaf2] border border-[#e3cbb3] ${roleMeta.cardAccent} rounded-2xl p-4 flex flex-col gap-3 shadow-[0_3px_0_#e6ceb6]`}
              >
                <div className="flex items-center gap-3">
                  <CharacterAvatar charId={ch.id} size={56} />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5 mb-0.5">
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-md border ${roleMeta.badgeClass}`}
                      >
                        {roleMeta.label}
                      </span>
                      <span className="text-[11px] text-[#8a6a5a] truncate">
                        {ch.subtitle}
                      </span>
                    </div>
                    <h2 className="text-lg font-extrabold text-[#3c241d] truncate flex items-center gap-1.5">
                      {ch.name}
                      {ch.id === 'benzi' && (
                        <Sparkles className="w-4 h-4 text-[#d98a26] shrink-0" />
                      )}
                    </h2>
                  </div>
                </div>

                <p className="text-xs text-[#593d33] leading-relaxed">
                  {ch.bio}
                </p>

                <div className="pt-2.5 border-t border-[#efe0cf]">
                  <p className="text-[11px] font-bold text-[#8a6a5a] mb-1.5">
                    Реплики в игре
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {ch.quotes.map((q, i) => (
                      <span
                        key={i}
                        className="text-xs text-[#4f3329] bg-[#f7ecde] border border-[#e6d1ba] px-2.5 py-1 rounded-lg"
                      >
                        {q}
                      </span>
                    ))}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </div>
  );
};
