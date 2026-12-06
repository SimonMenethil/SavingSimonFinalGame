import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Bomb,
  ChevronLeft,
  ChevronRight,
  Cross,
  Flame,
  Gamepad2,
  Hand,
  Heart,
  Mail,
  Pause,
  Play,
  RotateCcw,
  Shield,
  ShoppingBag,
  Sparkles,
  Star,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { CHARACTERS } from '../data/characters';
import { LEVELS } from '../data/levels';
import { ARMORS_BY_ID, SHOP_WEAPONS, WEAPON_ENABLED_LEVEL_IDS, WEAPONS_BY_ID } from '../data/weapons';
import { createMiniGame } from '../game/engine';
import { getArenaDimensions } from '../game/engine/helpers';
import { InputState, MiniGameInstance } from '../game/engine/types';
import {
  ArmorId,
  CharacterId,
  ControlMode,
  HudSnapshot,
  PetId,
  PlayState,
  PlayerProfile,
  ShopItemId,
  WeaponId,
} from '../types/game';
import { sfx } from '../utils/audio';
import { ParticlePool, ShakeController } from '../utils/particles';
import { CharacterAvatar } from './CharacterAvatar';
import { PlayerAvatarBadge } from './PlayerAvatarBadge';
import { WeaponSvgIcon } from './ShopView';
import { VirtualJoystick } from './VirtualJoystick';

interface GameArenaProps {
  levelId: number;
  profile: PlayerProfile;
  simonRescued: boolean;
  muted: boolean;
  starCoins: number;
  unlockedWeapons: WeaponId[];
  equippedWeapon: WeaponId;
  equippedArmor: ArmorId | null;
  armorDurability: number;
  armorMaxDurability: number;
  equippedPet: PetId | null;
  inventory: Record<ShopItemId, number>;
  recommendShop: boolean;
  weaponSwitchHintSeen: boolean;
  controlMode: ControlMode;
  onToggleMute: () => void;
  onSelectWeapon: (id: WeaponId) => void;
  onChangeControlMode: (mode: ControlMode) => void;
  onCollectStars: (amount?: number) => void;
  onDamageArmor: (amount?: number) => void;
  onConsumeItem: (id: ShopItemId) => void;
  onDismissWeaponHint: () => void;
  onWinLevel: (levelId: number, score: number, durationSec: number) => void;
  onAttemptLevel: (levelId: number, score: number, durationSec: number) => void;
  onNextLevel: (nextId: number) => void;
  onOpenShop: () => void;
  onOpenWedding: () => void;
  onExitToMap: () => void;
}


export const GameArena: React.FC<GameArenaProps> = ({
  levelId,
  profile,
  simonRescued,
  muted,
  starCoins,
  unlockedWeapons,
  equippedWeapon,
  equippedArmor,
  armorMaxDurability,
  equippedPet,
  inventory,
  recommendShop,
  weaponSwitchHintSeen,
  controlMode,
  onToggleMute,
  onSelectWeapon,
  onChangeControlMode,
  onCollectStars,
  onConsumeItem,
  onDismissWeaponHint,
  onWinLevel,
  onAttemptLevel,
  onNextLevel,
  onOpenShop,
  onOpenWedding,
  onExitToMap,
}) => {
  const level = LEVELS.find((l) => l.id === levelId) || LEVELS[0];
  const isBoss = level.id === 10 || level.id === 15 || level.id === 20;
  const initialHearts = isBoss || level.id === 19 ? 7 : level.id === 17 ? 6 : level.id === 16 ? 5 : 3;
  const [arenaDims, setArenaDims] = useState(() =>
    getArenaDimensions(
      typeof window !== 'undefined' ? window.innerWidth : 420,
      typeof window !== 'undefined' ? window.innerHeight : 620
    )
  );
  const [isCompactLandscape, setIsCompactLandscape] = useState(() =>
    typeof window !== 'undefined'
      ? window.innerWidth > window.innerHeight && window.innerHeight <= 560
      : false
  );
  useEffect(() => {
    const updateLayout = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      const next = getArenaDimensions(w, h);
      setArenaDims((prev) =>
        prev.width === next.width && prev.height === next.height ? prev : next
      );
      setIsCompactLandscape(w > h && h <= 560);
    };
    const onOrientation = () => {
      updateLayout();
      setTimeout(updateLayout, 100);
    };
    window.addEventListener('resize', updateLayout);
    window.addEventListener('orientationchange', onOrientation);
    return () => {
      window.removeEventListener('resize', updateLayout);
      window.removeEventListener('orientationchange', onOrientation);
    };
  }, []);
  const [playState, setPlayState] = useState<PlayState>('playing');
  const [runSeed, setRunSeed] = useState(0);
  const [finalScore, setFinalScore] = useState(0);
  const [loseReason, setLoseReason] = useState('');
  const [hud, setHud] = useState<HudSnapshot>({
    score: 0,
    target: 10,
    progressLabel: level.goalText,
    hp: initialHearts,
    maxHp: initialHearts,
  });

  // Slow letter unseal state after defeating Boss 20
  const [letterStage, setLetterStage] = useState<'sealed' | 'unsealing' | 'open'>('sealed');
  const [unsealProgress, setUnsealProgress] = useState(0);

  // Per-run weapon remaining shots & active duration tracking
  const [weaponAmmoHud, setWeaponAmmoHud] = useState<string>('∞');
  const buildInitialCharges = useCallback((): Record<WeaponId, number> => {
    return SHOP_WEAPONS.reduce((acc, w) => {
      acc[w.id] = w.mode === 'unlimited' ? 999 : w.amount;
      return acc;
    }, {} as Record<WeaponId, number>);
  }, []);
  const runWeaponChargesRef = useRef<Record<WeaponId, number>>(buildInitialCharges());
  const equippedWeaponRef = useRef<WeaponId>(equippedWeapon);
  const unlockedWeaponsRef = useRef<WeaponId[]>(unlockedWeapons);

  // Live per-round armor & item refs for 60fps loop (armor auto-restores after each round)
  const initialRoundArmor = equippedArmor
    ? (ARMORS_BY_ID[equippedArmor]?.maxDurability ?? armorMaxDurability)
    : 0;
  const [runArmorDurability, setRunArmorDurability] = useState<number>(initialRoundArmor);
  const armorStateRef = useRef({
    hasArmor: equippedArmor !== null,
    current: initialRoundArmor,
    max: initialRoundArmor,
  });
  const equippedPetRef = useRef<PetId | null>(equippedPet);
  const usedItemQueueRef = useRef<ShopItemId[]>([]);
  const inventoryRef = useRef(inventory);

  useEffect(() => {
    equippedWeaponRef.current = equippedWeapon;
  }, [equippedWeapon]);

  useEffect(() => {
    unlockedWeaponsRef.current = unlockedWeapons;
  }, [unlockedWeapons]);

  useEffect(() => {
    const maxDur = equippedArmor
      ? (ARMORS_BY_ID[equippedArmor]?.maxDurability ?? armorMaxDurability)
      : 0;
    armorStateRef.current = {
      hasArmor: equippedArmor !== null,
      current: maxDur,
      max: maxDur,
    };
    setRunArmorDurability(maxDur);
  }, [levelId, runSeed, equippedArmor, armorMaxDurability]);

  useEffect(() => {
    equippedPetRef.current = equippedPet;
  }, [equippedPet]);

  useEffect(() => {
    inventoryRef.current = inventory;
  }, [inventory]);

  const syncWeaponHudLabel = useCallback((wId: WeaponId) => {
    const meta = WEAPONS_BY_ID[wId];
    if (!meta || meta.mode === 'unlimited') {
      setWeaponAmmoHud('∞');
      return;
    }
    const left = runWeaponChargesRef.current[wId] ?? 0;
    if (meta.mode === 'duration') {
      setWeaponAmmoHud(`${Math.max(0, left).toFixed(1)}с`);
    } else {
      setWeaponAmmoHud(`${Math.max(0, Math.ceil(left))} выстр.`);
    }
  }, []);

  // Slow letter unseal cooldown effect when Level 20 is won
  useEffect(() => {
    if (letterStage !== 'unsealing') return undefined;
    const start = performance.now();
    const durationMs = 2800;
    let raf = 0;
    const tick = (now: number) => {
      const p = Math.min(1, (now - start) / durationMs);
      setUnsealProgress(Math.round(p * 100));
      if (p >= 1) {
        setLetterStage('open');
        sfx.gateOpen();
      } else {
        raf = requestAnimationFrame(tick);
      }
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [letterStage]);

  const [npcDialogue, setNpcDialogue] = useState<{
    charId: CharacterId;
    role: 'enemy' | 'ally';
    fullQuote: string;
    speechKey: number;
  } | null>(null);
  const [npcVisible, setNpcVisible] = useState(false);
  const [revealedChars, setRevealedChars] = useState(0);
  const hideTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastQuoteRef = useRef<string | null>(null);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const playStateRef = useRef<PlayState>('playing');
  const profileRef = useRef(profile);
  const callbacksRef = useRef({
    onWinLevel,
    onAttemptLevel,
    onCollectStars,
    onSelectWeapon,
    onConsumeItem,
  });
  const activeTimeRef = useRef(0);

  useEffect(() => {
    playStateRef.current = playState;
    document.body.dataset.state =
      playState === 'playing'
        ? 'playing'
        : playState === 'paused'
        ? 'paused'
        : 'gameover';
  }, [playState]);

  // Custom procedural soundtrack per level (1..20)
  useEffect(() => {
    if (playState === 'playing' && !muted) {
      sfx.unlockAudio();
      sfx.startLevelMusic(level.id);
      return () => {
        sfx.stopLevelMusic();
      };
    }
    sfx.stopLevelMusic();
    return undefined;
  }, [level.id, playState, muted]);

  useEffect(() => {
    profileRef.current = profile;
  }, [profile]);

  useEffect(() => {
    callbacksRef.current = {
      onWinLevel,
      onAttemptLevel,
      onCollectStars,
      onSelectWeapon,
      onConsumeItem,
    };
  }, [
    onWinLevel,
    onAttemptLevel,
    onCollectStars,
    onSelectWeapon,
    onConsumeItem,
  ]);

  const inputRef = useRef<InputState>({
    heldKeys: new Set(),
    justPressedKeys: new Set(),
    pointerDown: false,
    pointerJustPressed: false,
    pointerJustReleased: false,
    pointerX: 210,
    pointerY: 310,
    pointerPrevX: 210,
    pointerPrevY: 310,
    swipeDx: 0,
    swipeDy: 0,
    swipeDir: null,
    actionButtonJustPressed: false,
    actionButtonHeld: false,
    shieldButtonJustPressed: false,
    shieldButtonHeld: false,
    virtualMoveX: 0,
    virtualMoveY: 0,
  });

  const lastSpeakerRef = useRef<'enemy' | 'ally'>('ally');
  const isBossLevel = level.id === 10 || level.id === 15 || level.id === 20;

  const triggerNpcLine = useCallback(
    (forcedRole?: 'enemy' | 'ally', customQuote?: string) => {
      if (isBossLevel && forcedRole === 'enemy') return;

      let chosenId: CharacterId | null = null;
      if (isBossLevel) {
        chosenId = level.allyId;
      } else if (forcedRole === 'ally' && level.allyId) {
        chosenId = level.allyId;
      } else if (forcedRole === 'enemy') {
        chosenId = level.enemyId;
      } else if (level.allyId) {
        if (lastSpeakerRef.current === 'enemy') {
          chosenId = level.allyId;
          lastSpeakerRef.current = 'ally';
        } else {
          chosenId = level.enemyId;
          lastSpeakerRef.current = 'enemy';
        }
      } else {
        chosenId = level.npcId;
      }

      if (!chosenId) return;
      const info = CHARACTERS[chosenId];
      let fullQuote = customQuote;
      if (!fullQuote) {
        const pool =
          info.quotes.length > 1
            ? info.quotes.filter((q) => q !== lastQuoteRef.current)
            : info.quotes;
        fullQuote = pool[Math.floor(Math.random() * pool.length)];
      }
      lastQuoteRef.current = fullQuote;
      if (hideTimerRef.current) clearTimeout(hideTimerRef.current);

      setRevealedChars(Math.min(2, fullQuote.length));
      setNpcVisible(true);
      setNpcDialogue((prev) => ({
        charId: chosenId!,
        role: info.role === 'ally' ? 'ally' : 'enemy',
        fullQuote,
        speechKey: (prev?.speechKey ?? 0) + 1,
      }));
      sfx.npcSpeak();

      hideTimerRef.current = setTimeout(() => {
        setNpcVisible(false);
      }, 8500);
    },
    [isBossLevel, level.allyId, level.enemyId, level.npcId]
  );

  useEffect(() => {
    if (!npcDialogue || !npcVisible) return;
    if (revealedChars >= npcDialogue.fullQuote.length) return;
    const t = setTimeout(() => {
      setRevealedChars((c) => Math.min(npcDialogue.fullQuote.length, c + 1));
    }, 34);
    return () => clearTimeout(t);
  }, [npcDialogue, npcVisible, revealedChars]);

  const handleUseItem = useCallback((id: ShopItemId) => {
    if (playStateRef.current !== 'playing') return;
    if ((inventoryRef.current?.[id] ?? 0) <= 0) return;
    usedItemQueueRef.current.push(id);
    callbacksRef.current.onConsumeItem(id);
  }, []);

  useEffect(() => {
    const boss = level.id === 10 || level.id === 15 || level.id === 20;
    const hearts = boss || level.id === 19 ? 7 : level.id === 17 ? 6 : level.id === 16 ? 5 : 3;
    setPlayState('playing');
    setLoseReason('');
    setFinalScore(0);
    setLetterStage('sealed');
    setUnsealProgress(0);
    usedItemQueueRef.current = [];
    setHud({
      score: 0,
      target: 10,
      progressLabel: level.goalText,
      hp: hearts,
      maxHp: hearts,
    });
    runWeaponChargesRef.current = buildInitialCharges();
    syncWeaponHudLabel(equippedWeaponRef.current);

    setNpcDialogue(null);
    setNpcVisible(false);
    lastQuoteRef.current = null;
    lastSpeakerRef.current = 'ally';
    activeTimeRef.current = 0;

    let iv: ReturnType<typeof setInterval> | null = null;
    const initialDelay = setTimeout(() => {
      if (playStateRef.current === 'playing') {
        triggerNpcLine();
      }
      iv = setInterval(() => {
        if (playStateRef.current !== 'playing') return;
        triggerNpcLine();
      }, 14000);
    }, 2600);

    return () => {
      clearTimeout(initialDelay);
      if (iv) clearInterval(iv);
      if (hideTimerRef.current) clearTimeout(hideTimerRef.current);
    };
  }, [levelId, runSeed, level.id, level.goalText, triggerNpcLine, buildInitialCharges, syncWeaponHudLabel]);

  useEffect(() => {
    syncWeaponHudLabel(equippedWeapon);
  }, [equippedWeapon, syncWeaponHudLabel]);

  // Main 60fps Canvas Loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const particles = new ParticlePool(280);
    const shake = new ShakeController();
    let hitstopTimer = 0;

    const arenaW = arenaDims.width;
    const arenaH = arenaDims.height;

    const inp = inputRef.current;
    inp.heldKeys.clear();
    inp.justPressedKeys.clear();
    inp.pointerDown = false;
    inp.pointerJustPressed = false;
    inp.pointerJustReleased = false;
    inp.pointerX = arenaW / 2;
    inp.pointerY = arenaH / 2;
    inp.pointerPrevX = arenaW / 2;
    inp.pointerPrevY = arenaH / 2;
    inp.swipeDir = null;
    inp.actionButtonJustPressed = false;
    inp.actionButtonHeld = false;
    inp.shieldButtonJustPressed = false;
    inp.shieldButtonHeld = false;
    inp.virtualMoveX = 0;
    inp.virtualMoveY = 0;

    let lastHudEmit = 0;
    let lastWeaponSync = 0;
    let game: MiniGameInstance;

    const pickFallbackWeapon = (spentId: WeaponId): WeaponId =>
      unlockedWeaponsRef.current.find((wId) => {
        if (wId === spentId) return false;
        const m = WEAPONS_BY_ID[wId];
        return m && (m.mode === 'unlimited' || (runWeaponChargesRef.current[wId] ?? 0) > 0);
      }) ?? 'poop_basic';

    const weaponController = {
      get activeId() {
        return equippedWeaponRef.current;
      },
      fireAndConsume(): WeaponId | null {
        const id = equippedWeaponRef.current;
        const meta = WEAPONS_BY_ID[id];
        if (!meta || meta.mode === 'unlimited') return id;
        const left = runWeaponChargesRef.current[id] ?? 0;
        if (left <= 0) {
          const fallback = pickFallbackWeapon(id);
          const fallbackMeta = WEAPONS_BY_ID[fallback];
          if (
            fallback === id ||
            (fallbackMeta &&
              fallbackMeta.mode !== 'unlimited' &&
              (runWeaponChargesRef.current[fallback] ?? 0) <= 0)
          ) {
            syncWeaponHudLabel(id);
            return null;
          }
          equippedWeaponRef.current = fallback;
          callbacksRef.current.onSelectWeapon(fallback);
          syncWeaponHudLabel(fallback);
          return fallback;
        }
        if (meta.mode === 'shots') {
          const next = Math.max(0, left - 1);
          runWeaponChargesRef.current[id] = next;
          syncWeaponHudLabel(id);
          if (next <= 0) {
            const fallback = pickFallbackWeapon(id);
            if (fallback !== id) {
              const fallbackMeta = WEAPONS_BY_ID[fallback];
              if (
                !fallbackMeta ||
                fallbackMeta.mode === 'unlimited' ||
                (runWeaponChargesRef.current[fallback] ?? 0) > 0
              ) {
                equippedWeaponRef.current = fallback;
                callbacksRef.current.onSelectWeapon(fallback);
                syncWeaponHudLabel(fallback);
              }
            }
          }
        }
        return id;
      },
      tick(dt: number) {
        const id = equippedWeaponRef.current;
        const meta = WEAPONS_BY_ID[id];
        if (!meta || meta.mode !== 'duration') return;
        const left = runWeaponChargesRef.current[id] ?? 0;
        if (left <= 0) return;
        const next = Math.max(0, left - dt);
        runWeaponChargesRef.current[id] = next;
        const now = performance.now();
        if (now - lastWeaponSync > 90 || next === 0) {
          lastWeaponSync = now;
          syncWeaponHudLabel(id);
        }
        if (next <= 0) {
          const fallback = pickFallbackWeapon(id);
          equippedWeaponRef.current = fallback;
          callbacksRef.current.onSelectWeapon(fallback);
          syncWeaponHudLabel(fallback);
        }
      },
    };

    const engineCtx = {
      width: arenaW,
      height: arenaH,
      level,
      get profile() {
        return profileRef.current;
      },
      get equippedPet() {
        return equippedPetRef.current;
      },
      particles,
      shake,
      weapon: weaponController,
      tryAbsorbArmorHit(): boolean {
        const a = armorStateRef.current;
        if (!a.hasArmor || a.current <= 0) return false;
        a.current = Math.max(0, a.current - 1);
        setRunArmorDurability(a.current);
        if (a.current === 0) {
          sfx.armorBreak();
        } else {
          sfx.armorBlock();
        }
        return true;
      },
      getArmorState() {
        const a = armorStateRef.current;
        return {
          current: a.current,
          max: a.max,
          broken: a.hasArmor && a.current <= 0,
        };
      },
      pollUsedItem(): ShopItemId | null {
        if (usedItemQueueRef.current.length === 0) return null;
        return usedItemQueueRef.current.shift() ?? null;
      },
      hitstop(duration: number) {
        hitstopTimer = Math.max(hitstopTimer, duration);
      },
      callbacks: {
        onHudUpdate(snap: HudSnapshot) {
          const now = performance.now();
          if (now - lastHudEmit > 80) {
            lastHudEmit = now;
            setHud(snap);
          }
        },
        onWin(score: number) {
          if (playStateRef.current !== 'playing') return;
          playStateRef.current = 'victory';
          setFinalScore(Math.round(score));
          setPlayState('victory');
          sfx.victory();
          callbacksRef.current.onWinLevel(
            level.id,
            score,
            activeTimeRef.current
          );
        },
        onLose(score: number, detail: string) {
          if (playStateRef.current !== 'playing') return;
          playStateRef.current = 'gameover';
          setFinalScore(Math.round(score));
          setLoseReason(detail);
          setPlayState('gameover');
          sfx.defeat();
          callbacksRef.current.onAttemptLevel(
            level.id,
            score,
            activeTimeRef.current
          );
        },
        onCameoTrigger: triggerNpcLine,
        onStarPickup(amount = 1) {
          callbacksRef.current.onCollectStars(amount);
        },
      },
    };

    game = createMiniGame(level.id, engineCtx);

    const toArenaCoords = (clientX: number, clientY: number) => {
      const rect = canvas.getBoundingClientRect();
      const x = ((clientX - rect.left) / Math.max(1, rect.width)) * arenaW;
      const y = ((clientY - rect.top) / Math.max(1, rect.height)) * arenaH;
      return { x, y };
    };

    let swipeStartX = 0;
    let swipeStartY = 0;

    const onPointerDown = (e: PointerEvent) => {
      if (playStateRef.current !== 'playing') return;
      if (e.button === 2) {
        inp.shieldButtonJustPressed = true;
        inp.shieldButtonHeld = true;
        return;
      }
      const pt = toArenaCoords(e.clientX, e.clientY);
      inp.pointerDown = true;
      inp.pointerJustPressed = true;
      inp.pointerX = pt.x;
      inp.pointerY = pt.y;
      inp.pointerPrevX = pt.x;
      inp.pointerPrevY = pt.y;
      swipeStartX = pt.x;
      swipeStartY = pt.y;
    };

    const onPointerMove = (e: PointerEvent) => {
      const pt = toArenaCoords(e.clientX, e.clientY);
      inp.pointerX = pt.x;
      inp.pointerY = pt.y;
      if (inp.pointerDown) {
        const dx = pt.x - swipeStartX;
        const dy = pt.y - swipeStartY;
        if (Math.hypot(dx, dy) > 26) {
          if (Math.abs(dx) > Math.abs(dy)) {
            inp.swipeDir = dx > 0 ? 'right' : 'left';
          } else {
            inp.swipeDir = dy > 0 ? 'down' : 'up';
          }
          swipeStartX = pt.x;
          swipeStartY = pt.y;
        }
      }
    };

    const onPointerUp = () => {
      inp.pointerDown = false;
      inp.pointerJustReleased = true;
      inp.shieldButtonHeld = false;
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Escape' || e.code === 'KeyP') {
        setPlayState((prev) =>
          prev === 'playing' ? 'paused' : prev === 'paused' ? 'playing' : prev
        );
        return;
      }
      if (e.code === 'KeyM') {
        onToggleMute();
        return;
      }
      if (e.code === 'Digit1' || e.code === 'KeyB') {
        handleUseItem('bomb');
        return;
      }
      if (e.code === 'Digit2' || e.code === 'KeyH') {
        handleUseItem('medkit');
        return;
      }
      if (e.code === 'Digit3' || e.code === 'KeyT') {
        handleUseItem('turret');
        return;
      }
      if (e.code === 'KeyR' && playStateRef.current !== 'playing') {
        setRunSeed((s) => s + 1);
        return;
      }
      if (
        ['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(
          e.code
        )
      ) {
        e.preventDefault();
      }
      if (!inp.heldKeys.has(e.code)) {
        inp.justPressedKeys.add(e.code);
      }
      inp.heldKeys.add(e.code);
    };

    const onKeyUp = (e: KeyboardEvent) => {
      inp.heldKeys.delete(e.code);
    };

    const clearInputs = () => {
      inp.heldKeys.clear();
      inp.justPressedKeys.clear();
      inp.pointerDown = false;
      inp.actionButtonHeld = false;
      inp.shieldButtonHeld = false;
      inp.virtualMoveX = 0;
      inp.virtualMoveY = 0;
    };

    canvas.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerUp);
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', clearInputs);
    document.addEventListener('visibilitychange', clearInputs);

    let raf = 0;
    let lastTime = performance.now();

    const loop = (now: number) => {
      const rawDt = (now - lastTime) / 1000;
      lastTime = now;
      const dt = Math.min(0.05, Math.max(0.001, rawDt));

      if (playStateRef.current === 'playing') {
        activeTimeRef.current += dt;
        weaponController.tick(dt);
        if (hitstopTimer > 0) {
          hitstopTimer = Math.max(0, hitstopTimer - dt);
        } else {
          game.update(dt, inp, engineCtx);
        }
        particles.update(dt);
        shake.update(dt);
      }

      inp.justPressedKeys.clear();
      inp.pointerJustPressed = false;
      inp.pointerJustReleased = false;
      inp.swipeDir = null;
      inp.actionButtonJustPressed = false;
      inp.shieldButtonJustPressed = false;
      inp.pointerPrevX = inp.pointerX;
      inp.pointerPrevY = inp.pointerY;

      ctx.save();
      ctx.fillStyle = level.themeBg;
      ctx.fillRect(0, 0, arenaW, arenaH);

      const shakeOff = shake.getOffset(11);
      ctx.translate(shakeOff.x, shakeOff.y);
      game.render(ctx, engineCtx);
      particles.draw(ctx);
      ctx.restore();

      raf = requestAnimationFrame(loop);
    };

    raf = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(raf);
      canvas.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerUp);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', clearInputs);
      document.removeEventListener('visibilitychange', clearInputs);
    };
  }, [level, runSeed, arenaDims.width, arenaDims.height, onToggleMute, triggerNpcLine, syncWeaponHudLabel, handleUseItem]);

  const setVirtualMove = (x: number, y: number) => {
    inputRef.current.virtualMoveX = x;
    inputRef.current.virtualMoveY = y;
  };

  const cycleWeapon = (delta: -1 | 1) => {
    onDismissWeaponHint();
    const list = unlockedWeapons.filter((wId) => {
      const m = WEAPONS_BY_ID[wId];
      return m && (m.mode === 'unlimited' || (runWeaponChargesRef.current[wId] ?? 0) > 0);
    });
    if (list.length <= 1) {
      sfx.knock();
      return;
    }
    const idx = Math.max(0, list.indexOf(equippedWeapon));
    const nextIdx = (idx + delta + list.length) % list.length;
    const nextId = list[nextIdx];
    equippedWeaponRef.current = nextId;
    onSelectWeapon(nextId);
    syncWeaponHudLabel(nextId);
    sfx.weaponSwitch();
  };

  const showMovement = [5, 6, 7, 8, 10, 11, 12, 13, 14, 15, 16, 17, 19, 20].includes(level.id);
  const showWeaponSwitcher = WEAPON_ENABLED_LEVEL_IDS.includes(level.id);
  const showTacticalItems =
    [6, 7, 10, 11, 15, 16, 17, 19, 20].includes(level.id) &&
    ((inventory?.bomb ?? 0) > 0 ||
      (inventory?.medkit ?? 0) > 0 ||
      (inventory?.turret ?? 0) > 0);
  const armorBroken = equippedArmor !== null && runArmorDurability <= 0;

  const npcSpeakerName = npcDialogue
    ? npcDialogue.charId === 'benzi' && !simonRescued
      ? 'Бензи (таинственный друг)'
      : CHARACTERS[npcDialogue.charId].name
    : '';

  const bossHudTitle =
    level.id === 10
      ? `БОСС ПОЛЯНА · ФАЗА ${hud.bossPhase ?? 1}`
      : level.id === 15
      ? `БОСС МУЖЛАН · ФАЗА ${hud.bossPhase ?? 1}`
      : `ЛОРД МЫШЬ · ФАЗА ${hud.bossPhase ?? 1}`;

  const actionLabel =
    level.id === 20
      ? 'Залп'
      : level.id === 10
      ? 'Залп'
      : level.id === 15
      ? 'Залп'
      : level.id === 8
      ? 'Прыжок'
      : level.id === 11
      ? 'Бросок'
      : level.id === 14
      ? 'Весло'
      : level.id === 16
      ? 'Залп'
      : level.id === 19
      ? 'Залп'
      : level.id === 6
      ? 'Рывок'
      : level.id === 7
      ? 'Щит'
      : level.id === 9
      ? 'Крюк'
      : level.id === 17
      ? 'Выстрел'
      : 'Действие';

  const currentWeaponMeta = WEAPONS_BY_ID[equippedWeapon] ?? WEAPONS_BY_ID.poop_basic;

  return (
    <div
      className="relative w-full h-full flex flex-col items-center justify-between overflow-hidden select-none"
      style={{
        background:
          'radial-gradient(ellipse at 50% 28%, #4d2e28 0%, #2b1916 62%, #190e0d 100%)',
      }}
    >
      {/* Top World-Matched HUD Strip */}
      <div
        className={`w-full max-w-4xl md:max-w-[1120px] flex items-center justify-between gap-1.5 sm:gap-2 z-20 shrink-0 ${
          isCompactLandscape
            ? 'px-3 pt-1 pb-0.5 pl-[max(0.75rem,env(safe-area-inset-left))] pr-[max(0.75rem,env(safe-area-inset-right))]'
            : 'px-2 sm:px-3 pt-1.5 sm:pt-2 pb-1'
        }`}
      >
        <div className="flex items-center gap-1.5 sm:gap-2 min-w-0 flex-1">
          <PlayerAvatarBadge
            profile={profile}
            size={isCompactLandscape ? 26 : 32}
            showBadge={false}
          />
          <div className="min-w-0">
            <p className="text-[10px] sm:text-[11px] font-bold text-[#fbe1b6] font-tabular truncate">
              Ур. {level.id}
              <span className="hidden sm:inline"> · {level.subtitle}</span>
            </p>
            <p
              className={`${
                isCompactLandscape ? 'text-[11px]' : 'text-[11px] sm:text-sm'
              } font-extrabold text-[#fffaf2] truncate`}
            >
              {level.title}
            </p>
          </div>
        </div>

        {/* Inline compact Boss HP bar in landscape mode so it doesn't eat vertical canvas height */}
        {isCompactLandscape && isBossLevel && hud.bossMaxHp && hud.bossPhase !== 4 && (
          <div className="w-36 sm:w-44 shrink-0 px-1">
            <div className="flex justify-between text-[9px] font-bold text-[#ffd2d6] font-tabular leading-none mb-0.5">
              <span className="truncate">{bossHudTitle}</span>
              <span>
                {hud.bossHp}/{hud.bossMaxHp}
              </span>
            </div>
            <div className="h-2 w-full rounded-full bg-[#543630] overflow-hidden border border-[#f59ea5]/45">
              <div
                className="h-full transition-all duration-150 bg-[#ef6b77]"
                style={{
                  width: `${Math.max(
                    0,
                    Math.min(100, ((hud.bossHp ?? 0) / hud.bossMaxHp) * 100)
                  )}%`,
                }}
              />
            </div>
          </div>
        )}

        <div className="flex items-center gap-1 sm:gap-2 shrink-0">
          {equippedArmor && !isCompactLandscape && (
            <div
              data-testid="hud-armor-badge"
              className={`hidden sm:flex items-center gap-1 px-2 py-1 rounded-xl border text-[10px] font-extrabold font-tabular ${
                armorBroken
                  ? 'bg-[#7f1d1d] border-[#f87171] text-[#fecaca]'
                  : 'bg-[#334155] border-[#94a3b8]/50 text-[#e2e8f0]'
              }`}
              title={
                armorBroken
                  ? 'Броня сломана в этом раунде — восстановится после боя!'
                  : 'Прочность брони на этот раунд'
              }
            >
              <Shield className="w-3 h-3 shrink-0" />
              <span>
                {armorBroken
                  ? 'Сломана'
                  : `${runArmorDurability}/${armorStateRef.current.max || armorMaxDurability}`}
              </span>
            </div>
          )}

          {!isCompactLandscape && (
            <div className="hidden sm:flex items-center gap-1 px-2 py-1 rounded-xl bg-[#543630] border border-[#e3cbb3]/30 text-xs font-extrabold text-[#fde047] font-tabular">
              <Star className="w-3.5 h-3.5 fill-[#fbbf24] text-[#fbbf24]" />
              <span>{starCoins}</span>
            </div>
          )}

          <div className="flex items-center gap-0.5 shrink-0" aria-label={`Здоровье: ${hud.hp}`}>
            {Array.from({ length: hud.maxHp }).map((_, i) => (
              <Heart
                key={i}
                className={`${
                  isCompactLandscape ? 'w-3 h-3' : 'w-3 h-3 sm:w-4 sm:h-4'
                } ${
                  i < hud.hp
                    ? 'text-[#ff838e] fill-[#ff838e]'
                    : 'text-[#62433c] fill-[#62433c]'
                }`}
              />
            ))}
          </div>
          <div className="px-2 sm:px-2.5 py-0.5 sm:py-1 rounded-xl bg-[#fffaf2] border border-[#e3cbb3] text-[10px] sm:text-xs font-extrabold text-[#3c241d] font-tabular whitespace-nowrap max-w-[106px] sm:max-w-none truncate shrink-0 shadow-sm">
            {hud.progressLabel}
          </div>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onToggleMute();
            }}
            aria-label={muted ? 'Включить звук' : 'Выключить звук'}
            className={`${
              isCompactLandscape ? 'w-8 h-8' : 'w-9 h-9'
            } rounded-xl bg-[#fffaf2] border border-[#e3cbb3] border-b-[3px] border-b-[#d2b393] active:translate-y-0.5 text-[#5e3a2e] flex items-center justify-center hover:bg-[#fde7c5] cursor-pointer transition-all shadow-sm`}
          >
            {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>
          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              setPlayState((p) => (p === 'playing' ? 'paused' : 'playing'));
            }}
            aria-label="Пауза"
            className={`${
              isCompactLandscape ? 'w-8 h-8' : 'w-9 h-9'
            } rounded-xl bg-[#fffaf2] border border-[#e3cbb3] border-b-[3px] border-b-[#d2b393] active:translate-y-0.5 text-[#5e3a2e] flex items-center justify-center hover:bg-[#fde7c5] cursor-pointer transition-all shadow-sm`}
          >
            <Pause className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Boss HP bar on Boss Levels (normal portrait/desktop; in landscape it is inline in top HUD) */}
      {!isCompactLandscape && isBossLevel && hud.bossMaxHp && hud.bossPhase !== 4 && (
        <div className="w-full max-w-md md:max-w-xl px-4 mb-1 shrink-0">
          <div className="flex justify-between text-[11px] font-bold text-[#ffd2d6] mb-0.5 font-tabular">
            <span>{bossHudTitle}</span>
            <span>
              {hud.bossHp}/{hud.bossMaxHp}
            </span>
          </div>
          <div className="h-2.5 w-full rounded-full bg-[#543630] overflow-hidden border border-[#f59ea5]/45">
            <div
              className="h-full transition-all duration-150 bg-[#ef6b77]"
              style={{
                width: `${Math.max(
                  0,
                  Math.min(100, ((hud.bossHp ?? 0) / hud.bossMaxHp) * 100)
                )}%`,
              }}
            />
          </div>
        </div>
      )}

      {/* Main Arena + Animated Single NPC Dialogue */}
      <div
        className={`relative flex-1 w-full max-w-[1360px] flex items-center justify-center gap-4 min-h-0 ${
          isCompactLandscape ? 'px-1 pb-1' : 'px-1 sm:px-2'
        }`}
        style={{ containerType: 'size' }}
      >
        <div
          className="pointer-events-none absolute inset-0 opacity-28"
          style={{
            background: `radial-gradient(circle at 50% 50%, ${level.accentColor}44 0%, transparent 64%)`,
          }}
        />
        <div
          className={`relative border-2 border-[#e3cbb3]/45 shadow-[0_24px_60px_rgba(0,0,0,0.65)] shrink-0 ${
            isCompactLandscape ? 'rounded-2xl' : 'rounded-3xl'
          }`}
          style={{
            aspectRatio: `${arenaDims.width} / ${arenaDims.height}`,
            width: `min(100cqw, calc(100cqh * ${arenaDims.width} / ${arenaDims.height}), ${
              isCompactLandscape ? 1200 : arenaDims.isWide ? 1120 : 540
            }px)`,
            backgroundColor: level.themeBg,
          }}
        >
          <canvas
            ref={canvasRef}
            width={arenaDims.width}
            height={arenaDims.height}
            data-testid="game-canvas"
            onContextMenu={(e) => e.preventDefault()}
            className={`w-full h-full block touch-none cursor-crosshair ${
              isCompactLandscape ? 'rounded-2xl' : 'rounded-3xl'
            }`}
          />

          {npcDialogue && playState === 'playing' && (
            <div
              key={npcDialogue.speechKey}
              data-testid="npc-dialogue-box"
              className={`pointer-events-none absolute flex items-start gap-2 transition-opacity duration-300 ${
                isCompactLandscape
                  ? 'top-1.5 right-1.5 max-w-[210px]'
                  : 'top-2 left-2 right-2 md:left-auto md:right-3 md:top-3 md:max-w-[285px] 2xl:left-full 2xl:right-auto 2xl:top-6 2xl:ml-4 2xl:w-64'
              } ${
                npcVisible
                  ? 'animate-npc-enter opacity-100'
                  : 'opacity-0'
              }`}
            >
              <div className="animate-npc-hop shrink-0">
                <CharacterAvatar
                  charId={npcDialogue.charId}
                  size={isCompactLandscape ? 34 : 46}
                />
              </div>
              <div
                className={`rounded-2xl border-2 border-b-[3px] shadow-lg bg-[#fffaf2] ${
                  isCompactLandscape
                    ? 'px-2 py-1 text-[10px] max-w-[170px]'
                    : 'px-3 py-2 text-xs max-w-[238px]'
                } ${
                  npcDialogue.role === 'ally'
                    ? 'border-[#85c299] text-[#3c241d]'
                    : 'border-[#e8a8b0] text-[#3c241d]'
                }`}
              >
                <span
                  className={`font-extrabold block text-[#9e5a16] ${
                    isCompactLandscape ? 'text-[10px]' : 'text-[11px]'
                  }`}
                >
                  {npcSpeakerName}
                </span>
                <span className="leading-snug block mt-0.5 min-h-[14px] text-[#4b3027]">
                  {npcDialogue.fullQuote.slice(0, revealedChars)}
                </span>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Controls: Floating side thumb controls on rotated landscape phones, or bottom bar in portrait/desktop */}
      {isCompactLandscape ? (
        playState === 'playing' && (
          <div className="pointer-events-none fixed inset-x-0 bottom-0 z-30 flex items-end justify-between px-3 pb-2 pl-[max(0.75rem,env(safe-area-inset-left))] pr-[max(0.75rem,env(safe-area-inset-right))] pb-[max(0.5rem,env(safe-area-inset-bottom))]">
            {/* Left thumb: Joystick / D-pad / Touch hint */}
            <div className="pointer-events-auto flex items-end gap-2">
              {showMovement ? (
                controlMode === 'joystick' ? (
                  <VirtualJoystick compact onMove={setVirtualMove} />
                ) : controlMode === 'dpad' ? (
                  <div className="flex items-center gap-1 bg-[#2b1916]/65 backdrop-blur-sm p-1 rounded-2xl border border-[#e3cbb3]/30">
                    <button
                      type="button"
                      aria-label="Влево"
                      onPointerDown={() => {
                        setVirtualMove(-1, 0);
                        inputRef.current.justPressedKeys.add('ArrowLeft');
                      }}
                      onPointerUp={() => setVirtualMove(0, 0)}
                      onPointerLeave={() => setVirtualMove(0, 0)}
                      className="w-9 h-9 rounded-xl bg-[#fffaf2]/90 active:bg-[#f2b24c] text-[#3c241d] border border-[#e3cbb3] flex items-center justify-center shadow-sm"
                    >
                      <ArrowLeft className="w-4 h-4" />
                    </button>
                    <div className="flex flex-col gap-1">
                      <button
                        type="button"
                        aria-label="Вверх"
                        onPointerDown={() => {
                          setVirtualMove(0, -1);
                          inputRef.current.justPressedKeys.add('ArrowUp');
                        }}
                        onPointerUp={() => setVirtualMove(0, 0)}
                        onPointerLeave={() => setVirtualMove(0, 0)}
                        className="w-9 h-8 rounded-xl bg-[#fffaf2]/90 active:bg-[#f2b24c] text-[#3c241d] border border-[#e3cbb3] flex items-center justify-center shadow-sm"
                      >
                        <ArrowUp className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        aria-label="Вниз"
                        onPointerDown={() => {
                          setVirtualMove(0, 1);
                          inputRef.current.justPressedKeys.add('ArrowDown');
                        }}
                        onPointerUp={() => setVirtualMove(0, 0)}
                        onPointerLeave={() => setVirtualMove(0, 0)}
                        className="w-9 h-8 rounded-xl bg-[#fffaf2]/90 active:bg-[#f2b24c] text-[#3c241d] border border-[#e3cbb3] flex items-center justify-center shadow-sm"
                      >
                        <ArrowDown className="w-4 h-4" />
                      </button>
                    </div>
                    <button
                      type="button"
                      aria-label="Вправо"
                      onPointerDown={() => {
                        setVirtualMove(1, 0);
                        inputRef.current.justPressedKeys.add('ArrowRight');
                      }}
                      onPointerUp={() => setVirtualMove(0, 0)}
                      onPointerLeave={() => setVirtualMove(0, 0)}
                      className="w-9 h-9 rounded-xl bg-[#fffaf2]/90 active:bg-[#f2b24c] text-[#3c241d] border border-[#e3cbb3] flex items-center justify-center shadow-sm"
                    >
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                ) : (
                  <span className="px-2.5 py-1 rounded-xl bg-[#2b1916]/75 backdrop-blur-sm border border-[#e3cbb3]/30 text-[10px] font-bold text-[#f5dfca]">
                    Води пальцем
                  </span>
                )
              ) : null}
            </div>

            {/* Right thumb: Tactical Items + Weapon Switcher + Shield + Action */}
            <div className="pointer-events-auto flex flex-col items-end gap-1.5">
              {showTacticalItems && (
                <div className="flex items-center justify-end gap-1">
                  {(inventory?.bomb ?? 0) > 0 && (
                    <button
                      type="button"
                      data-testid="use-item-bomb"
                      onClick={() => handleUseItem('bomb')}
                      className="px-2 py-1 rounded-xl bg-[#991b1b]/90 hover:bg-[#b91c1c] border border-[#fca5a5]/50 text-white text-[10px] font-extrabold flex items-center gap-1 cursor-pointer shadow-md"
                    >
                      <Bomb className="w-3 h-3" />
                      <span>x{inventory.bomb}</span>
                    </button>
                  )}
                  {(inventory?.medkit ?? 0) > 0 && (
                    <button
                      type="button"
                      data-testid="use-item-medkit"
                      onClick={() => handleUseItem('medkit')}
                      className="px-2 py-1 rounded-xl bg-[#166534]/90 hover:bg-[#15803d] border border-[#86efac]/50 text-white text-[10px] font-extrabold flex items-center gap-1 cursor-pointer shadow-md"
                    >
                      <Cross className="w-3 h-3" />
                      <span>x{inventory.medkit}</span>
                    </button>
                  )}
                  {(inventory?.turret ?? 0) > 0 && (
                    <button
                      type="button"
                      data-testid="use-item-turret"
                      onClick={() => handleUseItem('turret')}
                      className="px-2 py-1 rounded-xl bg-[#1e40af]/90 hover:bg-[#1d4ed8] border border-[#93c5fd]/50 text-white text-[10px] font-extrabold flex items-center gap-1 cursor-pointer shadow-md"
                    >
                      <Flame className="w-3 h-3" />
                      <span>x{inventory.turret}</span>
                    </button>
                  )}
                </div>
              )}

              {showWeaponSwitcher && (
                <div
                  data-testid="weapon-switcher"
                  className="flex items-center gap-1 bg-[#3a221d]/85 backdrop-blur-sm border border-[#e3cbb3]/50 rounded-2xl p-1 shadow-md"
                >
                  <button
                    type="button"
                    tabIndex={-1}
                    aria-label="Предыдущее оружие"
                    onClick={(e) => {
                      e.currentTarget.blur();
                      cycleWeapon(-1);
                    }}
                    className="w-6 h-7 rounded-xl bg-[#fffaf2]/90 text-[#3c241d] flex items-center justify-center cursor-pointer"
                  >
                    <ChevronLeft className="w-3.5 h-3.5" />
                  </button>
                  <div className="px-1 flex items-center gap-1 min-w-[54px] justify-center">
                    <WeaponSvgIcon id={equippedWeapon} size={18} />
                    <span className="text-[9px] font-bold text-[#fde047] font-tabular">
                      {weaponAmmoHud}
                    </span>
                  </div>
                  <button
                    type="button"
                    tabIndex={-1}
                    aria-label="Следующее оружие"
                    onClick={(e) => {
                      e.currentTarget.blur();
                      cycleWeapon(1);
                    }}
                    className="w-6 h-7 rounded-xl bg-[#fffaf2]/90 text-[#3c241d] flex items-center justify-center cursor-pointer"
                  >
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}

              <div className="flex items-center gap-1.5">
                {isBossLevel && hud.bossPhase !== 4 && (
                  <button
                    type="button"
                    data-testid="boss-shield-btn"
                    onPointerDown={() => {
                      inputRef.current.shieldButtonJustPressed = true;
                      inputRef.current.shieldButtonHeld = true;
                    }}
                    onPointerUp={() => {
                      inputRef.current.shieldButtonHeld = false;
                    }}
                    onPointerLeave={() => {
                      inputRef.current.shieldButtonHeld = false;
                    }}
                    className={`relative overflow-hidden px-3 h-12 rounded-2xl border border-b-[3px] active:translate-y-0.5 font-extrabold text-xs whitespace-nowrap shrink-0 cursor-pointer shadow-lg transition-all flex items-center gap-1.5 ${
                      hud.shieldActive
                        ? 'bg-[#38bdf8] border-[#0284c7] border-b-[#0369a1] text-[#082f49] ring-2 ring-[#bae6fd]'
                        : (hud.shieldCooldownRatio ?? 0) > 0
                        ? 'bg-[#334155]/90 border-[#475569] border-b-[#1e293b] text-[#cbd5e1]'
                        : 'bg-[#e0f2fe]/95 border-[#38bdf8] border-b-[#0284c7] text-[#0c4a6e]'
                    }`}
                  >
                    {(hud.shieldCooldownRatio ?? 0) > 0 && !hud.shieldActive && (
                      <span
                        className="pointer-events-none absolute inset-y-0 left-0 bg-[#38bdf8]/25"
                        style={{
                          width: `${Math.round((1 - (hud.shieldCooldownRatio ?? 0)) * 100)}%`,
                        }}
                      />
                    )}
                    <Shield className="w-4 h-4 relative z-10" />
                    <span className="relative z-10">{hud.shieldActive ? 'Щит!' : 'Щит'}</span>
                  </button>
                )}

                <button
                  type="button"
                  onPointerDown={() => {
                    inputRef.current.actionButtonJustPressed = true;
                    inputRef.current.actionButtonHeld = true;
                  }}
                  onPointerUp={() => {
                    inputRef.current.actionButtonHeld = false;
                  }}
                  onPointerLeave={() => {
                    inputRef.current.actionButtonHeld = false;
                  }}
                  className="px-4 h-12 rounded-2xl bg-[#f2b24c]/95 hover:bg-[#f7be63] active:translate-y-0.5 border border-[#cf8925] border-b-[3px] border-b-[#b8761b] text-[#3c241d] font-extrabold text-xs whitespace-nowrap shrink-0 cursor-pointer shadow-lg transition-all"
                >
                  {actionLabel}
                </button>
              </div>
            </div>
          </div>
        )
      ) : (
        /* Portrait & Desktop Bottom Controls Bar */
        <div className="w-full max-w-md md:max-w-[900px] px-2 sm:px-3 py-1.5 pb-[max(0.375rem,env(safe-area-inset-bottom))] shrink-0 flex flex-col items-center gap-1 z-20">
        {showTacticalItems && (
          <div
            className={`flex items-center justify-center gap-1.5 ${
              showWeaponSwitcher && !weaponSwitchHintSeen ? 'mb-10' : 'mb-0.5'
            }`}
          >
            {(inventory?.bomb ?? 0) > 0 && (
              <button
                type="button"
                data-testid="use-item-bomb"
                onClick={() => handleUseItem('bomb')}
                className="px-2.5 py-1 rounded-xl bg-[#991b1b] hover:bg-[#b91c1c] border border-[#fca5a5]/50 text-white text-[10px] font-extrabold flex items-center gap-1 cursor-pointer shadow-sm"
              >
                <Bomb className="w-3 h-3" />
                <span>Бомба x{inventory.bomb}</span>
              </button>
            )}
            {(inventory?.medkit ?? 0) > 0 && (
              <button
                type="button"
                data-testid="use-item-medkit"
                onClick={() => handleUseItem('medkit')}
                className="px-2.5 py-1 rounded-xl bg-[#166534] hover:bg-[#15803d] border border-[#86efac]/50 text-white text-[10px] font-extrabold flex items-center gap-1 cursor-pointer shadow-sm"
              >
                <Cross className="w-3 h-3" />
                <span>Хил x{inventory.medkit}</span>
              </button>
            )}
            {(inventory?.turret ?? 0) > 0 && (
              <button
                type="button"
                data-testid="use-item-turret"
                onClick={() => handleUseItem('turret')}
                className="px-2.5 py-1 rounded-xl bg-[#1e40af] hover:bg-[#1d4ed8] border border-[#93c5fd]/50 text-white text-[10px] font-extrabold flex items-center gap-1 cursor-pointer shadow-sm"
              >
                <Flame className="w-3 h-3" />
                <span>Турель x{inventory.turret}</span>
              </button>
            )}
          </div>
        )}

        <div className="w-full flex items-center justify-between gap-1.5 sm:gap-2">
          {showMovement ? (
            controlMode === 'joystick' ? (
              <VirtualJoystick onMove={setVirtualMove} />
            ) : controlMode === 'dpad' ? (
              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  aria-label="Влево"
                  onPointerDown={() => {
                    setVirtualMove(-1, 0);
                    inputRef.current.justPressedKeys.add('ArrowLeft');
                  }}
                  onPointerUp={() => setVirtualMove(0, 0)}
                  onPointerLeave={() => setVirtualMove(0, 0)}
                  className="w-9 h-9 rounded-xl bg-[#fffaf2] active:bg-[#f2b24c] text-[#3c241d] border border-[#e3cbb3] flex items-center justify-center shadow-sm"
                >
                  <ArrowLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  aria-label="Вверх"
                  onPointerDown={() => {
                    setVirtualMove(0, -1);
                    inputRef.current.justPressedKeys.add('ArrowUp');
                  }}
                  onPointerUp={() => setVirtualMove(0, 0)}
                  onPointerLeave={() => setVirtualMove(0, 0)}
                  className="w-9 h-9 rounded-xl bg-[#fffaf2] active:bg-[#f2b24c] text-[#3c241d] border border-[#e3cbb3] flex items-center justify-center shadow-sm"
                >
                  <ArrowUp className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  aria-label="Вниз"
                  onPointerDown={() => {
                    setVirtualMove(0, 1);
                    inputRef.current.justPressedKeys.add('ArrowDown');
                  }}
                  onPointerUp={() => setVirtualMove(0, 0)}
                  onPointerLeave={() => setVirtualMove(0, 0)}
                  className="w-9 h-9 rounded-xl bg-[#fffaf2] active:bg-[#f2b24c] text-[#3c241d] border border-[#e3cbb3] flex items-center justify-center shadow-sm"
                >
                  <ArrowDown className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  aria-label="Вправо"
                  onPointerDown={() => {
                    setVirtualMove(1, 0);
                    inputRef.current.justPressedKeys.add('ArrowRight');
                  }}
                  onPointerUp={() => setVirtualMove(0, 0)}
                  onPointerLeave={() => setVirtualMove(0, 0)}
                  className="w-9 h-9 rounded-xl bg-[#fffaf2] active:bg-[#f2b24c] text-[#3c241d] border border-[#e3cbb3] flex items-center justify-center shadow-sm"
                >
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <p className="text-[11px] text-[#f5dfca] truncate">
                Води пальцем по полю
              </p>
            )
          ) : (
            <p className="text-[11px] text-[#f5dfca] truncate">
              {level.controlsHint}
            </p>
          )}

          {/* Live Weapon Switcher with Left/Right Arrows + First-Time Hint Arrow */}
          {showWeaponSwitcher && (
            <div className="relative shrink-0">
              {!weaponSwitchHintSeen && (
                <div
                  data-testid="weapon-switch-hint-arrow"
                  className="pointer-events-none absolute -top-11 left-1/2 -translate-x-1/2 flex flex-col items-center z-30"
                >
                  <span className="px-2 py-0.5 rounded-lg bg-[#fbbf24] text-[#3c241d] text-[10px] font-extrabold whitespace-nowrap shadow-md border border-[#fffaf2]">
                    Смена пушки стрелками!
                  </span>
                  <ArrowDown className="w-4 h-4 text-[#fbbf24] animate-bounce drop-shadow" />
                </div>
              )}
              <div
                data-testid="weapon-switcher"
                className="flex items-center gap-1 bg-[#4f322c]/95 border border-[#e3cbb3]/50 rounded-2xl p-1 shrink-0 shadow-sm"
              >
                <button
                  type="button"
                  tabIndex={-1}
                  aria-label="Предыдущее оружие"
                  onClick={(e) => {
                    e.currentTarget.blur();
                    cycleWeapon(-1);
                  }}
                  className="w-7 h-8 rounded-xl bg-[#fffaf2]/90 hover:bg-[#fde7c5] text-[#3c241d] flex items-center justify-center cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <div className="px-1 sm:px-1.5 flex items-center gap-1 sm:gap-1.5 min-w-[66px] sm:min-w-[78px] justify-center">
                  <WeaponSvgIcon id={equippedWeapon} size={22} />
                  <div className="leading-tight text-left">
                    <p className="text-[10px] font-extrabold text-[#fffaf2] truncate max-w-[58px]">
                      {currentWeaponMeta.shortName}
                    </p>
                    <p className="text-[9px] font-bold text-[#fde047] font-tabular">
                      {weaponAmmoHud}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  tabIndex={-1}
                  aria-label="Следующее оружие"
                  onClick={(e) => {
                    e.currentTarget.blur();
                    cycleWeapon(1);
                  }}
                  className="w-7 h-8 rounded-xl bg-[#fffaf2]/90 hover:bg-[#fde7c5] text-[#3c241d] flex items-center justify-center cursor-pointer"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {isBossLevel && hud.bossPhase !== 4 && (
            <button
              type="button"
              data-testid="boss-shield-btn"
              onPointerDown={() => {
                inputRef.current.shieldButtonJustPressed = true;
                inputRef.current.shieldButtonHeld = true;
              }}
              onPointerUp={() => {
                inputRef.current.shieldButtonHeld = false;
              }}
              onPointerLeave={() => {
                inputRef.current.shieldButtonHeld = false;
              }}
              className={`relative overflow-hidden px-3 h-11 rounded-2xl border border-b-[3px] active:translate-y-0.5 font-extrabold text-xs whitespace-nowrap shrink-0 cursor-pointer shadow-sm transition-all flex items-center gap-1.5 ${
                hud.shieldActive
                  ? 'bg-[#38bdf8] border-[#0284c7] border-b-[#0369a1] text-[#082f49] ring-2 ring-[#bae6fd]'
                  : (hud.shieldCooldownRatio ?? 0) > 0
                  ? 'bg-[#334155] border-[#475569] border-b-[#1e293b] text-[#cbd5e1]'
                  : 'bg-[#e0f2fe] hover:bg-[#bae6fd] border-[#38bdf8] border-b-[#0284c7] text-[#0c4a6e]'
              }`}
              title="Активировать щит (E или ПКМ): блокирует снаряды боссов, кроме лазеров и тяжёлых ударов"
            >
              {(hud.shieldCooldownRatio ?? 0) > 0 && !hud.shieldActive && (
                <span
                  className="pointer-events-none absolute inset-y-0 left-0 bg-[#38bdf8]/25"
                  style={{ width: `${Math.round((1 - (hud.shieldCooldownRatio ?? 0)) * 100)}%` }}
                />
              )}
              <Shield className="w-3.5 h-3.5 relative z-10" />
              <span className="relative z-10">
                {hud.shieldActive ? 'Щит!' : 'Щит [E]'}
              </span>
            </button>
          )}

          <button
            type="button"
            onPointerDown={() => {
              inputRef.current.actionButtonJustPressed = true;
              inputRef.current.actionButtonHeld = true;
            }}
            onPointerUp={() => {
              inputRef.current.actionButtonHeld = false;
            }}
            onPointerLeave={() => {
              inputRef.current.actionButtonHeld = false;
            }}
            className="px-3 sm:px-4 h-11 rounded-2xl bg-[#f2b24c] hover:bg-[#f7be63] active:translate-y-0.5 border border-[#cf8925] border-b-[3px] border-b-[#b8761b] text-[#3c241d] font-extrabold text-xs whitespace-nowrap shrink-0 cursor-pointer shadow-sm transition-all"
          >
            {actionLabel}
          </button>
        </div>
      </div>
      )}

      {/* Pause Modal */}
      {playState === 'paused' && (
        <div className="fixed inset-0 z-40 bg-[#2b1a16]/72 flex items-center justify-center p-3 sm:p-4">
          <div className="w-full max-w-sm max-h-[92dvh] overflow-y-auto custom-scroll bg-[#fffaf2] border-2 border-[#e3cbb3] border-b-4 border-b-[#ccb093] rounded-3xl p-5 sm:p-6 text-center space-y-4 shadow-2xl">
            <h2 className="font-display text-3xl font-bold text-[#3c241d]">
              Пауза
            </h2>
            <p className="text-xs text-[#6d4f43]">{level.goalText}</p>

            <div className="pt-1 space-y-1.5 text-left">
              <p className="text-[11px] font-bold text-[#7d5d51]">
                Управление движением:
              </p>
              <div className="grid grid-cols-3 gap-1.5">
                {(
                  [
                    { id: 'joystick', label: 'Джойстик' },
                    { id: 'dpad', label: 'Кнопки' },
                    { id: 'touch', label: 'Палец' },
                  ] as { id: ControlMode; label: string }[]
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      onChangeControlMode(opt.id);
                      sfx.weaponSwitch();
                    }}
                    className={`py-2 px-1 rounded-xl border text-[11px] font-extrabold flex items-center justify-center gap-1 cursor-pointer ${
                      controlMode === opt.id
                        ? 'bg-[#fde7c5] border-[#d99238] text-[#5c3312]'
                        : 'bg-[#f9efe1] border-[#e8d2ba] text-[#6d4f43]'
                    }`}
                  >
                    {opt.id === 'touch' ? (
                      <Hand className="w-3.5 h-3.5" />
                    ) : (
                      <Gamepad2 className="w-3.5 h-3.5" />
                    )}
                    <span>{opt.label}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <button
                type="button"
                onClick={() => setPlayState('playing')}
                className="w-full py-2.5 rounded-xl bg-[#f2b24c] hover:bg-[#f7be63] border border-[#d69029] border-b-[3px] border-b-[#bc791b] active:translate-y-0.5 text-[#3c241d] font-extrabold text-sm flex items-center justify-center gap-2 cursor-pointer transition-all"
              >
                <Play className="w-4 h-4 fill-current" /> Продолжить
              </button>
              <button
                type="button"
                onClick={() => setRunSeed((s) => s + 1)}
                className="w-full py-2.5 rounded-xl bg-[#fbf1e4] hover:bg-[#f5e3cc] border border-[#e3cbb3] border-b-[3px] border-b-[#cfb395] active:translate-y-0.5 text-[#3c241d] font-bold text-sm flex items-center justify-center gap-2 cursor-pointer transition-all"
              >
                <RotateCcw className="w-4 h-4" /> Заново
              </button>
              <button
                type="button"
                onClick={onExitToMap}
                className="w-full py-2.5 rounded-xl bg-[#f3e7d8] hover:bg-[#ead8c2] border border-[#dec7ad] border-b-[3px] border-b-[#cbb092] active:translate-y-0.5 text-[#5e3f35] font-semibold text-sm cursor-pointer transition-all"
              >
                Вернуться на карту
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Victory / Boss 20 Slow Sealed Letter + Wedding Trigger */}
      {playState === 'victory' &&
        (level.id === 20 ? (
          <div className="fixed inset-0 z-40 bg-[#2b1a16]/76 flex items-center justify-center p-4">
            {letterStage !== 'open' ? (
              <div
                data-testid="sealed-letter-modal"
                className="w-full max-w-sm max-h-[92dvh] overflow-y-auto custom-scroll rounded-3xl bg-[#fff6e5] border-2 border-[#e0a24a] p-5 sm:p-6 text-center space-y-5 shadow-2xl animate-fade-in"
              >
                <div className="w-20 h-16 mx-auto rounded-2xl bg-[#fde7c5] border-2 border-[#d49234] relative flex items-center justify-center shadow-md">
                  <Mail className="w-9 h-9 text-[#9e5a16]" />
                  <div className="absolute -bottom-3 w-8 h-8 rounded-full bg-[#d24b5d] border-2 border-[#fffaf2] flex items-center justify-center shadow">
                    <Heart className="w-4 h-4 text-white fill-white" />
                  </div>
                </div>
                <div className="space-y-1 pt-2">
                  <p className="text-[11px] uppercase tracking-widest font-extrabold text-[#9e5a16]">
                    Запечатанный конверт от Симона
                  </p>
                  <h2 className="font-display text-2xl font-bold text-[#7c2231]">
                    {letterStage === 'sealed'
                      ? 'Письмо для тебя'
                      : 'Аккуратно снимаем печать...'}
                  </h2>
                </div>

                {letterStage === 'unsealing' ? (
                  <div className="space-y-2">
                    <div className="h-3.5 w-full rounded-full bg-[#edd7bb] overflow-hidden border border-[#d69029]">
                      <div
                        className="h-full bg-[#d24b5d] transition-all duration-75"
                        style={{ width: `${unsealProgress}%` }}
                      />
                    </div>
                    <p className="text-xs font-bold text-[#7d5d51] font-tabular">
                      Открытие: {unsealProgress}%
                    </p>
                  </div>
                ) : (
                  <button
                    type="button"
                    data-testid="open-sealed-letter-btn"
                    onClick={() => {
                      setLetterStage('unsealing');
                      sfx.sealOpen();
                    }}
                    className="w-full py-3 rounded-xl bg-[#d24b5d] hover:bg-[#be3c4e] text-white font-extrabold text-sm shadow-md cursor-pointer transition-colors"
                  >
                    Открыть письмо
                  </button>
                )}
              </div>
            ) : (
              <div className="w-full max-w-md max-h-[92dvh] overflow-y-auto custom-scroll animate-letter-unfold">
                <div className="relative mx-auto w-[92%] h-7 bg-[#fde7c5] border-x-2 border-t-2 border-[#e0a24a] rounded-t-2xl animate-flap-open flex items-center justify-center shadow-md">
                  <div className="w-9 h-9 -mt-4 rounded-full bg-[#d24b5d] border-2 border-[#fffaf2] shadow-lg flex items-center justify-center">
                    <Heart className="w-4 h-4 text-[#fff2f3] fill-[#fff2f3]" />
                  </div>
                </div>

                <div className="relative rounded-2xl bg-gradient-to-b from-[#fffdf8] via-[#fff5e4] to-[#fde7c5] border-2 border-[#e0a24a] shadow-2xl px-6 pt-6 pb-5 text-center space-y-4 text-[#3c241d]">
                  <div className="flex items-center justify-center gap-3">
                    <PlayerAvatarBadge profile={profile} size={60} showBadge={false} />
                    <div className="flex flex-col items-center">
                      <Sparkles className="w-5 h-5 text-[#c07419]" />
                      <Heart className="w-5 h-5 text-[#d24b5d] fill-[#d24b5d] -mt-0.5" />
                    </div>
                    <CharacterAvatar charId="simon" size={60} />
                  </div>

                  <div className="space-y-1">
                    <p className="text-[11px] uppercase tracking-[0.18em] font-extrabold text-[#9e5a16]">
                      Письмо от Симона
                    </p>
                    <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#7c2231]">
                      Симон спасён!
                    </h2>
                  </div>

                  <div className="rounded-xl bg-white/80 border border-[#e3cbb3] px-4 py-4 shadow-inner">
                    <p className="font-display text-xl sm:text-2xl font-bold italic text-[#6d1f2d] leading-snug">
                      «Люблю тебя моя сладость. Моя самая красивая и очаровательная,
                      обожаю тебя всю. Целую любовь моя»
                    </p>
                  </div>

                  <div className="space-y-2 pt-1">
                    <button
                      type="button"
                      data-testid="start-wedding-btn"
                      onClick={onOpenWedding}
                      className="w-full py-3.5 px-4 rounded-xl bg-[#e11d48] hover:bg-[#be123c] text-white font-extrabold text-sm shadow-lg cursor-pointer flex items-center justify-center gap-2 transition-colors"
                    >
                      <Heart className="w-4 h-4 fill-white" />
                      <span>Сыграть свадьбу</span>
                    </button>
                    <div className="flex flex-col sm:flex-row gap-2">
                      <button
                        type="button"
                        onClick={onExitToMap}
                        className="flex-1 py-2.5 px-4 rounded-xl bg-[#f3e7d8] hover:bg-[#ead8c2] border border-[#dec7ad] text-[#4f342c] font-bold text-xs cursor-pointer transition-colors"
                      >
                        Вернуться на карту
                      </button>
                      <button
                        type="button"
                        data-start="true"
                        onClick={() => setRunSeed((s) => s + 1)}
                        className="flex-1 py-2.5 px-4 rounded-xl bg-[#fffaf2] hover:bg-[#fde7c5] border border-[#d6b38e] text-[#3c241d] font-bold text-xs cursor-pointer transition-colors"
                      >
                        Пройти ещё раз
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="fixed inset-0 z-40 bg-[#2b1a16]/72 flex items-center justify-center p-3 sm:p-4">
            <div className="w-full max-w-md max-h-[92dvh] overflow-y-auto custom-scroll bg-[#fffaf2] border-2 border-[#e3cbb3] border-b-4 border-b-[#ccb093] rounded-3xl p-5 sm:p-6 text-center space-y-4 shadow-2xl">
              <h2 className="font-display text-3xl font-bold text-[#2f6e44]">
                Уровень {level.id} пройден!
              </h2>
              <p className="text-sm text-[#6d4f43]">{level.title}</p>

              <div className="grid grid-cols-3 gap-2 py-2.5 px-3 rounded-2xl bg-[#fbf1e4] border border-[#e3cbb3]">
                <div>
                  <p className="text-[11px] text-[#8f6e62]">Очки</p>
                  <p className="text-lg font-extrabold text-[#9e5a16] font-tabular">
                    {finalScore}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] text-[#8f6e62]">Звёзды</p>
                  <p className="text-lg font-extrabold text-[#b86d10] font-tabular inline-flex items-center justify-center gap-1">
                    +{isBoss ? 20 : 8}
                    <Star className="w-4 h-4 fill-[#f59e0b] text-[#d97706]" />
                  </p>
                </div>
                <div>
                  <p className="text-[11px] text-[#8f6e62]">Здоровье</p>
                  <p className="text-lg font-extrabold text-[#367a4e] font-tabular">
                    {hud.hp}/{hud.maxHp}
                  </p>
                </div>
              </div>

              <div className="space-y-2">
                <button
                  type="button"
                  data-start="true"
                  onClick={() => onNextLevel(level.id + 1)}
                  className="w-full py-3 rounded-xl bg-[#f2b24c] hover:bg-[#f7be63] border border-[#d69029] border-b-[3px] border-b-[#bc791b] active:translate-y-0.5 text-[#3c241d] font-extrabold text-sm cursor-pointer transition-all"
                >
                  Следующий уровень ({level.id + 1})
                </button>
                <button
                  type="button"
                  onClick={onExitToMap}
                  className="w-full py-2.5 rounded-xl bg-[#f3e7d8] hover:bg-[#ead8c2] border border-[#dec7ad] border-b-[3px] border-b-[#cbb092] active:translate-y-0.5 text-[#4f342c] font-bold text-sm cursor-pointer transition-all"
                >
                  На карту мира
                </button>
              </div>
            </div>
          </div>
        ))}

      {/* Game Over Modal + Shop Recommendation After 3+ Action Losses */}
      {playState === 'gameover' && (
        <div className="fixed inset-0 z-40 bg-[#2b1a16]/72 flex items-center justify-center p-3 sm:p-4">
          <div className="w-full max-w-sm max-h-[92dvh] overflow-y-auto custom-scroll bg-[#fffaf2] border-2 border-[#e8a8b0] border-b-4 border-b-[#d18a93] rounded-3xl p-5 sm:p-6 text-center space-y-4 shadow-2xl">
            <h2 className="font-display text-3xl font-bold text-[#b83748]">
              Поражение
            </h2>
            <p className="text-sm text-[#6d4f43]">{loseReason}</p>
            <div className="py-2 px-3 rounded-2xl bg-[#fbf1e4] border border-[#e3cbb3]">
              <p className="text-[11px] text-[#8f6e62]">Результат</p>
              <p className="text-lg font-extrabold text-[#9e5a16] font-tabular">
                {finalScore}
              </p>
            </div>

            {recommendShop && (
              <div
                data-testid="gameover-shop-tip"
                className="rounded-2xl bg-[#fff3d6] border-2 border-[#f59e0b] p-3 text-left space-y-2"
              >
                <div className="flex items-center gap-2 text-xs font-extrabold text-[#9a460f]">
                  <AlertTriangle className="w-4 h-4 shrink-0 text-[#d97706]" />
                  <span>
                    {showWeaponSwitcher
                      ? 'Трудный бой! Усилься в Магазине (пушки, броня, турели, питомец)!'
                      : 'Трудный бой! Возьми в Магазине броню, аптечку, турель или питомца!'}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={onOpenShop}
                  className="w-full py-2 rounded-xl bg-[#d97706] hover:bg-[#b45309] text-white text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer shadow"
                >
                  <ShoppingBag className="w-3.5 h-3.5" />
                  <span>Перейти в Магазин →</span>
                </button>
              </div>
            )}

            <div className="space-y-2">
              <button
                type="button"
                data-start="true"
                onClick={() => setRunSeed((s) => s + 1)}
                className="w-full py-3 rounded-xl bg-[#f2b24c] hover:bg-[#f7be63] border border-[#d69029] border-b-[3px] border-b-[#bc791b] active:translate-y-0.5 text-[#3c241d] font-extrabold text-sm cursor-pointer transition-all"
              >
                Попробовать снова
              </button>
              <button
                type="button"
                onClick={onExitToMap}
                className="w-full py-2.5 rounded-xl bg-[#f3e7d8] hover:bg-[#ead8c2] border border-[#dec7ad] border-b-[3px] border-b-[#cbb092] active:translate-y-0.5 text-[#4f342c] font-bold text-sm cursor-pointer transition-all"
              >
                На карту мира
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
