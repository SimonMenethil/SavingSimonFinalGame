import { useCallback, useEffect, useState } from 'react';
import { BottomNav } from './components/BottomNav';
import { GameArena } from './components/GameArena';
import { HeroesDossierView } from './components/HeroesDossierView';
import { IntroCastleScene } from './components/IntroCastleScene';
import { OnboardingTourOverlay } from './components/OnboardingTourOverlay';
import { ProfileOnboardingModal } from './components/ProfileOnboardingModal';
import { ProfileView } from './components/ProfileView';
import { ShopView } from './components/ShopView';
import { VerticalWorldMap } from './components/VerticalWorldMap';
import { WeddingScene } from './components/WeddingScene';
import {
  AppPhase,
  ArmorId,
  ControlMode,
  GameSaveData,
  NavTab,
  PetId,
  PlayerProfile,
  ShopItemId,
  WeaponId,
} from './types/game';
import { sfx } from './utils/audio';
import { preloadCharacterImages } from './utils/avatarRenderer';
import {
  addStarCoins,
  applyArmorDamage,
  applyLevelAttempt,
  applyLevelWin,
  consumeShopItem,
  createDefaultSaveData,
  equipArmor,
  equipPet,
  equipWeapon,
  hasAnyShopRecommendation,
  isArmorBroken,
  loadSaveData,
  persistSaveData,
  purchaseArmor,
  purchasePet,
  purchaseShopItem,
  purchaseWeapon,
  repairArmor,
  shouldRecommendShop,
  updateControlMode,
  updatePlayerProfile,
} from './utils/storage';

export default function App() {
  const [saveData, setSaveData] = useState<GameSaveData>(() => loadSaveData());
  const [isAutostart] = useState<boolean>(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      return params.get('autostart') === '1';
    }
    return false;
  });
  const [phase, setPhase] = useState<AppPhase>(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      if (params.get('autostart') === '1') return 'map';
    }
    return saveData.introCompleted ? 'map' : 'intro';
  });
  const [activeTab, setActiveTab] = useState<NavTab>('map');
  const [activeLevelId, setActiveLevelId] = useState<number>(1);
  const [showOnboarding, setShowOnboarding] = useState<boolean>(false);
  const [showTour, setShowTour] = useState<boolean>(false);

  useEffect(() => {
    preloadCharacterImages();
    sfx.setMuted(saveData.muted);
    if (saveData.muted) {
      sfx.stopMapMusic();
      sfx.stopLevelMusic();
      sfx.stopWeddingMusic();
    }
  }, [saveData.muted]);

  useEffect(() => {
    persistSaveData(saveData);
  }, [saveData]);

  useEffect(() => {
    const shouldPlayMapMusic =
      phase === 'map' &&
      activeTab === 'map' &&
      !saveData.muted &&
      !showOnboarding;

    if (shouldPlayMapMusic) {
      sfx.startMapMusic();
      const wakeAudio = () => {
        sfx.unlockAudio();
      };
      window.addEventListener('pointerdown', wakeAudio, { once: true });
      window.addEventListener('keydown', wakeAudio, { once: true });
      return () => {
        window.removeEventListener('pointerdown', wakeAudio);
        window.removeEventListener('keydown', wakeAudio);
        sfx.stopMapMusic();
      };
    }

    sfx.stopMapMusic();
    return undefined;
  }, [phase, activeTab, saveData.muted, showOnboarding]);

  useEffect(() => {
    if (phase === 'intro') {
      document.body.dataset.state = 'title';
    } else if (phase === 'map') {
      document.body.dataset.state = 'map';
    } else if (phase === 'wedding') {
      document.body.dataset.state = 'wedding';
    }
  }, [phase]);

  const handleToggleMute = useCallback(() => {
    setSaveData((prev) => {
      const nextMuted = !prev.muted;
      sfx.setMuted(nextMuted);
      if (nextMuted) {
        sfx.stopMapMusic();
        sfx.stopLevelMusic();
        sfx.stopWeddingMusic();
      }
      return { ...prev, muted: nextMuted };
    });
  }, []);

  const handleIntroComplete = useCallback(() => {
    setSaveData((prev) => ({ ...prev, introCompleted: true }));
    setPhase('map');
    setActiveTab('map');
    if (!saveData.profileOnboarded) {
      setShowOnboarding(true);
    } else if (!saveData.tutorialCompleted && !isAutostart) {
      setShowTour(true);
    }
  }, [saveData.profileOnboarded, saveData.tutorialCompleted, isAutostart]);

  const handleOnboardingComplete = useCallback(
    (patch: Partial<PlayerProfile>) => {
      setSaveData((prev) => ({
        ...updatePlayerProfile(prev, patch),
        profileOnboarded: true,
      }));
      setShowOnboarding(false);
      if (!isAutostart) {
        setShowTour(true);
      }
    },
    [isAutostart]
  );

  const handleTourComplete = useCallback(() => {
    setShowTour(false);
    setSaveData((prev) => ({ ...prev, tutorialCompleted: true }));
    sfx.pickup();
  }, []);

  const handleUpdateProfile = useCallback((patch: Partial<PlayerProfile>) => {
    setSaveData((prev) => updatePlayerProfile(prev, patch));
  }, []);

  const handleChangeControlMode = useCallback((mode: ControlMode) => {
    setSaveData((prev) => updateControlMode(prev, mode));
  }, []);

  const handleBuyWeapon = useCallback((id: WeaponId) => {
    setSaveData((prev) => purchaseWeapon(prev, id));
  }, []);

  const handleEquipWeapon = useCallback((id: WeaponId) => {
    setSaveData((prev) => equipWeapon(prev, id));
  }, []);

  const handleBuyArmor = useCallback((id: ArmorId) => {
    setSaveData((prev) => purchaseArmor(prev, id));
  }, []);

  const handleEquipArmor = useCallback((id: ArmorId) => {
    setSaveData((prev) => equipArmor(prev, id));
  }, []);

  const handleRepairArmor = useCallback(() => {
    setSaveData((prev) => repairArmor(prev));
  }, []);

  const handleDamageArmor = useCallback((amount = 1) => {
    setSaveData((prev) => applyArmorDamage(prev, amount));
  }, []);

  const handleBuyItem = useCallback((id: ShopItemId) => {
    setSaveData((prev) => purchaseShopItem(prev, id));
  }, []);

  const handleConsumeItem = useCallback((id: ShopItemId) => {
    setSaveData((prev) => consumeShopItem(prev, id));
  }, []);

  const handleBuyPet = useCallback((id: PetId) => {
    setSaveData((prev) => purchasePet(prev, id));
  }, []);

  const handleEquipPet = useCallback((id: PetId | null) => {
    setSaveData((prev) => equipPet(prev, id));
  }, []);

  const handleDismissWeaponHint = useCallback(() => {
    setSaveData((prev) =>
      prev.weaponSwitchHintSeen ? prev : { ...prev, weaponSwitchHintSeen: true }
    );
  }, []);

  const handleCollectStars = useCallback((amount = 1) => {
    setSaveData((prev) => addStarCoins(prev, amount));
  }, []);

  const handleSelectLevel = useCallback((levelId: number) => {
    setActiveLevelId(levelId);
    setPhase('playing');
  }, []);

  const handleWinLevel = useCallback(
    (levelId: number, score: number, durationSec: number) => {
      setSaveData((prev) => applyLevelWin(prev, levelId, score, durationSec));
    },
    []
  );

  const handleAttemptLevel = useCallback(
    (levelId: number, score: number, durationSec: number) => {
      setSaveData((prev) => applyLevelAttempt(prev, levelId, score, durationSec));
    },
    []
  );

  const handleOpenShopFromArena = useCallback(() => {
    setPhase('map');
    setActiveTab('shop');
  }, []);

  const handleOpenWedding = useCallback(() => {
    // Strictly only accessible if Boss 20 has been defeated
    setSaveData((prev) => {
      if (prev.simonRescued) {
        setPhase('wedding');
      }
      return prev;
    });
  }, []);

  const handleResetProgress = useCallback(() => {
    const fresh = createDefaultSaveData();
    setSaveData(fresh);
    persistSaveData(fresh);
    setShowTour(false);
    setActiveTab('map');
    setPhase('intro');
  }, []);

  const recommendShopGlobal = hasAnyShopRecommendation(saveData);
  const brokenArmorGlobal = isArmorBroken(saveData);

  return (
    <main className="w-full h-full bg-[#f7ecde] text-[#3c241d] overflow-hidden">
      {phase === 'intro' && (
        <IntroCastleScene
          muted={saveData.muted}
          onToggleMute={handleToggleMute}
          onComplete={handleIntroComplete}
        />
      )}

      {phase === 'map' && (
        <div className="relative w-full h-full">
          {activeTab === 'map' && (
            <VerticalWorldMap
              saveData={saveData}
              onSelectLevel={handleSelectLevel}
              onToggleMute={handleToggleMute}
              onChangeControlMode={handleChangeControlMode}
              onOpenShop={() => setActiveTab('shop')}
              onOpenWedding={handleOpenWedding}
            />
          )}
          {activeTab === 'shop' && (
            <ShopView
              saveData={saveData}
              onBuyWeapon={handleBuyWeapon}
              onEquipWeapon={handleEquipWeapon}
              onBuyArmor={handleBuyArmor}
              onEquipArmor={handleEquipArmor}
              onRepairArmor={handleRepairArmor}
              onBuyItem={handleBuyItem}
              onBuyPet={handleBuyPet}
              onEquipPet={handleEquipPet}
            />
          )}
          {activeTab === 'profile' && (
            <ProfileView
              saveData={saveData}
              onUpdateProfile={handleUpdateProfile}
              onChangeControlMode={handleChangeControlMode}
              onResetProgress={handleResetProgress}
            />
          )}
          {activeTab === 'heroes' && <HeroesDossierView saveData={saveData} />}

          <BottomNav
            activeTab={activeTab}
            onSelectTab={setActiveTab}
            recommendShop={recommendShopGlobal}
            shopBrokenArmor={brokenArmorGlobal}
          />

          {showOnboarding && (
            <ProfileOnboardingModal
              initialProfile={saveData.profile}
              onComplete={handleOnboardingComplete}
            />
          )}

          {!showOnboarding && showTour && activeTab === 'map' && (
            <OnboardingTourOverlay onComplete={handleTourComplete} />
          )}
        </div>
      )}

      {phase === 'playing' && (
        <GameArena
          levelId={activeLevelId}
          profile={saveData.profile}
          simonRescued={saveData.simonRescued}
          muted={saveData.muted}
          starCoins={saveData.starCoins}
          unlockedWeapons={saveData.unlockedWeapons}
          equippedWeapon={saveData.equippedWeapon}
          equippedArmor={saveData.equippedArmor}
          armorDurability={saveData.armorDurability}
          armorMaxDurability={saveData.armorMaxDurability}
          equippedPet={saveData.equippedPet}
          inventory={saveData.inventory}
          recommendShop={shouldRecommendShop(saveData, activeLevelId)}
          weaponSwitchHintSeen={Boolean(saveData.weaponSwitchHintSeen)}
          controlMode={saveData.controlMode}
          onToggleMute={handleToggleMute}
          onSelectWeapon={handleEquipWeapon}
          onChangeControlMode={handleChangeControlMode}
          onCollectStars={handleCollectStars}
          onDamageArmor={handleDamageArmor}
          onConsumeItem={handleConsumeItem}
          onDismissWeaponHint={handleDismissWeaponHint}
          onWinLevel={handleWinLevel}
          onAttemptLevel={handleAttemptLevel}
          onNextLevel={(nextId) => setActiveLevelId(nextId)}
          onOpenShop={handleOpenShopFromArena}
          onOpenWedding={handleOpenWedding}
          onExitToMap={() => setPhase('map')}
        />
      )}

      {phase === 'wedding' && (
        <WeddingScene
          profile={saveData.profile}
          muted={saveData.muted}
          onExitToMap={() => {
            setPhase('map');
            setActiveTab('map');
          }}
        />
      )}
    </main>
  );
}
