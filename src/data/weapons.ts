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
    description: 'Начальный снаряд-талисман: всего 1 выстрел за раунд — покупай пушки с бесконечными патронами в лавке!',
    cost: 0,
    mode: 'shots',
    amount: 1,
    accentColor: '#92400e',
  },
  {
    id: 'nyan_beam',
    name: 'Нян-Кэт Радуга',
    shortName: 'Нян-луч',
    description: 'Ослепительный радужный луч со звёздным следом насквозь с бесконечным боезапасом',
    cost: 16,
    mode: 'unlimited',
    amount: 0,
    accentColor: '#ec4899',
  },
  {
    id: 'frost_blaster',
    name: 'Ледяной бластер',
    shortName: 'Ледомёт',
    description: 'Выпускает тройной веер пробивных ледяных осколков с бесконечными зарядами',
    cost: 20,
    mode: 'unlimited',
    amount: 0,
    accentColor: '#38bdf8',
  },
  {
    id: 'laser_rifle',
    name: 'Плазменный лазер',
    shortName: 'Лазер',
    description: 'Пробивающие рубиновые импульсы для плотных волн врагов без ограничений по патронам',
    cost: 24,
    mode: 'unlimited',
    amount: 0,
    accentColor: '#ef4444',
  },
  {
    id: 'saw_launcher',
    name: 'Дискомёт циркулярки',
    shortName: 'Дискомёт',
    description: 'Запускает вращающиеся стальные диски, прорезающие до 4 врагов подряд (бесконечно)',
    cost: 28,
    mode: 'unlimited',
    amount: 0,
    accentColor: '#94a3b8',
  },
  {
    id: 'shotgun',
    name: 'Боевой дробовик',
    shortName: 'Дробовик',
    description: 'Широкий веер из 5 крупных дробин за залп — гроза ближнего боя с бесконечными патронами',
    cost: 30,
    mode: 'unlimited',
    amount: 0,
    accentColor: '#f59e0b',
  },
  {
    id: 'flamethrower',
    name: 'Драконий огнемёт',
    shortName: 'Огнемёт',
    description: 'Непрерывный пылающий поток огня по всей толпе с бесконечным топливом',
    cost: 34,
    mode: 'unlimited',
    amount: 0,
    accentColor: '#f97316',
  },
  {
    id: 'minigun',
    name: 'Скорострельный пулемёт',
    shortName: 'Пулемёт',
    description: 'Скорострельный пулемёт с бесконечной пулемётной лентой без перерыва',
    cost: 38,
    mode: 'unlimited',
    amount: 0,
    accentColor: '#3b82f6',
  },
  {
    id: 'tesla_coil',
    name: 'Тесла-разрядник',
    shortName: 'Тесла',
    description: 'Молния бьёт по врагу и цепной дугой поражает соседние цели рядом (бесконечные заряды)',
    cost: 40,
    mode: 'unlimited',
    amount: 0,
    accentColor: '#facc15',
  },
  {
    id: 'plasma_cannon',
    name: 'Плазменная сфера',
    shortName: 'Плазма',
    description: 'Тяжёлые сгустки плазмы с широким электрическим взрывом и бесконечными зарядами',
    cost: 42,
    mode: 'unlimited',
    amount: 0,
    accentColor: '#06b6d4',
  },
  {
    id: 'bazooka',
    name: 'Ракетная базука',
    shortName: 'Базука',
    description: 'Тяжёлые самоходные ракеты с мощным разрывным радиусом (бесконечный боезапас)',
    cost: 46,
    mode: 'unlimited',
    amount: 0,
    accentColor: '#10b981',
  },
  {
    id: 'crystal_rail',
    name: 'Хрустальный рейлган',
    shortName: 'Рейлган',
    description: 'Сверхмощный сквозной кристальный луч через всю арену с бесконечными выстрелами',
    cost: 54,
    mode: 'unlimited',
    amount: 0,
    accentColor: '#a855f7',
  },
  {
    id: 'void_cannon',
    name: 'Сингулярная пушка',
    shortName: 'Сингуляр',
    description: 'Выстреливает чёрную сферу пустоты с огромным гравитационным взрывом (бесконечно)',
    cost: 60,
    mode: 'unlimited',
    amount: 0,
    accentColor: '#6366f1',
  },
];

export const SHOP_ARMORS: ShopArmor[] = [
  {
    id: 'leather_vest',
    name: 'Кожаная кираса',
    description: 'Поглощает 3 удара за раунд и автоматически восстанавливается к следующему бою!',
    cost: 20,
    repairCost: 0,
    maxDurability: 3,
    accentColor: '#b45309',
  },
  {
    id: 'knight_plate',
    name: 'Рыцарские латы',
    description: 'Прочная стальная броня на 5 ударов за раунд — сама восстанавливается после каждого боя!',
    cost: 36,
    repairCost: 0,
    maxDurability: 5,
    accentColor: '#64748b',
  },
  {
    id: 'crystal_aegis',
    name: 'Хрустальный панцирь',
    description: 'Магический доспех на 8 ударов за раунд с полным восстановлением после боя',
    cost: 56,
    repairCost: 0,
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
