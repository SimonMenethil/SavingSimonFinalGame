import React, { useState } from 'react';
import { CHARACTERS } from '../data/characters';
import { CharacterId } from '../types/game';

interface CharacterAvatarProps {
  charId: CharacterId;
  size?: number;
  className?: string;
}

export const CharacterAvatar: React.FC<CharacterAvatarProps> = ({
  charId,
  size = 56,
  className = '',
}) => {
  const info = CHARACTERS[charId];
  const [imgSrcIdx, setImgSrcIdx] = useState(0);
  const imgFailed = imgSrcIdx >= 2;
  const imgSrc = imgSrcIdx === 0 ? `./img/${info.imageFile}` : `./pic/${info.imageFile}`;

  return (
    <div
      className={`relative shrink-0 rounded-full overflow-hidden border-2 flex items-center justify-center ${className}`}
      style={{
        width: size,
        height: size,
        borderColor: info.accentColor,
        backgroundColor: info.bgColor,
      }}
    >
      {!imgFailed ? (
        <img
          src={imgSrc}
          alt={info.name}
          referrerPolicy="no-referrer"
          onError={() => setImgSrcIdx((prev) => prev + 1)}
          className="w-full h-full object-cover"
        />
      ) : (
        <svg
          viewBox="0 0 100 100"
          className="w-full h-full"
          aria-label={info.name}
        >
          <rect width="100" height="100" fill={info.bgColor} />
          <circle cx="50" cy="44" r="34" fill={info.accentColor} opacity="0.22" />
          {/* Shoulders */}
          <ellipse cx="50" cy="92" rx="34" ry="22" fill={info.accentColor} />
          {/* Head */}
          <circle
            cx="50"
            cy="46"
            r={charId === 'boss_mouse' ? 24 : 22}
            fill={info.skinColor}
          />
          {/* Hair */}
          <path
            d="M27 45 C27 21, 73 21, 73 45 C65 34, 35 34, 27 45 Z"
            fill={info.hairColor}
          />
          {/* Eyes */}
          {charId === 'simon' ? (
            <>
              <path
                d="M36 47 Q41 42 46 47"
                stroke="#0f172a"
                strokeWidth="3"
                fill="none"
                strokeLinecap="round"
              />
              <path
                d="M54 47 Q59 42 64 47"
                stroke="#0f172a"
                strokeWidth="3"
                fill="none"
                strokeLinecap="round"
              />
            </>
          ) : (
            <>
              <circle cx="41" cy="46" r="3" fill="#0f172a" />
              <circle cx="59" cy="46" r="3" fill="#0f172a" />
            </>
          )}
          {/* Mouth */}
          {info.role === 'enemy' ? (
            <path
              d="M42 58 Q50 53 58 58"
              stroke="#7c2d12"
              strokeWidth="2.5"
              fill="none"
              strokeLinecap="round"
            />
          ) : (
            <path
              d="M42 56 Q50 63 58 56"
              stroke="#7c2d12"
              strokeWidth="2.5"
              fill="none"
              strokeLinecap="round"
            />
          )}
          {/* Name plate */}
          <rect x="0" y="75" width="100" height="25" fill="rgba(15,23,42,0.82)" />
          <text
            x="50"
            y="89"
            textAnchor="middle"
            fill="#f8fafc"
            fontSize="12"
            fontWeight="700"
            fontFamily="Manrope, sans-serif"
          >
            {info.name.slice(0, 9)}
          </text>
        </svg>
      )}
    </div>
  );
};
