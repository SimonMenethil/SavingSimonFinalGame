import {
  createAirHockeyGame,
  createGeometryDashGame,
  createJetpackGame,
  createKnifeHitGame,
  createWallKickersGame,
} from './games1to5';
import {
  createBladeDashGame,
  createGrappleCanyonGame,
  createMinecartRushGame,
  createSpellParryGame,
  createSpiderBossGame,
} from './games6to10';
import {
  createColorTrapGame,
  createCrossyRoadGame,
  createGlaiveBoomerangGame,
  createMuzhlanBossGame,
  createRiverRapidsGame,
} from './games11to15';
import {
  createCitadelAssaultGame,
  createCrystalColiseumGame,
  createFinalBossGame,
  createPopTheLockGame,
  createSpaceGalagaGame,
} from './games16to20';
import { MiniGameContext, MiniGameInstance } from './types';

export function createMiniGame(
  levelId: number,
  ctx: MiniGameContext
): MiniGameInstance {
  switch (levelId) {
    case 1:
      return createKnifeHitGame(ctx);
    case 2:
      return createWallKickersGame(ctx);
    case 3:
      return createGeometryDashGame(ctx);
    case 4:
      return createJetpackGame(ctx);
    case 5:
      return createAirHockeyGame(ctx);
    case 6:
      return createBladeDashGame(ctx);
    case 7:
      return createSpellParryGame(ctx);
    case 8:
      return createMinecartRushGame(ctx);
    case 9:
      return createGrappleCanyonGame(ctx);
    case 10:
      return createSpiderBossGame(ctx);
    case 11:
      return createGlaiveBoomerangGame(ctx);
    case 12:
      return createCrossyRoadGame(ctx);
    case 13:
      return createColorTrapGame(ctx);
    case 14:
      return createRiverRapidsGame(ctx);
    case 15:
      return createMuzhlanBossGame(ctx);
    case 16:
      return createCrystalColiseumGame(ctx);
    case 17:
      return createSpaceGalagaGame(ctx);
    case 18:
      return createPopTheLockGame(ctx);
    case 19:
      return createCitadelAssaultGame(ctx);
    case 20:
    default:
      return createFinalBossGame(ctx);
  }
}
