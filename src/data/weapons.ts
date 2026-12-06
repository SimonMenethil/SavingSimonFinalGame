import { ArmorId, PetId, ShopItemId, WeaponId } from '../types/game';

export interface ShopWeapon {
  id: WeaponId;
  name: string;
  shortName: string;
  description: string;
  cost: number;
  mode: 'unlimited' | 'shots' | 'duration';
  amount: number; // shots count or seconds duration per battle
  accentColor: string;
}

export interface ShopArmor {
  id: ArmorId;
  name: string;
  description: string;
  cost: number;
  repairCost: number;
  maxDurability: number;
  accentColor: string;
}

export interface ItemTier {
  level: number;
  cost: number;
  quantity: number;
  label: string;
}

export interface ShopConsumable {
  id: ShopItemId;
  name: string;
  description: string;
  cost: number;
  maxStack: number;
  accentColor: string;
  tiers?: readonly ItemTier[];
}

export interface ShopPet {
  id: PetId;
  name: string;
  description: string;
  cost: number;
  fireRateSec: number;
  dmg: number;
  accentColor: string;
}

export const SHOP_WEAPONS: ShopWeapon[] = [
  {
    id: 'poop_basic',
    name: 'Классическая какаха',
    shortName: 'Какаха',
    description: 'Надёжный бесконечный снаряд-талисман: выручит, когда кончатся патроны у крутых пушек',
    cost: 0,
    mode: 'unlimited',
    amount: 0,
    accentColor: '#92400e',
  },
  {
    id: 'nyan_beam',
    name: 'Нян-Кэт Радуга',
    shortName: 'Нян-луч',
    description: 'Ослепительный радужный луч со звёздным следом насквозь (28 выстрелов за бой)',
    cost: 16,
    mode: 'shots',
    amount: 28,
    accentColor: '#ec4899',
  },
  {
    id: 'frost_blaster',
    name: 'Ледяной бластер',
    shortName: 'Ледомёт',
    description: 'Выпускает тройной веер пробивных ледяных осколков с морозным шлейфом (38 выстрелов)',
    cost: 20,
    mode: 'shots',
    amount: 38,
    accentColor: '#38bdf8',
  },
  {
    id: 'laser_rifle',
    name: 'Плазменный лазер',
    shortName: 'Лазер',
    description: 'Пробивающие рубиновые импульсы для плотных волн врагов (36 выстрелов)',
    cost: 24,
    mode: 'shots',
    amount: 36,
    accentColor: '#ef4444',
  },
  {
    id: 'saw_launcher',
    name: 'Дискомёт циркулярки',
    shortName: 'Дискомёт',
    description: 'Запускает вращающиеся стальные диски, прорезающие до 4 врагов подряд (30 дисков)',
    cost: 28,
    mode: 'shots',
    amount: 30,
    accentColor: '#94a3b8',
  },
  {
    id: 'shotgun',
    name: 'Боевой дробовик',
    shortName: 'Дробовик',
    description: 'Широкий веер из 5 крупных дробин за залп — гроза ближнего боя (34 выстрела)',
    cost: 30,
    mode: 'shots',
    amount: 34,
    accentColor: '#f59e0b',
  },
  {
    id: 'flamethrower',
    name: 'Драконий огнемёт',
    shortName: 'Огнемёт',
    description: 'Долгий пылающий поток огня по всей толпе с большим запасом топлива (32 сек. за бой)',
    cost: 34,
    mode: 'duration',
    amount: 32,
    accentColor: '#f97316',
  },
  {
    id: 'minigun',
    name: 'Скорострельный пулемёт',
    shortName: 'Пулемёт',
    description: 'Скорострельный пулемёт с большим ленточным магазином на 180 пуль без таймера',
    cost: 38,
    mode: 'shots',
    amount: 180,
    accentColor: '#3b82f6',
  },
  {
    id: 'tesla_coil',
    name: 'Тесла-разрядник',
    shortName: 'Тесла',
    description: 'Молния бьёт по врагу и цепной дугой поражает соседние цели рядом (28 зарядов)',
    cost: 40,
    mode: 'shots',
    amount: 28,
    accentColor: '#facc15',
  },
  {
    id: 'plasma_cannon',
    name: 'Плазменная сфера',
    shortName: 'Плазма',
    description: 'Тяжёлые сгустки плазмы с широким электрическим взрывом (26 выстрелов)',
    cost: 42,
    mode: 'shots',
    amount: 26,
    accentColor: '#06b6d4',
  },
  {
    id: 'bazooka',
    name: 'Ракетная базука',
    shortName: 'Базука',
    description: 'Тяжёлые самоходные ракеты с мощным разрывным радиусом (22 ракеты)',
    cost: 46,
    mode: 'shots',
    amount: 22,
    accentColor: '#10b981',
  },
  {
    id: 'crystal_rail',
    name: 'Хрустальный рейлган',
    shortName: 'Рейлган',
    description: 'Сверхмощный сквозной кристальный луч через всю арену (20 выстрелов)',
    cost: 54,
    mode: 'shots',
    amount: 20,
    accentColor: '#a855f7',
  },
  {
    id: 'void_cannon',
    name: 'Сингулярная пушка',
    shortName: 'Сингуляр',
    description: 'Выстреливает чёрную сферу пустоты с огромным гравитационным взрывом (18 выстрелов)',
    cost: 60,
    mode: 'shots',
    amount: 18,
    accentColor: '#6366f1',
  },
];

export const SHOP_ARMORS: ShopArmor[] = [
  {
    id: 'leather_vest',
    name: 'Кожаная кираса',
    description: 'Поглощает 3 удара перед потерей сердца. При поломке чинится в лавке!',
    cost: 20,
    repairCost: 7,
    maxDurability: 3,
    accentColor: '#b45309',
  },
  {
    id: 'knight_plate',
    name: 'Рыцарские латы',
    description: 'Прочная стальная броня на 5 ударов. Сломанная лата не защищает до ремонта!',
    cost: 36,
    repairCost: 12,
    maxDurability: 5,
    accentColor: '#64748b',
  },
  {
    id: 'crystal_aegis',
    name: 'Хрустальный панцирь',
    description: 'Магический доспех на 8 ударов для осад и самых тяжёлых боссов',
    cost: 56,
    repairCost: 18,
    maxDurability: 8,
    accentColor: '#ec4899',
  },
];

export const SHOP_ITEMS: ShopConsumable[] = [
  {
    id: 'bomb',
    name: 'Мега-бомба',
    description: 'Расходник для боя: мощный взрыв наносит удар сразу всем врагам вокруг!',
    cost: 9,
    maxStack: 6,
    accentColor: '#ef4444',
  },
  {
    id: 'medkit',
    name: 'Аптечка сердца',
    description: 'Расходник для боя: мгновенно восстанавливает +1 сердце в любой схватке',
    cost: 8,
    maxStack: 6,
    accentColor: '#22c55e',
  },
  {
    id: 'turret',
    name: 'Боевая турель',
    description: 'Расходник для боя: ставит автоматическую турель на арену, расстреливающую врагов',
    cost: 13,
    maxStack: 5,
    accentColor: '#3b82f6',
  },
];

export const SHOP_PETS: ShopPet[] = [
  {
    id: 'pet_cat',
    name: 'Няшный котёнок',
    description:
      'Милый котёнок с колокольчиком: помогает и стреляет сердечками только на боссах',
    cost: 24,
    fireRateSec: 0.9,
    dmg: 1.15,
    accentColor: '#f472b6',
  },
  {
    id: 'pet_owl',
    name: 'Совушка-страж',
    description:
      'Пухленькая сова со звёздными залпами: помогает и стреляет только в битвах с боссами',
    cost: 36,
    fireRateSec: 0.72,
    dmg: 1.55,
    accentColor: '#38bdf8',
  },
  {
    id: 'pet_dragon',
    name: 'Малый дракончик',
    description:
      'Обаятельный дракончик с огоньками: помогает и стреляет только на уровнях с боссами',
    cost: 50,
    fireRateSec: 0.56,
    dmg: 2.15,
    accentColor: '#fb923c',
  },
];

export const WEAPONS_BY_ID: Record<WeaponId, ShopWeapon> = SHOP_WEAPONS.reduce(
  (acc, w) => {
    acc[w.id] = w;
    return acc;
  },
  {} as Record<WeaponId, ShopWeapon>
);

export const ARMORS_BY_ID: Record<ArmorId, ShopArmor> = SHOP_ARMORS.reduce(
  (acc, a) => {
    acc[a.id] = a;
    return acc;
  },
  {} as Record<ArmorId, ShopArmor>
);

export const ITEMS_BY_ID: Record<ShopItemId, ShopConsumable> = SHOP_ITEMS.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<ShopItemId, ShopConsumable>
);

export const PETS_BY_ID: Record<PetId, ShopPet> = SHOP_PETS.reduce(
  (acc, pet) => {
    acc[pet.id] = pet;
    return acc;
  },
  {} as Record<PetId, ShopPet>
);

export const ACTION_LEVEL_IDS = [6, 7, 10, 11, 15, 16, 17, 19, 20];
export const WEAPON_ENABLED_LEVEL_IDS = [10, 15, 16, 17, 19, 20];
