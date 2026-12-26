// Public API of the tvt module: windows and other modules import from here.
export { BLUE_TEAM, RED_TEAM, Tvt, canJoinTvt, tvtSecondsLeft, tvtTeamOf, type TvtMatch } from './state';
export {
  NEXUS,
  STRUCTURE_ATTACKABLE,
  STRUCTURE_FALLEN,
  TVT_STATUES,
  isStatueFallen,
  isTvtEnemy,
  isTvtStructure,
  liveStructures,
  mayAttackInTvt,
  statueAt,
  statueOfMonster,
  structureReach,
} from './arena';
export { TvtResults, fightersOf, hasObjectivePoints, rewardStacks, secondsToReturn, type TvtFighter, type TvtResult, type TvtRewardStack } from './result';
export { TVT_WINDOW, closeTvtResult, closeTvtWindow, joinTvt, joinTvtFromAnywhere, leaveTvtResult } from './net';
