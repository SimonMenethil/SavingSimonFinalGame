import React, { useEffect, useState } from 'react';
import { PlayerProfile } from '../types/game';
import {
  extractImageDominantColor,
  getPlayerAvatarFrameColor,
} from '../utils/avatarRenderer';
import { PRESET_AVATARS } from '../utils/storage';
import { BadgeSvg, PresetAvatarSvg } from './CustomIcons';

interface PlayerAvatarBadgeProps {
  profile: PlayerProfile;
  size?: number;
  showBadge?: boolean;
  className?: string;
}

export const PlayerAvatarBadge: React.FC<PlayerAvatarBadgeProps> = ({
  profile,
  size = 56,
  showBadge = true,
  className = '',
}) => {
  const preset =
    PRESET_AVATARS.find((a) => a.id === profile.avatarId) || PRESET_AVATARS[0];
  const [resolvedCustomColor, setResolvedCustomColor] = useState<string | null>(
    profile.customAvatarColor ?? null
  );

  useEffect(() => {
    let active = true;
    if (profile.customAvatarDataUrl && !profile.customAvatarColor) {
      extractImageDominantColor(profile.customAvatarDataUrl).then((hex) => {
        if (active) setResolvedCustomColor(hex);
      });
    } else {
      setResolvedCustomColor(profile.customAvatarColor ?? null);
    }
    return () => {
      active = false;
    };
  }, [profile.customAvatarDataUrl, profile.customAvatarColor]);

  const frameColor =
    profile.customAvatarDataUrl && resolvedCustomColor
      ? resolvedCustomColor
      : getPlayerAvatarFrameColor(profile);

  return (
    <div
      className={`relative shrink-0 inline-flex items-center justify-center ${className}`}
      style={{ width: size, height: size }}
    >
      <div
        className="w-full h-full rounded-full overflow-hidden border-[3px] shadow-lg flex items-center justify-center"
        style={{
          borderColor: frameColor,
          boxShadow: `0 4px 12px ${frameColor}66`,
          backgroundColor: profile.customAvatarDataUrl ? '#fff8ee' : preset.bg,
        }}
      >
        {profile.customAvatarDataUrl ? (
          <img
            src={profile.customAvatarDataUrl}
            alt={profile.nickname}
            className="w-full h-full object-cover"
          />
        ) : (
          <PresetAvatarSvg id={preset.id} size={Math.round(size * 0.72)} />
        )}
      </div>

      {showBadge && profile.badgeEmoji && (
        <span
          className="absolute -bottom-1 -right-1 w-6 h-6 rounded-full bg-[#fffaf2] border border-[#d9a87e] flex items-center justify-center shadow"
          aria-hidden="true"
        >
          <BadgeSvg id={profile.badgeEmoji} size={14} />
        </span>
      )}
    </div>
  );
};
