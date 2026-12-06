import test from 'node:test';
import assert from 'node:assert/strict';
import { ENTRANCE_QUIZ, validateQuizAnswer } from '../data/quiz';
import {
  CHARACTER_LIST,
  CHARACTERS,
  isCharacterUnlocked,
} from '../data/characters';
import { LEVELS } from '../data/levels';
import { ARMORS_BY_ID, SHOP_ARMORS, SHOP_ITEMS, SHOP_PETS, SHOP_WEAPONS, WEAPONS_BY_ID } from '../data/weapons';
import {
  addStarCoins,
  applyArmorDamage,
  applyLevelAttempt,
  applyLevelWin,
  canPurchaseWeapon,
  createDefaultSaveData,
  equipArmor,
  equipWeapon,
  getArmorRepairCost,
  getLevelMaxHearts,
  isArmorBroken,
  isBossLevelId,
  isWeaponEnabledLevelId,
  PRESET_AVATARS,
  purchaseArmor,
  purchaseWeapon,
  recommendedShopUsesWeapons,
  shouldRecommendShop,
  updateControlMode,
  updatePlayerProfile,
} from '../utils/storage';
import { isAutomaticWeapon } from './engine/weapons';
import { getPlayerAvatarFrameColor } from '../utils/avatarRenderer';
import { ParticlePool } from '../utils/particles';
import {
  BOSS_COMBAT_LEVEL_IDS,
  BOSS_SHIELD_CONFIG,
  buildMinecartWave,
  buildNonOverlappingRoadLane,
  canBossShieldBlock,
  checkKnifeCollision,
  circleRectIntersect,
  computeStackSlice,
  createBossShieldState,
  createCamera,
  getArenaDimensions,
  getBossShieldCooldownRatio,
  getNextMuzhlanMove,
  getNextSpiderMove,
  getPopLockRingRadius,
  isBossCombatLevel,
  isBossShieldParryWindow,
  LEVEL_TARGETS,
  MUZHLAN_BOSS_MOVES,
  POP_LOCK_CONFIG,
  rayRectIntersect,
  resolveCircleRect,
  resolveFloatingPillarContact,
  SPIDER_BOSS_CONFIG,
  stepRoadVehicles,
  toWorldCoords,
  triggerBossShield,
  updateBossShield,
  updateCamera,
  WALL_KICKERS_PHYSICS,
} from './engine/helpers';

test('entrance quiz has 5 questions and validates exact answers including Q4 multi-select', () => {
  assert.equal(ENTRANCE_QUIZ.length, 5);

  assert.equal(validateQuizAnswer(ENTRANCE_QUIZ[0], ['16 августа 2025 года']), true);
  assert.equal(validateQuizAnswer(ENTRANCE_QUIZ[0], ['12 июля 2025 года']), false);

  assert.equal(validateQuizAnswer(ENTRANCE_QUIZ[1], ['Летом']), true);
  assert.equal(validateQuizAnswer(ENTRANCE_QUIZ[2], ['19 лет']), true);

  // Q4 multi-select: Мышь, Чума, Амакед
  assert.equal(ENTRANCE_QUIZ[3].multiSelect, true);
  assert.equal(
    validateQuizAnswer(ENTRANCE_QUIZ[3], ['Мышь', 'Чума', 'Амакед']),
    true
  );
  assert.equal(
    validateQuizAnswer(ENTRANCE_QUIZ[3], ['Мышь', 'Чума']),
    false
  );
  assert.equal(
    validateQuizAnswer(ENTRANCE_QUIZ[3], ['Мышь', 'Чума', 'Бензи']),
    false
  );

  assert.equal(
    validateQuizAnswer(ENTRANCE_QUIZ[4], ['Как же я тебя люблю']),
    true
  );
});

test('all 20 levels and 12 characters are defined cleanly with 1 NPC per level and clear Level 8', () => {
  assert.equal(LEVELS.length, 20);
  assert.equal(CHARACTER_LIST.length, 12);
  const ids = new Set(LEVELS.map((l) => l.id));
  assert.equal(ids.size, 20);
  assert.ok(LEVELS[0].goalText.includes('7 этапов'));
  assert.ok(LEVELS[5].goalText.includes('100 врагов'));
  assert.ok(LEVELS[7].goalText.includes('18 кристаллов'));
  assert.equal(LEVELS[19].title, 'Финальный босс: Лорд Мышь');
  assert.equal(CHARACTERS.boss_mouse.name, 'Лорд Мышь');

  for (const lvl of LEVELS) {
    assert.ok(lvl.npcId, `Level ${lvl.id} must define npcId`);
    assert.ok(CHARACTERS[lvl.npcId], `Level ${lvl.id} npcId must exist in CHARACTERS`);
  }

  for (const ch of CHARACTER_LIST) {
    for (const q of ch.quotes) {
      assert.equal(
        /[!?,.:;_()«»]/.test(q),
        false,
        `Quote "${q}" for ${ch.id} should not contain punctuation or emoticon signs`
      );
    }
  }
});

test('progressive character unlocking keeps future heroes locked and reveals Benzi only after defeating Boss Mouse', () => {
  const lv1 = createDefaultSaveData();
  assert.equal(isCharacterUnlocked('dionis', lv1), true);
  assert.equal(isCharacterUnlocked('depro', lv1), false);
  assert.equal(isCharacterUnlocked('boss_mouse', lv1), false);
  assert.equal(isCharacterUnlocked('benzi', lv1), false);
  assert.equal(isCharacterUnlocked('simon', lv1), false);

  const lv20PreBoss = { unlockedLevel: 20, simonRescued: false };
  assert.equal(isCharacterUnlocked('boss_mouse', lv20PreBoss), true);
  assert.equal(isCharacterUnlocked('benzi', lv20PreBoss), false);
  assert.equal(isCharacterUnlocked('simon', lv20PreBoss), false);

  const rescued = { unlockedLevel: 20, simonRescued: true };
  assert.equal(isCharacterUnlocked('benzi', rescued), true);
  assert.equal(isCharacterUnlocked('simon', rescued), true);
});

test('progression unlocks sequentially, updates stats, and rescues Simon on level 20', () => {
  let save = createDefaultSaveData();
  assert.equal(save.unlockedLevel, 1);
  assert.equal(save.simonRescued, false);
  assert.equal(save.stats.totalWins, 0);
  assert.equal(save.stats.totalLosses, 0);

  save = applyLevelAttempt(save, 1, 150, 12);
  assert.equal(save.unlockedLevel, 1);
  assert.equal(save.levels[1].attempts, 1);
  assert.equal(save.levels[1].completed, false);
  assert.equal(save.stats.totalLosses, 1);
  assert.equal(save.stats.totalPlayTimeSec, 12);
  assert.equal(save.stats.currentStreak, 0);

  save = applyLevelWin(save, 1, 800, 18);
  assert.equal(save.unlockedLevel, 2);
  assert.equal(save.levels[1].completed, true);
  assert.equal(save.levels[1].bestScore, 800);
  assert.equal(save.levels[1].bestTimeSec, 18);
  assert.equal(save.stats.totalWins, 1);
  assert.equal(save.stats.totalPlayTimeSec, 30);
  assert.equal(save.stats.currentStreak, 1);
  assert.equal(save.stats.bestStreak, 1);

  // Completing level 10 (boss) awards 5 hearts, regular levels award 3 hearts
  assert.equal(save.levels[1].stars, 3);
  save = applyLevelWin(save, 10, 2400, 35);
  assert.equal(save.levels[10].stars, 5);

  // Completing level 20 sets simonRescued and awards 5 hearts
  save = applyLevelWin(save, 20, 5200, 42);
  assert.equal(save.simonRescued, true);
  assert.equal(save.unlockedLevel, 20);
  assert.equal(save.levels[20].stars, 5);
  assert.equal(save.stats.totalWins, 3);
  assert.equal(save.stats.currentStreak, 3);
  assert.equal(save.stats.bestStreak, 3);
});

test('levels 6, 7, 10, 15, 16, 17, 19, 20 give 5 hearts and others give 3 hearts', () => {
  const fiveHearts = new Set([6, 7, 10, 15, 16, 17, 19, 20]);
  for (let id = 1; id <= 20; id++) {
    const boss = id === 10 || id === 15 || id === 20;
    assert.equal(isBossLevelId(id), boss);
    assert.equal(getLevelMaxHearts(id), fiveHearts.has(id) ? 5 : 3);
  }
});

test('profile update preserves fields and updates nickname/frame/badge', () => {
  let save = createDefaultSaveData();
  save = updatePlayerProfile(save, {
    nickname: 'Звёздочка',
    frameStyle: 'royal',
    badgeEmoji: 'flame',
  });
  assert.equal(save.profile.nickname, 'Звёздочка');
  assert.equal(save.profile.frameStyle, 'royal');
  assert.equal(save.profile.badgeEmoji, 'flame');
});

test('particle pool reuses ring buffer slots without allocating past capacity', () => {
  const pool = new ParticlePool(10);
  pool.burst(100, 100, '#fbbf24', 15);
  assert.equal(pool.activeCount(), 10);
  pool.update(1.0);
  assert.equal(pool.activeCount(), 0);
});

test('knife collision, stack slice, and circle-rect math', () => {
  assert.equal(checkKnifeCollision(0.5, [0.55], 0.2), true);
  assert.equal(checkKnifeCollision(2.0, [0.55], 0.2), false);

  const aligned = computeStackSlice(100, 120, 103, 120, 5);
  assert.equal(aligned.aligned, true);
  assert.equal(aligned.nextWidth, 120);

  const sliced = computeStackSlice(100, 120, 130, 120, 5);
  assert.equal(sliced.aligned, false);
  assert.equal(sliced.nextX, 130);
  assert.equal(sliced.nextWidth, 90);
  assert.equal(sliced.cutPiece?.w, 30);

  assert.equal(circleRectIntersect(50, 50, 10, 45, 45, 20, 20), true);
  assert.equal(circleRectIntersect(10, 10, 5, 45, 45, 20, 20), false);
});

test('eye laser raycast stops at cover walls and player collision pushes out cleanly', () => {
  // Ray straight down from (200, 100) to (200, 600) hitting wall at y=300..324
  const hitT = rayRectIntersect(200, 100, 200, 600, 160, 300, 80, 24);
  assert.ok(hitT !== null);
  assert.ok(Math.abs(hitT - 0.4) < 1e-6);

  // Ray passing outside the wall width should not be occluded
  const missT = rayRectIntersect(100, 100, 100, 600, 160, 300, 80, 24);
  assert.equal(missT, null);

  // Circle overlapping bottom of wall at y=324 gets pushed downward cleanly
  const pushed = resolveCircleRect(200, 330, 20, 160, 300, 80, 24);
  assert.equal(pushed.collided, true);
  assert.equal(pushed.y, 344);
});

test('shop weapons, star currency, control mode, and Crystal Coliseum level metadata are valid', () => {
  assert.equal(LEVELS[15].id, 16);
  assert.equal(LEVELS[15].title, 'Хрустальный колизей');

  assert.equal(SHOP_WEAPONS.length, 13);
  assert.equal(SHOP_ARMORS.length, 3);
  assert.equal(SHOP_ITEMS.length, 3);
  assert.equal(SHOP_PETS.length, 3);
  assert.equal(WEAPONS_BY_ID.poop_basic.cost, 0);
  assert.equal(WEAPONS_BY_ID.nyan_beam.cost, 16);
  assert.equal(WEAPONS_BY_ID.frost_blaster.cost, 20);
  assert.equal(WEAPONS_BY_ID.laser_rifle.cost, 24);
  assert.equal(WEAPONS_BY_ID.saw_launcher.cost, 28);
  assert.equal(WEAPONS_BY_ID.shotgun.cost, 30);
  assert.equal(WEAPONS_BY_ID.flamethrower.cost, 34);
  assert.equal(WEAPONS_BY_ID.minigun.cost, 38);
  assert.equal(WEAPONS_BY_ID.tesla_coil.cost, 40);
  assert.equal(WEAPONS_BY_ID.plasma_cannon.cost, 42);
  assert.equal(WEAPONS_BY_ID.bazooka.cost, 46);
  assert.equal(WEAPONS_BY_ID.crystal_rail.cost, 54);
  assert.equal(WEAPONS_BY_ID.void_cannon.cost, 60);

  let save = createDefaultSaveData();
  assert.equal(save.controlMode, 'joystick');
  assert.equal(save.starCoins, 0);
  assert.equal(save.equippedWeapon, 'poop_basic');
  assert.deepEqual(save.unlockedWeapons, ['poop_basic']);

  // Can't purchase paid weapon with 0 stars
  assert.equal(canPurchaseWeapon(save, 'nyan_beam'), false);
  save = purchaseWeapon(save, 'nyan_beam');
  assert.deepEqual(save.unlockedWeapons, ['poop_basic']);

  // Earning stars via win and pickups unlocks purchases
  save = applyLevelWin(save, 1, 500, 10);
  assert.equal(save.starCoins, 8);
  save = applyLevelWin(save, 10, 1200, 20);
  assert.equal(save.starCoins, 28);
  save = addStarCoins(save, 7);
  assert.equal(save.starCoins, 35);

  assert.equal(canPurchaseWeapon(save, 'nyan_beam'), true);
  save = purchaseWeapon(save, 'nyan_beam');
  assert.equal(save.starCoins, 19);
  assert.equal(save.equippedWeapon, 'nyan_beam');
  assert.equal(save.unlockedWeapons.includes('nyan_beam'), true);

  save = equipWeapon(save, 'poop_basic');
  assert.equal(save.equippedWeapon, 'poop_basic');
  // Cannot equip locked weapon
  save = equipWeapon(save, 'bazooka');
  assert.equal(save.equippedWeapon, 'poop_basic');

  save = updateControlMode(save, 'dpad');
  assert.equal(save.controlMode, 'dpad');
  save = updateControlMode(save, 'touch');
  assert.equal(save.controlMode, 'touch');
});

test('player frame color automatically matches selected preset or custom avatar color', () => {
  assert.equal(PRESET_AVATARS.length, 10);
  const save = createDefaultSaveData();
  for (const preset of PRESET_AVATARS) {
    const updated = updatePlayerProfile(save, {
      avatarId: preset.id,
      customAvatarDataUrl: null,
      customAvatarColor: null,
    });
    assert.equal(getPlayerAvatarFrameColor(updated.profile), preset.bg);
  }

  const customProfile = updatePlayerProfile(save, {
    avatarId: 'custom',
    customAvatarDataUrl: 'data:image/png;base64,AAA',
    customAvatarColor: '#22aa88',
  });
  assert.equal(getPlayerAvatarFrameColor(customProfile.profile), '#22aa88');
});

test('camera clamps smoothly inside larger arenas and converts screen to world coordinates', () => {
  const cam = createCamera(960, 920, 400, 600, -50, 999);
  assert.equal(cam.x, 0);
  assert.equal(cam.y, 320);

  updateCamera(cam, 700, 450, 0.5, 10);
  assert.ok(cam.x > 0 && cam.x <= 560);
  assert.ok(cam.y >= 0 && cam.y <= 320);

  const worldPt = toWorldCoords(cam, 120, 200);
  assert.equal(worldPt.x, 120 + cam.x);
  assert.equal(worldPt.y, 200 + cam.y);
});

test('Level 10 Spider Boss has 200 HP and 10 distinct moveset attacks across both phases', () => {
  assert.equal(SPIDER_BOSS_CONFIG.maxHp, 200);
  assert.equal(SPIDER_BOSS_CONFIG.phase2Threshold, 100);

  const p1Seen = new Set<string>();
  const p2Seen = new Set<string>();
  for (let step = 0; step < 10; step++) {
    p1Seen.add(getNextSpiderMove(step, 1));
    p2Seen.add(getNextSpiderMove(step, 2));
  }
  assert.equal(p1Seen.size, 10);
  assert.equal(p2Seen.size, 10);
  assert.ok(p1Seen.has('venom_spiral'));
  assert.ok(p1Seen.has('web_tether'));
  assert.ok(p1Seen.has('flank_rush'));
  assert.ok(p1Seen.has('pounce'));
  assert.ok(p1Seen.has('acid_rain'));
  assert.ok(p1Seen.has('brood_swarm'));
});

test('isAutomaticWeapon identifies hold-to-fire weapons and shouldRecommendShop tracks action losses', () => {
  assert.equal(isAutomaticWeapon('minigun'), true);
  assert.equal(isAutomaticWeapon('flamethrower'), true);
  assert.equal(isAutomaticWeapon('laser_rifle'), true);
  assert.equal(isAutomaticWeapon('nyan_beam'), true);

  assert.equal(isAutomaticWeapon('poop_basic'), false);
  assert.equal(isAutomaticWeapon('shotgun'), false);
  assert.equal(isAutomaticWeapon('plasma_cannon'), false);
  assert.equal(isAutomaticWeapon('bazooka'), false);
  assert.equal(isAutomaticWeapon('crystal_rail'), false);

  let save = createDefaultSaveData();
  assert.equal(shouldRecommendShop(save, 16), false);
  save = applyLevelAttempt(save, 16, 100, 10);
  assert.equal(shouldRecommendShop(save, 16), false);
  save = applyLevelAttempt(save, 16, 110, 10);
  assert.equal(shouldRecommendShop(save, 16), false);
  save = applyLevelAttempt(save, 16, 120, 10);
  assert.equal(shouldRecommendShop(save, 16), true);
  save = applyLevelWin(save, 16, 1500, 30);
  assert.equal(shouldRecommendShop(save, 16), false);
});

test('poop_basic has 1 shot per round, all other weapons are unlimited, armor restores automatically, and levels 6/7/11 disable weapons', () => {
  assert.equal(WEAPONS_BY_ID.poop_basic.mode, 'shots');
  assert.equal(WEAPONS_BY_ID.poop_basic.amount, 1);

  for (const w of SHOP_WEAPONS) {
    if (w.id === 'poop_basic') {
      assert.equal(w.mode, 'shots');
      assert.equal(w.amount, 1);
    } else {
      assert.equal(w.mode, 'unlimited', `${w.id} should have infinite ammo`);
      assert.equal(w.amount, 0, `${w.id} should use 0 amount when unlimited`);
    }
  }

  for (const armor of SHOP_ARMORS) {
    assert.equal(armor.repairCost, 0, `${armor.id} should not require repair cost`);
  }

  let armorSave = addStarCoins(createDefaultSaveData(), 100);
  armorSave = purchaseArmor(armorSave, 'leather_vest');
  assert.equal(armorSave.armorDurability, ARMORS_BY_ID.leather_vest.maxDurability);
  armorSave = applyArmorDamage(armorSave, 99);
  assert.equal(armorSave.armorDurability, ARMORS_BY_ID.leather_vest.maxDurability);
  assert.equal(isArmorBroken(armorSave), false);
  assert.equal(getArmorRepairCost(armorSave), 0);
  armorSave = equipArmor(
    { ...armorSave, armorDurability: 0, armorDurabilityById: { leather_vest: 0 } },
    'leather_vest'
  );
  assert.equal(armorSave.armorDurability, ARMORS_BY_ID.leather_vest.maxDurability);

  for (const id of [10, 15, 16, 17, 19, 20]) {
    assert.equal(isWeaponEnabledLevelId(id), true, `Level ${id} should enable weapons`);
  }
  for (const id of [6, 7, 11]) {
    assert.equal(isWeaponEnabledLevelId(id), false, `Level ${id} should NOT enable weapons`);
  }

  let save = createDefaultSaveData();
  save = { ...save, unlockedLevel: 6 };
  save = applyLevelAttempt(save, 6, 80, 12);
  save = applyLevelAttempt(save, 6, 90, 14);
  save = applyLevelAttempt(save, 6, 110, 15);
  assert.equal(shouldRecommendShop(save, 6), true);
  assert.equal(recommendedShopUsesWeapons(save), false);

  let gunSave = createDefaultSaveData();
  gunSave = { ...gunSave, unlockedLevel: 16 };
  gunSave = applyLevelAttempt(gunSave, 16, 100, 10);
  gunSave = applyLevelAttempt(gunSave, 16, 110, 10);
  gunSave = applyLevelAttempt(gunSave, 16, 120, 10);
  assert.equal(shouldRecommendShop(gunSave, 16), true);
  assert.equal(recommendedShopUsesWeapons(gunSave), true);
});

test('getArenaDimensions returns wide layout on PC (>=768px), widescreen on rotated phones, and portrait on mobile', () => {
  const pc = getArenaDimensions(1440);
  assert.equal(pc.isWide, true);
  assert.equal(pc.width, 900);
  assert.equal(pc.height, 580);

  const tablet = getArenaDimensions(768);
  assert.equal(tablet.isWide, true);
  assert.equal(tablet.width, 900);

  const mobile = getArenaDimensions(390, 844);
  assert.equal(mobile.isWide, false);
  assert.equal(mobile.width, 420);
  assert.equal(mobile.height, 620);

  const rotatedPhoneSmall = getArenaDimensions(667, 375);
  assert.equal(rotatedPhoneSmall.isWide, true);
  assert.equal(rotatedPhoneSmall.width, 920);
  assert.equal(rotatedPhoneSmall.height, 520);

  const rotatedPhoneLarge = getArenaDimensions(844, 390);
  assert.equal(rotatedPhoneLarge.isWide, true);
  assert.equal(rotatedPhoneLarge.width, 920);
  assert.equal(rotatedPhoneLarge.height, 520);
});

test('camera centers world cleanly when worldW is smaller than wide PC viewport', () => {
  const cam = createCamera(780, 680, 900, 580);
  assert.equal(cam.x, -60);
  assert.ok(cam.y >= 0 && cam.y <= 100);
  updateCamera(cam, 200, 300, 1.0, 10);
  assert.equal(cam.x, -60);
});

test('pets only assist on boss combat levels (10, 15, 20) and shop pet descriptions reflect this', () => {
  assert.deepEqual([...BOSS_COMBAT_LEVEL_IDS].sort((a, b) => a - b), [10, 15, 20]);
  for (let id = 1; id <= 20; id++) {
    assert.equal(
      isBossCombatLevel(id),
      id === 10 || id === 15 || id === 20,
      `Level ${id} boss-pet eligibility mismatch`
    );
  }
  assert.equal(SHOP_PETS.length, 3);
  for (const pet of SHOP_PETS) {
    assert.ok(
      pet.description.toLowerCase().includes('босс'),
      `Pet ${pet.id} description should state boss-only assistance`
    );
  }
});

test('pop-the-lock uses 8 pins, smaller base circle, increasing speed, and monotonic radius shrink', () => {
  assert.equal(POP_LOCK_CONFIG.targetLocks, 8);
  assert.ok(POP_LOCK_CONFIG.baseRadiusRatio < 0.2);
  assert.ok(POP_LOCK_CONFIG.maxSpeed > POP_LOCK_CONFIG.minSpeed);

  const baseR = 100;
  let prev = getPopLockRingRadius(baseR, 0);
  assert.equal(prev, baseR);
  for (let u = 1; u < POP_LOCK_CONFIG.targetLocks; u++) {
    const cur = getPopLockRingRadius(baseR, u);
    assert.ok(cur < prev, `Unlock ${u} radius should shrink monotonically`);
    prev = cur;
  }
  assert.ok(prev >= baseR * 0.48);
});

test('updated level targets and boss HP values match requested balance tuning', () => {
  assert.equal(LEVEL_TARGETS.wallKickersMeters, 4000);
  assert.equal(LEVEL_TARGETS.rainbowFlightMeters, 4500);
  assert.equal(LEVEL_TARGETS.riverRapidsMeters, 5000);
  assert.equal(LEVEL_TARGETS.coliseumWaves, 8);
  assert.equal(LEVEL_TARGETS.spaceGalagaFighters, 30);
  assert.equal(LEVEL_TARGETS.spaceGalagaMiniBosses, 3);
  assert.equal(LEVEL_TARGETS.muzhlanBossMaxHp, 400);
  assert.equal(LEVEL_TARGETS.finalBossMaxHp, 800);
  assert.equal(LEVEL_TARGETS.finalBossInvulnSec, 5.0);
});

test('Wall Kickers physics constants and pillar contact prevent tunneling and support forgiving latches', () => {
  assert.ok(WALL_KICKERS_PHYSICS.coyoteTime >= 0.12);
  assert.ok(WALL_KICKERS_PHYSICS.jumpBufferTime >= 0.1);
  assert.ok(WALL_KICKERS_PHYSICS.maxFallVy <= 500);
  assert.ok(WALL_KICKERS_PHYSICS.pillarWidth >= 32);

  const pillar = { x: 300, y: 200, w: 34, h: 180 }; // leftEdge=283, rightEdge=317

  // Approaching left face cleanly latches side -1 at leftEdge - r
  const leftContact = resolveFloatingPillarContact(260, 280, 272, 285, 320, 40, pillar, 16);
  assert.deepEqual(leftContact, { kind: 'latch', side: -1, x: 267, y: 285 });

  // Approaching right face cleanly latches side 1 at rightEdge + r
  const rightContact = resolveFloatingPillarContact(340, 280, 328, 285, -320, 40, pillar, 16);
  assert.deepEqual(rightContact, { kind: 'latch', side: 1, x: 333, y: 285 });

  // Falling onto the top cap produces a top-hop instead of slipping off
  const topContact = resolveFloatingPillarContact(300, 175, 300, 192, 0, 220, pillar, 16);
  assert.deepEqual(topContact, { kind: 'top', x: 300, y: 184 });

  // Clear air far from pillar produces null
  const miss = resolveFloatingPillarContact(120, 280, 130, 285, 200, 40, pillar, 16);
  assert.equal(miss, null);
});

test('Level 8 minecart waves only spawn logical rail obstacles and always keep a safe open rail', () => {
  for (let row = 0; row < 40; row++) {
    for (const gems of [0, 5, 12, 24]) {
      const wave = buildMinecartWave(row, gems);
      assert.ok(wave.hazards.length >= 1 && wave.hazards.length <= 2);
      const hazardLanes = new Set<number>();
      for (const h of wave.hazards) {
        assert.ok(h.kind === 'bombCart' || h.kind === 'gap');
        assert.ok(h.lane >= 0 && h.lane <= 2);
        hazardLanes.add(h.lane);
      }
      assert.ok(hazardLanes.size <= 2, 'At least one rail must remain clear on every wave');
      if (wave.gemLane !== null) {
        assert.equal(hazardLanes.has(wave.gemLane), false, 'Gem lane must stay hazard-free');
      }
    }
  }
});

test('Level 20 subtitle and goalText omit any wedding spoiler before completion', () => {
  const lvl20 = LEVELS[19];
  assert.equal(lvl20.id, 20);
  assert.equal(lvl20.subtitle.toLowerCase().includes('свадьб'), false);
  assert.equal(lvl20.goalText.toLowerCase().includes('свадьб'), false);
});

test('Level 12 road vehicle lanes maintain clean separation across 600 motion ticks in both directions', () => {
  for (const arenaW of [420, 900]) {
    for (const speed of [150, -170]) {
      const specs = [
        { w: 74, id: 1 },
        { w: 110, id: 2 },
        { w: 86, id: 3 },
        { w: 94, id: 4 },
      ];
      const lane = buildNonOverlappingRoadLane(specs, arenaW, 118);
      for (let tick = 0; tick < 600; tick++) {
        stepRoadVehicles(lane.items, speed, 1 / 60, lane.trackLen, lane.minX);
        const sorted = [...lane.items].sort((a, b) => a.x - b.x);
        for (let i = 0; i < sorted.length - 1; i++) {
          const gap = sorted[i + 1].x - (sorted[i].x + sorted[i].w);
          assert.ok(gap >= 100, `Expected non-overlapping car gap >= 100, got ${gap}`);
        }
      }
    }
  }
});

test('Muzhlan boss moveset removes sudden lunge attack and keeps 8 distinct moves', () => {
  assert.equal(MUZHLAN_BOSS_MOVES.length, 8);
  const seen = new Set<string>();
  for (let i = 0; i < MUZHLAN_BOSS_MOVES.length; i++) {
    const move = getNextMuzhlanMove(i);
    seen.add(move);
    assert.equal(move.includes('carpet_dash'), false, 'Lunge attack should be removed');
  }
  assert.equal(seen.size, 8);
  assert.ok(seen.has('perfume_wave'));
});

test('Level 16 uses 5 hearts and Level 17 uses 4 waves summing to 30 ships', () => {
  assert.equal(LEVEL_TARGETS.coliseumHearts, 5);
  assert.equal(LEVEL_TARGETS.spaceGalagaWaveCounts.length, 4);
  const waveSum = LEVEL_TARGETS.spaceGalagaWaveCounts.reduce((acc, n) => acc + n, 0);
  assert.equal(waveSum, 30);
  assert.equal(LEVEL_TARGETS.spaceGalagaMiniBosses, 3);
});

test('Boss shield blocks projectiles with cooldown & parry window, but never blocks lasers or heavy impacts', () => {
  const shield = createBossShieldState();
  assert.equal(canBossShieldBlock(shield, 'projectile'), false);
  assert.equal(getBossShieldCooldownRatio(shield), 0);

  assert.equal(triggerBossShield(shield), true);
  assert.equal(triggerBossShield(shield), false, 'Cannot re-trigger while active/cooling');
  assert.equal(isBossShieldParryWindow(shield), true);
  assert.equal(canBossShieldBlock(shield, 'projectile'), true);
  assert.equal(canBossShieldBlock(shield, 'ball'), true);
  assert.equal(canBossShieldBlock(shield, 'brawl_card'), true);
  assert.equal(canBossShieldBlock(shield, 'food'), true);
  assert.equal(canBossShieldBlock(shield, 'minion_orb'), true);
  assert.equal(canBossShieldBlock(shield, 'shockwave'), true);

  // Heavy / environmental / melee attacks stay unblockable
  assert.equal(canBossShieldBlock(shield, 'laser'), false);
  assert.equal(canBossShieldBlock(shield, 'sky_drop'), false);
  assert.equal(canBossShieldBlock(shield, 'pounce'), false);
  assert.equal(canBossShieldBlock(shield, 'web_tether'), false);
  assert.equal(canBossShieldBlock(shield, 'belly_charge'), false);
  assert.equal(canBossShieldBlock(shield, 'melee_minion'), false);

  // Advance past parry window & active duration
  updateBossShield(shield, BOSS_SHIELD_CONFIG.parryWindow + 0.05);
  assert.equal(isBossShieldParryWindow(shield), false);
  assert.equal(canBossShieldBlock(shield, 'projectile'), true);

  updateBossShield(shield, BOSS_SHIELD_CONFIG.duration);
  assert.equal(canBossShieldBlock(shield, 'projectile'), false);
  assert.ok(getBossShieldCooldownRatio(shield) > 0);

  updateBossShield(shield, BOSS_SHIELD_CONFIG.cooldown);
  assert.equal(getBossShieldCooldownRatio(shield), 0);
  assert.equal(triggerBossShield(shield), true);
});





