import React, { useRef, useState } from 'react';
import { Upload } from 'lucide-react';
import { PlayerProfile } from '../types/game';
import { sfx } from '../utils/audio';
import { extractImageDominantColor } from '../utils/avatarRenderer';
import { PRESET_AVATARS } from '../utils/storage';
import { PresetAvatarSvg } from './CustomIcons';
import { PlayerAvatarBadge } from './PlayerAvatarBadge';

interface ProfileOnboardingModalProps {
  initialProfile: PlayerProfile;
  onComplete: (patch: Partial<PlayerProfile>) => void;
}

export const ProfileOnboardingModal: React.FC<ProfileOnboardingModalProps> = ({
  initialProfile,
  onComplete,
}) => {
  const [nickname, setNickname] = useState(
    initialProfile.nickname === 'Героиня' ? '' : initialProfile.nickname
  );
  const [avatarId, setAvatarId] = useState(initialProfile.avatarId);
  const [customUrl, setCustomUrl] = useState<string | null>(
    initialProfile.customAvatarDataUrl
  );
  const [customColor, setCustomColor] = useState<string | null>(
    initialProfile.customAvatarColor ?? null
  );
  const [error, setError] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const previewProfile: PlayerProfile = {
    ...initialProfile,
    nickname: nickname.trim() || 'Героиня',
    avatarId,
    customAvatarDataUrl: customUrl,
    customAvatarColor: customColor,
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      if (typeof reader.result === 'string') {
        const dataUrl = reader.result;
        const hex = await extractImageDominantColor(dataUrl);
        setCustomUrl(dataUrl);
        setCustomColor(hex);
        setAvatarId('custom');
        sfx.pickup();
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = nickname.trim();
    if (cleaned.length < 1) {
      setError('Введи своё имя или никнейм, чтобы продолжить');
      sfx.error();
      return;
    }
    sfx.runeSuccess();
    onComplete({
      nickname: cleaned,
      avatarId,
      customAvatarDataUrl: customUrl,
      customAvatarColor: customColor,
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#3c241d]/55 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="onboarding-title"
    >
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-md bg-[#fffaf2] border-2 border-[#dfc3a5] rounded-3xl p-6 shadow-2xl space-y-5 text-[#3c241d]"
      >
        <div className="flex flex-col items-center text-center gap-3">
          <PlayerAvatarBadge profile={previewProfile} size={84} />
          <h2
            id="onboarding-title"
            className="font-display text-3xl font-bold text-[#3c241d] tracking-wide"
          >
            Как нам тебя называть?
          </h2>
          <p className="text-sm text-[#735447]">
            Твоя аватарка будет отображаться прямо внутри всех 20 испытаний на
            пути к Симону.
          </p>
        </div>

        <div>
          <label
            htmlFor="onboarding-nick"
            className="block text-xs font-bold text-[#6e4e40] mb-1.5"
          >
            Твой никнейм
          </label>
          <input
            id="onboarding-nick"
            type="text"
            maxLength={22}
            value={nickname}
            onChange={(e) => {
              setNickname(e.target.value);
              setError('');
            }}
            placeholder="Например, Солнышко..."
            className="w-full px-4 py-2.5 rounded-xl bg-[#f7ecde] border border-[#dcc2a6] text-[#3c241d] placeholder:text-[#a68978] focus:outline-none focus:border-[#d98a26]"
            autoFocus
          />
          {error && <p className="text-xs text-[#b8434e] mt-1.5">{error}</p>}
        </div>

        <div>
          <span className="block text-xs font-bold text-[#6e4e40] mb-2">
            Выбери аватарку или загрузи фото
          </span>
          <div className="grid grid-cols-5 gap-2.5 mb-3">
            {PRESET_AVATARS.map((av) => {
              const selected = !customUrl && avatarId === av.id;
              return (
                <button
                  key={av.id}
                  type="button"
                  aria-label={av.label}
                  onClick={() => {
                    setCustomUrl(null);
                    setAvatarId(av.id);
                    sfx.knock();
                  }}
                  className={`w-11 h-11 mx-auto rounded-full flex items-center justify-center border-2 transition-transform cursor-pointer ${
                    selected
                      ? 'border-[#d98a26] scale-105 shadow-md'
                      : 'border-[#e3cbb3] hover:border-[#c99e70]'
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
            onChange={handleFileChange}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="w-full py-2.5 px-4 rounded-xl bg-[#f5e7d5] hover:bg-[#eddac3] border border-[#dcc2a6] text-[#4a3026] text-sm font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <Upload className="w-4 h-4 text-[#b36c20]" />
            Загрузить своё фото с телефона / ПК
          </button>
        </div>

        <button
          type="submit"
          className="w-full py-3 px-6 rounded-xl bg-[#e89c31] hover:bg-[#d98a22] text-[#fffaf2] font-extrabold text-base transition-colors cursor-pointer shadow-[0_3px_0_#b56f18]"
        >
          Отправиться спасать Симона
        </button>
      </form>
    </div>
  );
};
