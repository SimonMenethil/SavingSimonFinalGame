import React, { useState } from 'react';
import {
  AlertTriangle,
  Bomb,
  Check,
  Cross,
  Flame,
  Heart,
  Lock,
  Shield,
  Sparkles,
  Star,
  Wrench,
} from 'lucide-react';
import {
  ARMORS_BY_ID,
  SHOP_ARMORS,
  SHOP_ITEMS,
  SHOP_PETS,
  SHOP_WEAPONS,
  ShopWeapon,
} from '../data/weapons';
import {
  ArmorId,
  GameSaveData,
  PetId,
  ShopItemId,
  WeaponId,
} from '../types/game';
import { sfx } from '../utils/audio';
import {
  canPurchaseArmor,
  canPurchaseWeapon,
  getArmorRepairCost,
  isArmorBroken,
} from '../utils/storage';

interface ShopViewProps {
  saveData: GameSaveData;
  onBuyWeapon: (id: WeaponId) => void;
  onEquipWeapon: (id: WeaponId) => void;
  onBuyArmor: (id: ArmorId) => void;
  onEquipArmor: (id: ArmorId) => void;
  onRepairArmor: () => void;
  onBuyItem: (id: ShopItemId) => void;
  onBuyPet: (id: PetId) => void;
  onEquipPet: (id: PetId | null) => void;
}

export const PetSvgIcon: React.FC<{ id: PetId; size?: number }> = ({
  id,
  size = 34,
}) => {
  if (id === 'pet_cat') {
    return (
      <svg width={size} height={size} viewBox="0 0 36 36" fill="none" aria-hidden="true">
        <path d="M25 25 Q33 21 31 12" stroke="#f472b6" strokeWidth="3.2" strokeLinecap="round" />
        <path d="M9 14 L7 5 L15 10 Z" fill="#fbcfe8" stroke="#9d174d" strokeWidth="1.4" strokeLinejoin="round" />
        <path d="M27 14 L29 5 L21 10 Z" fill="#fbcfe8" stroke="#9d174d" strokeWidth="1.4" strokeLinejoin="round" />
        <path d="M10 12 L9 7.5 L13.5 10.5 Z" fill="#fb7185" />
        <path d="M26 12 L27 7.5 L22.5 10.5 Z" fill="#fb7185" />
        <ellipse cx="18" cy="24" rx="8.5" ry="6.5" fill="#fbcfe8" stroke="#9d174d" strokeWidth="1.4" />
        <ellipse cx="18" cy="16" rx="10.5" ry="8.5" fill="#fce7f3" stroke="#9d174d" strokeWidth="1.4" />
        <ellipse cx="11.5" cy="18.2" rx="2.3" ry="1.3" fill="#fb7185" opacity="0.65" />
        <ellipse cx="24.5" cy="18.2" rx="2.3" ry="1.3" fill="#fb7185" opacity="0.65" />
        <ellipse cx="14" cy="15.5" rx="2.1" ry="2.5" fill="#1e1b4b" />
        <ellipse cx="22" cy="15.5" rx="2.1" ry="2.5" fill="#1e1b4b" />
        <circle cx="13.3" cy="14.5" r="0.9" fill="#ffffff" />
        <circle cx="21.3" cy="14.5" r="0.9" fill="#ffffff" />
        <circle cx="18" cy="17.8" r="1.1" fill="#fb7185" />
        <path d="M15.8 19 Q17 20.5 18 19.2 Q19 20.5 20.2 19" stroke="#831843" strokeWidth="1.1" strokeLinecap="round" />
        <circle cx="18" cy="23.5" r="2.2" fill="#fde047" stroke="#b45309" strokeWidth="1" />
      </svg>
    );
  }
  if (id === 'pet_owl') {
    return (
      <svg width={size} height={size} viewBox="0 0 36 36" fill="none" aria-hidden="true">
        <ellipse cx="7.5" cy="20" rx="3.5" ry="6" transform="rotate(18 7.5 20)" fill="#0284c7" stroke="#0c4a6e" strokeWidth="1.3" />
        <ellipse cx="28.5" cy="20" rx="3.5" ry="6" transform="rotate(-18 28.5 20)" fill="#0284c7" stroke="#0c4a6e" strokeWidth="1.3" />
        <path d="M10 11 L7.5 5.5 L14.5 9.5 Z" fill="#38bdf8" stroke="#0c4a6e" strokeWidth="1.3" strokeLinejoin="round" />
        <path d="M26 11 L28.5 5.5 L21.5 9.5 Z" fill="#38bdf8" stroke="#0c4a6e" strokeWidth="1.3" strokeLinejoin="round" />
        <ellipse cx="18" cy="19" rx="10.5" ry="10" fill="#38bdf8" stroke="#0c4a6e" strokeWidth="1.4" />
        <ellipse cx="18" cy="23.5" rx="6.5" ry="4.5" fill="#fffbeb" />
        <circle cx="14" cy="16.5" r="4" fill="#f0f9ff" />
        <circle cx="22" cy="16.5" r="4" fill="#f0f9ff" />
        <ellipse cx="11.2" cy="20" rx="2" ry="1.2" fill="#fb7185" opacity="0.6" />
        <ellipse cx="24.8" cy="20" rx="2" ry="1.2" fill="#fb7185" opacity="0.6" />
        <circle cx="14" cy="16.5" r="2.1" fill="#0f172a" />
        <circle cx="22" cy="16.5" r="2.1" fill="#0f172a" />
        <circle cx="13.3" cy="15.7" r="0.85" fill="#ffffff" />
        <circle cx="21.3" cy="15.7" r="0.85" fill="#ffffff" />
        <path d="M18 21 L15.8 18 L20.2 18 Z" fill="#fbbf24" stroke="#b45309" strokeWidth="0.9" strokeLinejoin="round" />
      </svg>
    );
  }
  return (
    <svg width={size} height={size} viewBox="0 0 36 36" fill="none" aria-hidden="true">
      <path d="M25 25 Q33 23 31 15" stroke="#ea580c" strokeWidth="3.2" strokeLinecap="round" />
      <circle cx="31" cy="14.5" r="2.2" fill="#fde047" />
      <path d="M12 18 Q4 9 6 22 Z" fill="#fdba74" stroke="#9a3412" strokeWidth="1.3" strokeLinejoin="round" />
      <path d="M24 18 Q32 9 30 22 Z" fill="#fdba74" stroke="#9a3412" strokeWidth="1.3" strokeLinejoin="round" />
      <path d="M13 11 Q10 5 8.5 6.5 L11 12.5 Z" fill="#fffbeb" stroke="#b45309" strokeWidth="1.1" />
      <path d="M23 11 Q26 5 27.5 6.5 L25 12.5 Z" fill="#fffbeb" stroke="#b45309" strokeWidth="1.1" />
      <ellipse cx="18" cy="24" rx="8.5" ry="6" fill="#fb923c" stroke="#7c2d12" strokeWidth="1.4" />
      <ellipse cx="18" cy="24.5" rx="4.8" ry="4" fill="#fef3c7" />
      <ellipse cx="18" cy="16.5" rx="10" ry="8.5" fill="#fdba74" stroke="#7c2d12" strokeWidth="1.4" />
      <ellipse cx="11.5" cy="19" rx="2.2" ry="1.3" fill="#f43f5e" opacity="0.55" />
      <ellipse cx="24.5" cy="19" rx="2.2" ry="1.3" fill="#f43f5e" opacity="0.55" />
      <ellipse cx="14.2" cy="16" rx="2.1" ry="2.4" fill="#431407" />
      <ellipse cx="21.8" cy="16" rx="2.1" ry="2.4" fill="#431407" />
      <circle cx="14.2" cy="16.4" r="1" fill="#fef08a" />
      <circle cx="21.8" cy="16.4" r="1" fill="#fef08a" />
      <circle cx="13.5" cy="15" r="0.85" fill="#ffffff" />
      <circle cx="21.1" cy="15" r="0.85" fill="#ffffff" />
      <path d="M16 19.2 Q18 21 20 19.2" stroke="#7c2d12" strokeWidth="1.2" strokeLinecap="round" />
    </svg>
  );
};

export const WeaponSvgIcon: React.FC<{ id: WeaponId; size?: number }> = ({
  id,
  size = 28,
}) => {
  if (id === 'nyan_beam') {
    return (
      <svg width={size} height={size} viewBox="0 0 32 32" fill="none" aria-hidden="true">
        <rect x="2" y="10" width="12" height="2" fill="#ef4444" />
        <rect x="2" y="12" width="12" height="2" fill="#f97316" />
        <rect x="2" y="14" width="12" height="2" fill="#eab308" />
        <rect x="2" y="16" width="12" height="2" fill="#22c55e" />
        <rect x="2" y="18" width="12" height="2" fill="#3b82f6" />
        <rect x="2" y="20" width="12" height="2" fill="#a855f7" />
        <rect x="11" y="9" width="13" height="13" rx="3" fill="#fbcfe8" stroke="#be185d" strokeWidth="1.5" />
        <circle cx="15" cy="13" r="1.1" fill="#ec4899" />
        <circle cx="19" cy="17" r="1.1" fill="#ec4899" />
        <circle cx="24" cy="15" r="5" fill="#9ca3af" stroke="#4b5563" strokeWidth="1.4" />
        <path d="M21 11 L22 7 L25 11 M25 11 L27 7 L28 12" fill="#9ca3af" stroke="#4b5563" strokeWidth="1.2" strokeLinejoin="round" />
        <circle cx="23" cy="15" r="1" fill="#111827" />
        <circle cx="26.5" cy="15" r="1" fill="#111827" />
      </svg>
    );
  }

  if (id === 'laser_rifle') {
    return (
      <svg width={size} height={size} viewBox="0 0 32 32" fill="none" aria-hidden="true">
        <path d="M4 18 L12 18 L14 25 L9 25 L8 20 L4 20 Z" fill="#475569" stroke="#1e293b" strokeWidth="1.3" />
        <rect x="7" y="12" width="19" height="6.5" rx="2" fill="#e2e8f0" stroke="#334155" strokeWidth="1.4" />
        <rect x="12" y="13.5" width="9" height="3.5" rx="1" fill="#ef4444" />
        <line x1="26" y1="15.2" x2="31" y2="15.2" stroke="#fb7185" strokeWidth="2.6" strokeLinecap="round" />
        <circle cx="27" cy="15.2" r="2.2" fill="#fecdd3" />
      </svg>
    );
  }

  if (id === 'shotgun') {
    return (
      <svg width={size} height={size} viewBox="0 0 32 32" fill="none" aria-hidden="true">
        <path d="M3 20 L11 16 L12 21 L5 25 Z" fill="#92400e" stroke="#451a03" strokeWidth="1.3" />
        <rect x="10" y="13" width="19" height="3.6" rx="1.2" fill="#475569" stroke="#1e293b" strokeWidth="1.3" />
        <rect x="14" y="17.2" width="10" height="3.2" rx="1" fill="#b45309" stroke="#451a03" strokeWidth="1.2" />
        <circle cx="29" cy="10" r="1.4" fill="#fbbf24" />
        <circle cx="30" cy="14.5" r="1.5" fill="#f59e0b" />
        <circle cx="29" cy="19" r="1.4" fill="#fbbf24" />
      </svg>
    );
  }

  if (id === 'flamethrower') {
    return (
      <svg width={size} height={size} viewBox="0 0 32 32" fill="none" aria-hidden="true">
        <rect x="3" y="14" width="14" height="7" rx="2" fill="#c2410c" stroke="#7c2d12" strokeWidth="1.4" />
        <rect x="17" y="15.5" width="6" height="4" rx="1" fill="#475569" />
        <path d="M23 17 C26 12, 31 14, 30 18 C30 22, 25 22, 23 17 Z" fill="#f97316" />
        <path d="M24 17.2 C26 14.5, 29 15.5, 28 18 Z" fill="#fde047" />
        <rect x="6" y="9" width="7" height="5" rx="2" fill="#ea580c" stroke="#7c2d12" strokeWidth="1.2" />
      </svg>
    );
  }

  if (id === 'minigun') {
    return (
      <svg width={size} height={size} viewBox="0 0 32 32" fill="none" aria-hidden="true">
        <rect x="4" y="11" width="9" height="10" rx="2" fill="#1e3a8a" stroke="#0f172a" strokeWidth="1.4" />
        <rect x="13" y="11.5" width="16" height="2" rx="1" fill="#94a3b8" stroke="#334155" strokeWidth="1" />
        <rect x="13" y="15" width="16" height="2" rx="1" fill="#cbd5e1" stroke="#334155" strokeWidth="1" />
        <rect x="13" y="18.5" width="16" height="2" rx="1" fill="#94a3b8" stroke="#334155" strokeWidth="1" />
        <rect x="24" y="10.5" width="2.5" height="11" rx="1" fill="#3b82f6" />
        <path d="M6 11 L9 7 L13 7 L13 11" fill="none" stroke="#475569" strokeWidth="1.6" strokeLinecap="round" />
      </svg>
    );
  }

  if (id === 'plasma_cannon') {
    return (
      <svg width={size} height={size} viewBox="0 0 32 32" fill="none" aria-hidden="true">
        <rect x="4" y="12" width="16" height="8" rx="3" fill="#164e63" stroke="#083344" strokeWidth="1.4" />
        <circle cx="24" cy="16" r="5" fill="#22d3ee" stroke="#ecfeff" strokeWidth="1.4" />
        <circle cx="24" cy="16" r="2.2" fill="#ffffff" />
        <rect x="8" y="14" width="8" height="4" rx="1.5" fill="#06b6d4" />
      </svg>
    );
  }

  if (id === 'bazooka') {
    return (
      <svg width={size} height={size} viewBox="0 0 32 32" fill="none" aria-hidden="true">
        <rect x="3" y="12" width="21" height="8" rx="2.5" fill="#065f46" stroke="#064e3b" strokeWidth="1.5" />
        <rect x="6" y="13.5" width="6" height="5" rx="1" fill="#34d399" />
        <rect x="13" y="20" width="3" height="5" rx="1" fill="#78350f" />
        <path d="M24 12.5 L30 16 L24 19.5 Z" fill="#ef4444" stroke="#7f1d1d" strokeWidth="1.2" strokeLinejoin="round" />
        <circle cx="3" cy="16" r="2.2" fill="#f59e0b" />
      </svg>
    );
  }

  if (id === 'crystal_rail') {
    return (
      <svg width={size} height={size} viewBox="0 0 32 32" fill="none" aria-hidden="true">
        <path d="M3 13 L21 11 L24 16 L21 21 L3 19 Z" fill="#581c87" stroke="#3b0764" strokeWidth="1.4" />
        <polygon points="10,16 15,12 20,16 15,20" fill="#e879f9" />
        <line x1="23" y1="16" x2="31" y2="16" stroke="#f0abfc" strokeWidth="3" strokeLinecap="round" />
      </svg>
    );
  }

  if (id === 'frost_blaster') {
    return (
      <svg width={size} height={size} viewBox="0 0 32 32" fill="none" aria-hidden="true">
        <path d="M4 17 L13 17 L14 24 L9 24 L8 19 L4 19 Z" fill="#0369a1" stroke="#0c4a6e" strokeWidth="1.3" />
        <rect x="7" y="11" width="17" height="7" rx="2.5" fill="#bae6fd" stroke="#0284c7" strokeWidth="1.4" />
        <polygon points="24,11 30,14.5 24,18" fill="#38bdf8" />
        <circle cx="15" cy="14.5" r="2" fill="#e0f2fe" />
      </svg>
    );
  }

  if (id === 'saw_launcher') {
    return (
      <svg width={size} height={size} viewBox="0 0 32 32" fill="none" aria-hidden="true">
        <rect x="4" y="13" width="14" height="7" rx="2" fill="#475569" stroke="#1e293b" strokeWidth="1.4" />
        <circle cx="23" cy="16" r="6.5" fill="#cbd5e1" stroke="#334155" strokeWidth="1.5" strokeDasharray="3 2" />
        <circle cx="23" cy="16" r="2.2" fill="#ef4444" />
      </svg>
    );
  }

  if (id === 'tesla_coil') {
    return (
      <svg width={size} height={size} viewBox="0 0 32 32" fill="none" aria-hidden="true">
        <rect x="4" y="13" width="14" height="6.5" rx="2" fill="#78350f" stroke="#451a03" strokeWidth="1.4" />
        <circle cx="21" cy="16" r="4" fill="#fde047" stroke="#ca8a04" strokeWidth="1.4" />
        <path d="M24 12 L29 10 L26 15 L31 15 L25 22" stroke="#facc15" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  }

  if (id === 'void_cannon') {
    return (
      <svg width={size} height={size} viewBox="0 0 32 32" fill="none" aria-hidden="true">
        <rect x="3" y="11.5" width="17" height="9" rx="3" fill="#312e81" stroke="#1e1b4b" strokeWidth="1.5" />
        <circle cx="24" cy="16" r="5.5" fill="#0f172a" stroke="#a855f7" strokeWidth="2" />
        <circle cx="24" cy="16" r="2" fill="#818cf8" />
      </svg>
    );
  }

  return (
    <svg width={size} height={size} viewBox="0 0 32 32" fill="none" aria-hidden="true">
      <ellipse cx="16" cy="23" rx="10" ry="4.5" fill="#78350f" stroke="#451a03" strokeWidth="1.4" />
      <ellipse cx="16" cy="17.5" rx="7.5" ry="3.8" fill="#92400e" stroke="#451a03" strokeWidth="1.4" />
      <path
        d="M11.2 15.2 C12 9, 17 6.5, 19.5 10.2 C21 12.2, 20.5 14.8, 20.2 15.2 Z"
        fill="#78350f"
        stroke="#451a03"
        strokeWidth="1.4"
      />
      <circle cx="14" cy="17.5" r="1.1" fill="#fffbeb" />
      <circle cx="18" cy="17.5" r="1.1" fill="#fffbeb" />
    </svg>
  );
};

export const ShopView: React.FC<ShopViewProps> = ({
  saveData,
  onBuyWeapon,
  onEquipWeapon,
  onBuyArmor,
  onEquipArmor,
  onRepairArmor,
  onBuyItem,
  onBuyPet,
  onEquipPet,
}) => {
  const [tab, setTab] = useState<'weapons' | 'armor' | 'items'>('weapons');

  const broken = isArmorBroken(saveData);
  const repairCost = getArmorRepairCost(saveData);
  const activeArmorMeta = saveData.equippedArmor
    ? ARMORS_BY_ID[saveData.equippedArmor]
    : null;

  const renderWeaponAction = (w: ShopWeapon) => {
    const unlocked = saveData.unlockedWeapons.includes(w.id);
    const equipped = saveData.equippedWeapon === w.id;
    const affordable = canPurchaseWeapon(saveData, w.id);

    if (equipped) {
      return (
        <span className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#e7f5ec] border border-[#8ac49e] text-[#28633e] text-xs font-extrabold shrink-0">
          <Check className="w-3.5 h-3.5" /> Выбрано
        </span>
      );
    }

    if (unlocked) {
      return (
        <button
          type="button"
          onClick={() => {
            onEquipWeapon(w.id);
            sfx.weaponSwitch();
          }}
          className="px-3.5 py-2 rounded-xl bg-[#f2b24c] hover:bg-[#f7be63] border border-[#d69029] border-b-[3px] border-b-[#bc791b] active:translate-y-0.5 text-[#3c241d] text-xs font-extrabold cursor-pointer transition-all shrink-0"
        >
          Выбрать
        </button>
      );
    }

    return (
      <button
        type="button"
        disabled={!affordable}
        onClick={() => {
          onBuyWeapon(w.id);
          sfx.shopBuy();
        }}
        className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border text-xs font-extrabold transition-all shrink-0 ${
          affordable
            ? 'bg-[#f2b24c] hover:bg-[#f7be63] border-[#d69029] border-b-[3px] border-b-[#bc791b] text-[#3c241d] cursor-pointer active:translate-y-0.5'
            : 'bg-[#efe2d2] border-[#d9c1a7] text-[#9b7d70] cursor-not-allowed'
        }`}
      >
        {!affordable && <Lock className="w-3.5 h-3.5" />}
        <span>{w.cost}</span>
        <Star className="w-3.5 h-3.5 fill-current text-[#d97706]" />
      </button>
    );
  };

  return (
    <div className="w-full h-full overflow-y-auto pb-24 px-4 pt-5 bg-[#f7ecde] custom-scroll">
      <div className="max-w-xl mx-auto space-y-4">
        <header className="rounded-3xl bg-[#593334] border-2 border-[#e0be96] p-5 text-[#fffaf2] shadow-[0_5px_0_#d8be9e] flex items-center justify-between gap-4">
          <div className="min-w-0">
            <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[#fde0a6]">
              <Sparkles className="w-3.5 h-3.5" /> Арсенал героини
            </div>
            <h1 className="font-display text-3xl font-bold leading-tight mt-0.5">
              Лавка снаряжения
            </h1>
            <p className="text-xs text-[#f3dfc9] mt-1">
              Покупай пушки с увеличенным запасом выстрелов, броню с ремонтом, бомбы, турели и боевых питомцев!
            </p>
          </div>
          <div className="shrink-0 px-4 py-2.5 rounded-2xl bg-[#fffaf2] border-2 border-[#e6be83] text-center shadow">
            <div className="flex items-center justify-center gap-1 text-xl font-extrabold text-[#b86d10] font-tabular">
              <Star className="w-5 h-5 fill-[#f59e0b] text-[#d97706]" />
              <span>{saveData.starCoins}</span>
            </div>
            <p className="text-[11px] font-bold text-[#7d5d51]">Звёзд</p>
          </div>
        </header>

        {/* Broken Armor Urgent Banner */}
        {activeArmorMeta && saveData.armorDurability < saveData.armorMaxDurability && (
          <div
            data-testid="shop-repair-banner"
            className={`rounded-2xl border-2 p-3.5 flex items-center justify-between gap-3 ${
              broken
                ? 'bg-[#ffe9ec] border-[#e15364]'
                : 'bg-[#fff4df] border-[#dfa560]'
            }`}
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <div
                className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                  broken ? 'bg-[#e15364] text-white' : 'bg-[#f2b24c] text-[#3c241d]'
                }`}
              >
                {broken ? <AlertTriangle className="w-5 h-5" /> : <Wrench className="w-5 h-5" />}
              </div>
              <div className="min-w-0">
                <p className="text-xs font-extrabold text-[#3c241d]">
                  {broken
                    ? `Броня сломана (${activeArmorMeta.name})!`
                    : `${activeArmorMeta.name}: ${saveData.armorDurability}/${saveData.armorMaxDurability}`}
                </p>
                <p className="text-[11px] text-[#6d4f43]">
                  {broken
                    ? 'Сломанная броня не защищает в бою, пока её не починить!'
                    : 'Можно восстановить прочность брони перед боем.'}
                </p>
              </div>
            </div>
            <button
              type="button"
              data-testid="shop-repair-armor"
              disabled={saveData.starCoins < repairCost}
              onClick={() => {
                onRepairArmor();
                sfx.armorRepair();
              }}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border text-xs font-extrabold shrink-0 ${
                saveData.starCoins >= repairCost
                  ? 'bg-[#2f6e44] hover:bg-[#255936] border-[#1f4a2d] text-white cursor-pointer'
                  : 'bg-[#efe2d2] border-[#d9c1a7] text-[#9b7d70] cursor-not-allowed'
              }`}
            >
              <Wrench className="w-3.5 h-3.5" />
              <span>Ремонт · {repairCost}</span>
              <Star className="w-3.5 h-3.5 fill-current text-[#fde047]" />
            </button>
          </div>
        )}

        {/* Shop Category Tabs */}
        <div className="grid grid-cols-3 gap-1.5 p-1.5 rounded-2xl bg-[#ead7c2] border border-[#d8be9e]">
          <button
            type="button"
            data-testid="shop-tab-weapons"
            onClick={() => setTab('weapons')}
            className={`py-2 px-2 rounded-xl text-xs font-extrabold cursor-pointer transition-colors ${
              tab === 'weapons'
                ? 'bg-[#fffaf2] text-[#3c241d] shadow-sm'
                : 'text-[#6e4e40] hover:text-[#3c241d]'
            }`}
          >
            Оружие ({SHOP_WEAPONS.length})
          </button>
          <button
            type="button"
            data-testid="shop-tab-armor"
            onClick={() => setTab('armor')}
            className={`py-2 px-2 rounded-xl text-xs font-extrabold cursor-pointer transition-colors relative ${
              tab === 'armor'
                ? 'bg-[#fffaf2] text-[#3c241d] shadow-sm'
                : 'text-[#6e4e40] hover:text-[#3c241d]'
            }`}
          >
            Броня и ремонт
            {broken && (
              <span className="ml-1 inline-block w-2 h-2 rounded-full bg-[#e15364]" />
            )}
          </button>
          <button
            type="button"
            data-testid="shop-tab-items"
            onClick={() => setTab('items')}
            className={`py-2 px-2 rounded-xl text-xs font-extrabold cursor-pointer transition-colors ${
              tab === 'items'
                ? 'bg-[#fffaf2] text-[#3c241d] shadow-sm'
                : 'text-[#6e4e40] hover:text-[#3c241d]'
            }`}
          >
            Бомбы и питомцы
          </button>
        </div>

        {/* Weapons Tab */}
        {tab === 'weapons' && (
          <div className="space-y-3">
            {SHOP_WEAPONS.map((w) => {
              const unlocked = saveData.unlockedWeapons.includes(w.id);
              const equipped = saveData.equippedWeapon === w.id;
              const badgeText =
                w.mode === 'unlimited'
                  ? 'Бесконечно'
                  : w.mode === 'shots'
                  ? `${w.amount} выстр. за бой`
                  : `${w.amount} сек. за бой`;

              return (
                <div
                  key={w.id}
                  data-testid={`shop-weapon-${w.id}`}
                  className={`rounded-3xl border-2 p-4 flex items-center justify-between gap-3 shadow-[0_3px_0_#e6ceb6] transition-colors ${
                    equipped
                      ? 'bg-[#fff6e5] border-[#df9f46]'
                      : unlocked
                      ? 'bg-[#fffaf2] border-[#e3cbb3]'
                      : 'bg-[#fcf4ea] border-[#e5d2be]'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-14 h-14 rounded-2xl border border-[#e3cbb3] flex items-center justify-center shrink-0 bg-[#f9efe1]">
                      <WeaponSvgIcon id={w.id} size={34} />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h2 className="text-sm font-extrabold text-[#3c241d]">
                          {w.name}
                        </h2>
                        <span className="px-2 py-0.5 rounded-lg bg-[#f3e3ce] text-[10px] font-bold text-[#8a4d19]">
                          {badgeText}
                        </span>
                      </div>
                      <p className="text-xs text-[#6f5043] mt-1 leading-snug">
                        {w.description}
                      </p>
                    </div>
                  </div>
                  {renderWeaponAction(w)}
                </div>
              );
            })}
          </div>
        )}

        {/* Armor & Repair Tab */}
        {tab === 'armor' && (
          <div className="space-y-3">
            {SHOP_ARMORS.map((a) => {
              const unlocked = (saveData.unlockedArmors ?? []).includes(a.id);
              const equipped = saveData.equippedArmor === a.id;
              const affordable = canPurchaseArmor(saveData, a.id);
              const savedDur = saveData.armorDurabilityById?.[a.id] ?? a.maxDurability;
              const isThisBroken = unlocked && savedDur <= 0;

              return (
                <div
                  key={a.id}
                  data-testid={`shop-armor-${a.id}`}
                  className={`rounded-3xl border-2 p-4 flex items-center justify-between gap-3 shadow-[0_3px_0_#e6ceb6] ${
                    equipped
                      ? isThisBroken
                        ? 'bg-[#fff0f2] border-[#e15364]'
                        : 'bg-[#fff6e5] border-[#df9f46]'
                      : 'bg-[#fffaf2] border-[#e3cbb3]'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className="w-14 h-14 rounded-2xl border border-[#e3cbb3] flex items-center justify-center shrink-0"
                      style={{ backgroundColor: `${a.accentColor}22` }}
                    >
                      <Shield className="w-7 h-7" style={{ color: a.accentColor }} />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h2 className="text-sm font-extrabold text-[#3c241d]">
                          {a.name}
                        </h2>
                        <span className="px-2 py-0.5 rounded-lg bg-[#f3e3ce] text-[10px] font-bold text-[#8a4d19]">
                          {unlocked
                            ? isThisBroken
                              ? 'СЛОМАНА (0/' + a.maxDurability + ')'
                              : `${savedDur}/${a.maxDurability} прочности`
                            : `${a.maxDurability} щит-ударов`}
                        </span>
                      </div>
                      <p className="text-xs text-[#6f5043] mt-1 leading-snug">
                        {a.description}
                      </p>
                    </div>
                  </div>

                  {equipped ? (
                    isThisBroken ? (
                      <button
                        type="button"
                        disabled={saveData.starCoins < a.repairCost}
                        onClick={() => {
                          onRepairArmor();
                          sfx.armorRepair();
                        }}
                        className={`inline-flex items-center gap-1 px-3 py-2 rounded-xl text-xs font-extrabold shrink-0 ${
                          saveData.starCoins >= a.repairCost
                            ? 'bg-[#2f6e44] text-white cursor-pointer'
                            : 'bg-[#efe2d2] text-[#9b7d70] cursor-not-allowed'
                        }`}
                      >
                        <Wrench className="w-3.5 h-3.5" /> {a.repairCost}★
                      </button>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#e7f5ec] border border-[#8ac49e] text-[#28633e] text-xs font-extrabold shrink-0">
                        <Check className="w-3.5 h-3.5" /> Надето
                      </span>
                    )
                  ) : unlocked ? (
                    <button
                      type="button"
                      onClick={() => {
                        onEquipArmor(a.id);
                        sfx.weaponSwitch();
                      }}
                      className="px-3.5 py-2 rounded-xl bg-[#f2b24c] hover:bg-[#f7be63] border border-[#d69029] border-b-[3px] border-b-[#bc791b] text-[#3c241d] text-xs font-extrabold cursor-pointer shrink-0"
                    >
                      Надеть
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={!affordable}
                      onClick={() => {
                        onBuyArmor(a.id);
                        sfx.shopBuy();
                      }}
                      className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border text-xs font-extrabold shrink-0 ${
                        affordable
                          ? 'bg-[#f2b24c] hover:bg-[#f7be63] border-[#d69029] border-b-[3px] border-b-[#bc791b] text-[#3c241d] cursor-pointer'
                          : 'bg-[#efe2d2] border-[#d9c1a7] text-[#9b7d70] cursor-not-allowed'
                      }`}
                    >
                      {!affordable && <Lock className="w-3.5 h-3.5" />}
                      <span>{a.cost}</span>
                      <Star className="w-3.5 h-3.5 fill-current text-[#d97706]" />
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* Consumables & Companion Pets Tab */}
        {tab === 'items' && (
          <div className="space-y-4">
            <div className="space-y-2.5">
              <h2 className="text-xs uppercase tracking-wider font-extrabold text-[#7d5d51] px-1">
                Тактические предметы в бой
              </h2>
              {SHOP_ITEMS.map((item) => {
                const count = saveData.inventory?.[item.id] ?? 0;
                const full = count >= item.maxStack;
                const affordable = !full && saveData.starCoins >= item.cost;

                return (
                  <div
                    key={item.id}
                    data-testid={`shop-item-${item.id}`}
                    className="rounded-3xl border-2 border-[#e3cbb3] bg-[#fffaf2] p-4 flex items-center justify-between gap-3 shadow-[0_3px_0_#e6ceb6]"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className="w-12 h-12 rounded-2xl border border-[#e3cbb3] flex items-center justify-center shrink-0"
                        style={{ backgroundColor: `${item.accentColor}20` }}
                      >
                        {item.id === 'bomb' ? (
                          <Bomb className="w-6 h-6 text-[#dc2626]" />
                        ) : item.id === 'medkit' ? (
                          <Cross className="w-6 h-6 text-[#16a34a]" />
                        ) : (
                          <Flame className="w-6 h-6 text-[#2563eb]" />
                        )}
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h3 className="text-sm font-extrabold text-[#3c241d]">
                            {item.name}
                          </h3>
                          <span className="px-2 py-0.5 rounded-lg bg-[#f3e3ce] text-[10px] font-extrabold text-[#8a4d19] font-tabular">
                            В сумке: {count}/{item.maxStack}
                          </span>
                        </div>
                        <p className="text-xs text-[#6f5043] mt-0.5 leading-snug">
                          {item.description}
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={!affordable}
                      onClick={() => {
                        onBuyItem(item.id);
                        sfx.shopBuy();
                      }}
                      className={`inline-flex items-center gap-1 px-3 py-2 rounded-xl border text-xs font-extrabold shrink-0 ${
                        affordable
                          ? 'bg-[#f2b24c] hover:bg-[#f7be63] border-[#d69029] border-b-[3px] border-b-[#bc791b] text-[#3c241d] cursor-pointer'
                          : 'bg-[#efe2d2] border-[#d9c1a7] text-[#9b7d70] cursor-not-allowed'
                      }`}
                    >
                      {full ? (
                        <span>Макс</span>
                      ) : (
                        <>
                          <span>+{item.cost}</span>
                          <Star className="w-3.5 h-3.5 fill-current text-[#d97706]" />
                        </>
                      )}
                    </button>
                  </div>
                );
              })}
            </div>

            <div className="space-y-2.5 pt-2">
              <h2 className="text-xs uppercase tracking-wider font-extrabold text-[#7d5d51] px-1">
                Боевые питомцы-помощники
              </h2>
              {SHOP_PETS.map((pet) => {
                const unlocked = (saveData.unlockedPets ?? []).includes(pet.id);
                const equipped = saveData.equippedPet === pet.id;
                const affordable = !unlocked && saveData.starCoins >= pet.cost;

                return (
                  <div
                    key={pet.id}
                    data-testid={`shop-pet-${pet.id}`}
                    className={`rounded-3xl border-2 p-4 flex items-center justify-between gap-3 shadow-[0_3px_0_#e6ceb6] ${
                      equipped ? 'bg-[#fff6e5] border-[#df9f46]' : 'bg-[#fffaf2] border-[#e3cbb3]'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className="w-12 h-12 rounded-2xl border border-[#e3cbb3] flex items-center justify-center shrink-0"
                        style={{ backgroundColor: `${pet.accentColor}25` }}
                      >
                        <PetSvgIcon id={pet.id} size={36} />
                      </div>
                      <div className="min-w-0">
                        <h3 className="text-sm font-extrabold text-[#3c241d]">
                          {pet.name}
                        </h3>
                        <p className="text-xs text-[#6f5043] mt-0.5 leading-snug">
                          {pet.description}
                        </p>
                      </div>
                    </div>

                    {equipped ? (
                      <button
                        type="button"
                        onClick={() => onEquipPet(null)}
                        className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-[#e7f5ec] border border-[#8ac49e] text-[#28633e] text-xs font-extrabold cursor-pointer shrink-0"
                      >
                        <Check className="w-3.5 h-3.5" /> В бою
                      </button>
                    ) : unlocked ? (
                      <button
                        type="button"
                        onClick={() => {
                          onEquipPet(pet.id);
                          sfx.weaponSwitch();
                        }}
                        className="px-3.5 py-2 rounded-xl bg-[#f2b24c] hover:bg-[#f7be63] border border-[#d69029] border-b-[3px] border-b-[#bc791b] text-[#3c241d] text-xs font-extrabold cursor-pointer shrink-0"
                      >
                        Взять
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={!affordable}
                        onClick={() => {
                          onBuyPet(pet.id);
                          sfx.shopBuy();
                        }}
                        className={`inline-flex items-center gap-1 px-3.5 py-2 rounded-xl border text-xs font-extrabold shrink-0 ${
                          affordable
                            ? 'bg-[#f2b24c] hover:bg-[#f7be63] border-[#d69029] border-b-[3px] border-b-[#bc791b] text-[#3c241d] cursor-pointer'
                            : 'bg-[#efe2d2] border-[#d9c1a7] text-[#9b7d70] cursor-not-allowed'
                        }`}
                      >
                        {!affordable && <Lock className="w-3.5 h-3.5" />}
                        <span>{pet.cost}</span>
                        <Star className="w-3.5 h-3.5 fill-current text-[#d97706]" />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
