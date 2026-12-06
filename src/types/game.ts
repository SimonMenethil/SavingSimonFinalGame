export type AppPhase = 'intro' | 'map' | 'playing' | 'wedding';
export type NavTab = 'map' | 'shop' | 'profile' | 'heroes';
export type PlayState = 'playing' | 'paused' | 'victory' | 'gameover';

export type ControlMode = 'joystick' | 'dpad' | 'touch';

export type WeaponId =
  | 'poop_basic'
  | 'nyan_beam'
  | 'frost_blaster'
  | 'laser_rifle'
  | 'saw_launcher'
  | 'shotgun'
  | 'flamethrower'
  | 'minigun'
  | 'tesla_coil'
  | 'plasma_cannon'
  | 'bazooka'
  | 'crystal_rail'
  | 'void_cannon';

export type ArmorId = 'leather_vest' | 'knight_plate' | 'crystal_aegis';

export type ShopItemId = 'bomb' | 'medkit' | 'turret';

export type PetId = 'pet_cat' | 'pet_owl' | 'pet_dragon';

export type FrameStyleId =
  | 'gold'
  | 'royal'
  | 'emerald'
  | 'crimson'
  | 'starlight'
  | 'obsidian';

export type BadgeIconId =
  | 'heart'
  | 'lightning'
  | 'flame'
  | 'sparkles'
  | 'shield'
  | 'sword'
  | 'blossom'
  | 'trophy'
  | 'crown'
  | 'star'
  | 'gem'
  | 'moon';

export interface PlayerProfile {
  nickname: string;
  avatarId: string; // preset ID or 'custom'
  customAvatarDataUrl: string | null;
  customAvatarColor?: string | null;
  frameStyle: FrameStyleId;
  cardColor: string;
  badgeEmoji: BadgeIconId | string;
  title: string;
}

export interface LevelProgress {
  completed: boolean;
  bestScore: number;
  stars: number; // hearts earned on level (3 regular / 5 boss)
  attempts: number;
  bestTimeSec?: number;
}

export interface GameStats {
  totalWins: number;
  totalLosses: number;
  totalPlayTimeSec: number;
  currentStreak: number;
  bestStreak: number;
}

export interface GameSaveData {
  introCompleted: boolean;
  profileOnboarded: boolean;
  tutorialCompleted?: boolean;
  unlockedLevel: number; // 1..20
  simonRescued: boolean;
  muted: boolean;
  starCoins: number;
  unlockedWeapons: WeaponId[];
  equippedWeapon: WeaponId;
  unlockedArmors: ArmorId[];
  equippedArmor: ArmorId | null;
  armorDurability: number;
  armorMaxDurability: number;
  armorDurabilityById?: Partial<Record<ArmorId, number>>;
  unlockedPets: PetId[];
  equippedPet: PetId | null;
  inventory: Record<ShopItemId, number>;
  itemTiers?: Partial<Record<ShopItemId, number>>;
  actionFailCounts: Record<number, number>;
  weaponSwitchHintSeen?: boolean;
  controlMode: ControlMode;
  profile: PlayerProfile;
  levels: Record<number, LevelProgress>;
  stats: GameStats;
}

export type CharacterRole = 'enemy' | 'ally' | 'simon';

export type CharacterId =
  | 'dionis'
  | 'muzhlan'
  | 'zeus'
  | 'polyana'
  | 'dezelings'
  | 'meff'
  | 'boss_mouse'
  | 'depro'
  | 'omlet'
  | 'benzi'
  | 'sahiko'
  | 'simon';

export interface CharacterInfo {
  id: CharacterId;
  name: string;
  role: CharacterRole;
  subtitle: string;
  imageFile: string;
  accentColor: string;
  bgColor: string;
  hairColor: string;
  skinColor: string;
  unlockLevel: number; // level number at which character is encountered (20+boss for benzi/simon)
  bio: string;
  quotes: string[];
}

export interface LevelDefinition {
  id: number;
  title: string;
  subtitle: string;
  genre: string;
  goalText: string;
  controlsHint: string;
  accentColor: string;
  themeBg: string;
  npcId: CharacterId; // Dedicated single NPC with animated dialogue for this level
  enemyId: CharacterId;
  allyId: CharacterId | null;
}

export interface HudSnapshot {
  score: number;
  target: number;
  progressLabel: string;
  hp: number;
  maxHp: number;
  timerText?: string;
  combo?: number;
  bossHp?: number;
  bossMaxHp?: number;
  bossPhase?: number;
  armorDurability?: number;
  armorMaxDurability?: number;
  shieldActive?: boolean;
  shieldCooldownRatio?: number;
}
