import {
  ACTION_LEVEL_IDS,
  ARMORS_BY_ID,
  ITEMS_BY_ID,
  PETS_BY_ID,
  WEAPON_ENABLED_LEVEL_IDS,
  WEAPONS_BY_ID,
} from '../data/weapons';
import {
  ArmorId,
  BadgeIconId,
  ControlMode,
  FrameStyleId,
  GameSaveData,
  PetId,
  PlayerProfile,
  ShopItemId,
  WeaponId,
} from '../types/game';

export const STORAGE_KEY = 'simon_rescue_quest_save_v1';
export const ACTION_LOSS_HINT_THRESHOLD = 3;

export const PRESET_AVATARS = [
  { id: 'crown_girl', label: 'Принцесса', bg: '#b86b8d' },
  { id: 'fox_spirit', label: 'Лисичка', bg: '#d97b2c' },
  { id: 'moon_cat', label: 'Лунная кошка', bg: '#8a6b9e' },
  { id: 'star_knight', label: 'Рыцарь света', bg: '#4e8a66' },
  { id: 'rose_mage', label: 'Алая чародейка', bg: '#cf536a' },
  { id: 'dragon_heart', label: 'Хранительница', bg: '#d96b38' },
  { id: 'strawberry_bunny', label: 'Клубничный зайка', bg: '#e17093' },
  { id: 'sun_shiba', label: 'Солнечный сиба', bg: '#d48b35' },
  { id: 'mint_owl', label: 'Мятная совушка', bg: '#3f8a7d' },
  { id: 'berry_panda', label: 'Ягодная панда', bg: '#7a599c' },
];

export const FRAME_STYLES: Record<
  FrameStyleId,
  { name: string; border: string; glow: string; ringHex: string }
> = {
  gold: {
    name: 'Золото короны',
    border: 'border-amber-400',
    glow: 'shadow-amber-500/40',
    ringHex: '#fbbf24',
  },
  royal: {
    name: 'Аметист',
    border: 'border-rose-300',
    glow: 'shadow-rose-400/40',
    ringHex: '#fda4af',
  },
  emerald: {
    name: 'Шалфей леса',
    border: 'border-emerald-300',
    glow: 'shadow-emerald-400/40',
    ringHex: '#6ee7b7',
  },
  crimson: {
    name: 'Пламя сердца',
    border: 'border-rose-400',
    glow: 'shadow-rose-500/40',
    ringHex: '#fb7185',
  },
  starlight: {
    name: 'Персиковый свет',
    border: 'border-orange-300',
    glow: 'shadow-orange-400/40',
    ringHex: '#fdba74',
  },
  obsidian: {
    name: 'Жемчуг',
    border: 'border-amber-100',
    glow: 'shadow-amber-200/30',
    ringHex: '#fef3c7',
  },
};

export const CARD_COLORS = [
  { id: '#593334', name: 'Тёплое какао' },
  { id: '#733b45', name: 'Чайная роза' },
  { id: '#6e492c', name: 'Карамельный мёд' },
  { id: '#3f5946', name: 'Тёплый шалфей' },
  { id: '#5e3c4d', name: 'Сливовый джем' },
  { id: '#394f63', name: 'Черничный вечер' },
  { id: '#7a4533', name: 'Печёное яблоко' },
  { id: '#4d413b', name: 'Тёмный трюфель' },
];

export const BADGE_ICON_IDS: BadgeIconId[] = [
  'heart',
  'lightning',
  'flame',
  'sparkles',
  'shield',
  'sword',
  'blossom',
  'trophy',
  'crown',
  'star',
  'gem',
  'moon',
];

export const PLAYER_TITLES = [
  'Спасительница Симона',
  'Искательница рун',
  'Покорительница башен',
  'Гроза Мыши',
  'Королева арены',
  'Хранительница сердца',
  'Звёздная всадница',
  'Владелица базуки',
  'Победительница Поляны',
  'Любимая героиня Симона',
];

export function createDefaultSaveData(): GameSaveData {
  return {
    introCompleted: false,
    profileOnboarded: false,
    tutorialCompleted: false,
    unlockedLevel: 1,
    simonRescued: false,
    muted: false,
    starCoins: 0,
    unlockedWeapons: ['poop_basic'],
    equippedWeapon: 'poop_basic',
    unlockedArmors: [],
    equippedArmor: null,
    armorDurability: 0,
    armorMaxDurability: 0,
    armorDurabilityById: {},
    unlockedPets: [],
    equippedPet: null,
    inventory: {
      bomb: 0,
      medkit: 0,
      turret: 0,
    },
    actionFailCounts: {},
    weaponSwitchHintSeen: false,
    controlMode: 'joystick',
    profile: {
      nickname: 'Героиня',
      avatarId: 'crown_girl',
      customAvatarDataUrl: null,
      frameStyle: 'gold',
      cardColor: '#593334',
      badgeEmoji: 'heart',
      title: 'Спасительница Симона',
    },
    levels: {},
    stats: {
      totalWins: 0,
      totalLosses: 0,
      totalPlayTimeSec: 0,
      currentStreak: 0,
      bestStreak: 0,
    },
  };
}

export function loadSaveData(): GameSaveData {
  const fallback = createDefaultSaveData();
  if (typeof window === 'undefined' || !window.localStorage) {
    return fallback;
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<GameSaveData>;
    const mergedProfile = {
      ...fallback.profile,
      ...(parsed.profile ?? {}),
    };
    const validCardColors = new Set(CARD_COLORS.map((c) => c.id));
    if (!validCardColors.has(mergedProfile.cardColor)) {
      mergedProfile.cardColor = fallback.profile.cardColor;
    }
    const validWeapons = new Set(Object.keys(WEAPONS_BY_ID));
    const filteredSavedWeapons = Array.isArray(parsed.unlockedWeapons)
      ? (parsed.unlockedWeapons.filter((id) => validWeapons.has(id)) as WeaponId[])
      : [];
    const unlockedWeapons =
      filteredSavedWeapons.length > 0
        ? (Array.from(new Set(['poop_basic', ...filteredSavedWeapons])) as WeaponId[])
        : fallback.unlockedWeapons;
    const equippedWeapon: WeaponId =
      parsed.equippedWeapon && unlockedWeapons.includes(parsed.equippedWeapon)
        ? parsed.equippedWeapon
        : 'poop_basic';

    const validArmors = new Set(Object.keys(ARMORS_BY_ID));
    const unlockedArmors = Array.isArray(parsed.unlockedArmors)
      ? (Array.from(
          new Set(parsed.unlockedArmors.filter((id) => validArmors.has(id)))
        ) as ArmorId[])
      : [];
    const equippedArmor: ArmorId | null =
      parsed.equippedArmor && unlockedArmors.includes(parsed.equippedArmor)
        ? parsed.equippedArmor
        : null;
    const armorMeta = equippedArmor ? ARMORS_BY_ID[equippedArmor] : null;
    const armorMaxDurability = armorMeta ? armorMeta.maxDurability : 0;
    const armorDurability = armorMeta
      ? Math.max(0, Math.min(armorMaxDurability, parsed.armorDurability ?? armorMaxDurability))
      : 0;

    const validPets = new Set(Object.keys(PETS_BY_ID));
    const unlockedPets = Array.isArray(parsed.unlockedPets)
      ? (Array.from(new Set(parsed.unlockedPets.filter((id) => validPets.has(id)))) as PetId[])
      : [];
    const equippedPet: PetId | null =
      parsed.equippedPet && unlockedPets.includes(parsed.equippedPet)
        ? parsed.equippedPet
        : null;

    const controlMode: ControlMode =
      parsed.controlMode === 'dpad' || parsed.controlMode === 'touch'
        ? parsed.controlMode
        : 'joystick';

    return {
      ...fallback,
      ...parsed,
      tutorialCompleted: parsed.tutorialCompleted ?? Boolean(parsed.profileOnboarded),
      unlockedLevel: Math.max(1, Math.min(20, parsed.unlockedLevel ?? 1)),
      starCoins: Math.max(0, parsed.starCoins ?? 0),
      unlockedWeapons,
      equippedWeapon,
      unlockedArmors,
      equippedArmor,
      armorDurability,
      armorMaxDurability,
      armorDurabilityById: parsed.armorDurabilityById ?? {},
      unlockedPets,
      equippedPet,
      inventory: {
        bomb: Math.max(0, parsed.inventory?.bomb ?? 0),
        medkit: Math.max(0, parsed.inventory?.medkit ?? 0),
        turret: Math.max(0, parsed.inventory?.turret ?? 0),
      },
      actionFailCounts: parsed.actionFailCounts ?? {},
      weaponSwitchHintSeen: Boolean(parsed.weaponSwitchHintSeen),
      controlMode,
      profile: mergedProfile,
      levels: parsed.levels ?? {},
      stats: {
        ...fallback.stats,
        ...(parsed.stats ?? {}),
      },
    };
  } catch {
    return fallback;
  }
}

export function persistSaveData(data: GameSaveData): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Ignore storage quota errors cleanly
  }
}

export function isBossLevelId(levelId: number): boolean {
  return levelId === 10 || levelId === 15 || levelId === 20;
}

export function isActionLevelId(levelId: number): boolean {
  return ACTION_LEVEL_IDS.includes(levelId);
}

export function isWeaponEnabledLevelId(levelId: number): boolean {
  return WEAPON_ENABLED_LEVEL_IDS.includes(levelId);
}

export function shouldRecommendShop(
  data: Pick<GameSaveData, 'actionFailCounts' | 'levels'>,
  levelId: number
): boolean {
  if (!isActionLevelId(levelId)) return false;
  if (data.levels[levelId]?.completed) return false;
  return (data.actionFailCounts?.[levelId] ?? 0) >= ACTION_LOSS_HINT_THRESHOLD;
}

export function hasAnyShopRecommendation(
  data: Pick<GameSaveData, 'actionFailCounts' | 'levels' | 'unlockedLevel'>
): boolean {
  if (shouldRecommendShop(data, data.unlockedLevel)) return true;
  return Object.entries(data.actionFailCounts ?? {}).some(([lvlStr, fails]) => {
    const lvlId = Number(lvlStr);
    return (
      isActionLevelId(lvlId) &&
      !data.levels[lvlId]?.completed &&
      fails >= ACTION_LOSS_HINT_THRESHOLD
    );
  });
}

export function recommendedShopUsesWeapons(
  data: Pick<GameSaveData, 'actionFailCounts' | 'levels' | 'unlockedLevel'>
): boolean {
  if (shouldRecommendShop(data, data.unlockedLevel)) {
    return isWeaponEnabledLevelId(data.unlockedLevel);
  }
  const matchingEntry = Object.entries(data.actionFailCounts ?? {}).find(([lvlStr, fails]) => {
    const lvlId = Number(lvlStr);
    return (
      isActionLevelId(lvlId) &&
      !data.levels[lvlId]?.completed &&
      fails >= ACTION_LOSS_HINT_THRESHOLD
    );
  });
  return matchingEntry ? isWeaponEnabledLevelId(Number(matchingEntry[0])) : false;
}

export const FIVE_HEART_LEVEL_IDS = new Set<number>([6, 7, 10, 15, 16, 17, 19, 20]);

export function getLevelMaxHearts(levelId: number): number {
  return FIVE_HEART_LEVEL_IDS.has(levelId) ? 5 : 3;
}

export function applyLevelWin(
  data: GameSaveData,
  levelId: number,
  score: number,
  durationSec = 0
): GameSaveData {
  const prev = data.levels[levelId];
  const nextUnlocked = Math.min(20, Math.max(data.unlockedLevel, levelId + 1));
  const nextStreak = (data.stats?.currentStreak ?? 0) + 1;
  const winStarReward = isBossLevelId(levelId) ? 20 : 8;
  const bestTimeSec =
    durationSec > 0
      ? prev?.bestTimeSec
        ? Math.min(prev.bestTimeSec, Math.round(durationSec))
        : Math.round(durationSec)
      : prev?.bestTimeSec;

  const updated: GameSaveData = {
    ...data,
    unlockedLevel: nextUnlocked,
    simonRescued: data.simonRescued || levelId === 20,
    starCoins: (data.starCoins ?? 0) + winStarReward,
    levels: {
      ...data.levels,
      [levelId]: {
        completed: true,
        bestScore: Math.max(prev?.bestScore ?? 0, Math.round(score)),
        stars: getLevelMaxHearts(levelId),
        attempts: (prev?.attempts ?? 0) + 1,
        bestTimeSec,
      },
    },
    stats: {
      totalWins: (data.stats?.totalWins ?? 0) + 1,
      totalLosses: data.stats?.totalLosses ?? 0,
      totalPlayTimeSec:
        (data.stats?.totalPlayTimeSec ?? 0) + Math.max(0, Math.round(durationSec)),
      currentStreak: nextStreak,
      bestStreak: Math.max(data.stats?.bestStreak ?? 0, nextStreak),
    },
  };
  return updated;
}

export function applyLevelAttempt(
  data: GameSaveData,
  levelId: number,
  score: number,
  durationSec = 0
): GameSaveData {
  const prev = data.levels[levelId];
  const prevFails = data.actionFailCounts?.[levelId] ?? 0;
  return {
    ...data,
    actionFailCounts: {
      ...(data.actionFailCounts ?? {}),
      [levelId]: prevFails + 1,
    },
    levels: {
      ...data.levels,
      [levelId]: {
        completed: prev?.completed ?? false,
        bestScore: Math.max(prev?.bestScore ?? 0, Math.round(score)),
        stars: prev?.stars ?? 0,
        attempts: (prev?.attempts ?? 0) + 1,
        bestTimeSec: prev?.bestTimeSec,
      },
    },
    stats: {
      totalWins: data.stats?.totalWins ?? 0,
      totalLosses: (data.stats?.totalLosses ?? 0) + 1,
      totalPlayTimeSec:
        (data.stats?.totalPlayTimeSec ?? 0) + Math.max(0, Math.round(durationSec)),
      currentStreak: 0,
      bestStreak: data.stats?.bestStreak ?? 0,
    },
  };
}

export function addStarCoins(data: GameSaveData, amount: number): GameSaveData {
  if (amount <= 0) return data;
  return {
    ...data,
    starCoins: Math.max(0, (data.starCoins ?? 0) + amount),
  };
}

export function canPurchaseWeapon(
  data: GameSaveData,
  weaponId: WeaponId
): boolean {
  const weapon = WEAPONS_BY_ID[weaponId];
  if (!weapon) return false;
  if (data.unlockedWeapons.includes(weaponId)) return false;
  return (data.starCoins ?? 0) >= weapon.cost;
}

export function purchaseWeapon(
  data: GameSaveData,
  weaponId: WeaponId
): GameSaveData {
  if (!canPurchaseWeapon(data, weaponId)) return data;
  const weapon = WEAPONS_BY_ID[weaponId];
  return {
    ...data,
    starCoins: (data.starCoins ?? 0) - weapon.cost,
    unlockedWeapons: [...data.unlockedWeapons, weaponId],
    equippedWeapon: weaponId,
  };
}

export function equipWeapon(
  data: GameSaveData,
  weaponId: WeaponId
): GameSaveData {
  if (!data.unlockedWeapons.includes(weaponId)) return data;
  return {
    ...data,
    equippedWeapon: weaponId,
  };
}

// === ARMOR SYSTEM (PERSISTS BROKEN STATE UNTIL REPAIRED IN SHOP) ===

export function isArmorBroken(
  data: Pick<GameSaveData, 'equippedArmor' | 'armorDurability'>
): boolean {
  return data.equippedArmor !== null && data.armorDurability <= 0;
}

export function canPurchaseArmor(data: GameSaveData, armorId: ArmorId): boolean {
  const armor = ARMORS_BY_ID[armorId];
  if (!armor) return false;
  if (data.unlockedArmors?.includes(armorId)) return false;
  return (data.starCoins ?? 0) >= armor.cost;
}

export function purchaseArmor(data: GameSaveData, armorId: ArmorId): GameSaveData {
  if (!canPurchaseArmor(data, armorId)) return data;
  const armor = ARMORS_BY_ID[armorId];
  return {
    ...data,
    starCoins: (data.starCoins ?? 0) - armor.cost,
    unlockedArmors: [...(data.unlockedArmors ?? []), armorId],
    equippedArmor: armorId,
    armorDurability: armor.maxDurability,
    armorMaxDurability: armor.maxDurability,
    armorDurabilityById: {
      ...(data.armorDurabilityById ?? {}),
      [armorId]: armor.maxDurability,
    },
  };
}

export function equipArmor(data: GameSaveData, armorId: ArmorId): GameSaveData {
  if (!(data.unlockedArmors ?? []).includes(armorId)) return data;
  const armor = ARMORS_BY_ID[armorId];
  const savedDur = data.armorDurabilityById?.[armorId] ?? armor.maxDurability;
  const clamped = Math.max(0, Math.min(armor.maxDurability, savedDur));
  return {
    ...data,
    equippedArmor: armorId,
    armorDurability: clamped,
    armorMaxDurability: armor.maxDurability,
  };
}

export function applyArmorDamage(data: GameSaveData, amount = 1): GameSaveData {
  if (!data.equippedArmor || data.armorDurability <= 0) return data;
  const nextDur = Math.max(0, data.armorDurability - amount);
  return {
    ...data,
    armorDurability: nextDur,
    armorDurabilityById: {
      ...(data.armorDurabilityById ?? {}),
      [data.equippedArmor]: nextDur,
    },
  };
}

export function getArmorRepairCost(
  data: Pick<GameSaveData, 'equippedArmor' | 'armorDurability' | 'armorMaxDurability'>
): number {
  if (!data.equippedArmor) return 0;
  if (data.armorDurability >= data.armorMaxDurability) return 0;
  const armor = ARMORS_BY_ID[data.equippedArmor];
  return armor ? armor.repairCost : 0;
}

export function repairArmor(data: GameSaveData): GameSaveData {
  if (!data.equippedArmor) return data;
  const armor = ARMORS_BY_ID[data.equippedArmor];
  if (!armor || data.armorDurability >= armor.maxDurability) return data;
  if ((data.starCoins ?? 0) < armor.repairCost) return data;
  return {
    ...data,
    starCoins: (data.starCoins ?? 0) - armor.repairCost,
    armorDurability: armor.maxDurability,
    armorMaxDurability: armor.maxDurability,
    armorDurabilityById: {
      ...(data.armorDurabilityById ?? {}),
      [data.equippedArmor]: armor.maxDurability,
    },
  };
}

// === CONSUMABLES & COMPANION PETS ===

export function purchaseShopItem(data: GameSaveData, itemId: ShopItemId): GameSaveData {
  const item = ITEMS_BY_ID[itemId];
  if (!item) return data;
  const currentCount = data.inventory?.[itemId] ?? 0;
  if (currentCount >= item.maxStack) return data;
  if ((data.starCoins ?? 0) < item.cost) return data;
  return {
    ...data,
    starCoins: (data.starCoins ?? 0) - item.cost,
    inventory: {
      ...(data.inventory ?? { bomb: 0, medkit: 0, turret: 0 }),
      [itemId]: currentCount + 1,
    },
  };
}

export function consumeShopItem(data: GameSaveData, itemId: ShopItemId): GameSaveData {
  const currentCount = data.inventory?.[itemId] ?? 0;
  if (currentCount <= 0) return data;
  return {
    ...data,
    inventory: {
      ...(data.inventory ?? { bomb: 0, medkit: 0, turret: 0 }),
      [itemId]: currentCount - 1,
    },
  };
}

export function purchasePet(data: GameSaveData, petId: PetId): GameSaveData {
  const pet = PETS_BY_ID[petId];
  if (!pet) return data;
  if ((data.unlockedPets ?? []).includes(petId)) return data;
  if ((data.starCoins ?? 0) < pet.cost) return data;
  return {
    ...data,
    starCoins: (data.starCoins ?? 0) - pet.cost,
    unlockedPets: [...(data.unlockedPets ?? []), petId],
    equippedPet: petId,
  };
}

export function equipPet(data: GameSaveData, petId: PetId | null): GameSaveData {
  if (petId !== null && !(data.unlockedPets ?? []).includes(petId)) return data;
  return {
    ...data,
    equippedPet: petId,
  };
}

export function updateControlMode(
  data: GameSaveData,
  mode: ControlMode
): GameSaveData {
  return {
    ...data,
    controlMode: mode,
  };
}

export function updatePlayerProfile(
  data: GameSaveData,
  patch: Partial<PlayerProfile>
): GameSaveData {
  return {
    ...data,
    profile: {
      ...data.profile,
      ...patch,
    },
  };
}
