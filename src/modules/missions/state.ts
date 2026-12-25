import { observable, runInAction } from 'mobx';

/**
 * The daily and weekly missions of the account (S GameLogic/Missions/*), as our client keeps them
 * (GameLogic/Reforge/ReforgeMissions.h). The server counts the progress, decides every number and pays
 * the rewards; these rules only decide what the Missions window and the quick panel show.
 */

/** S MissionType. A type this client does not know is still listed, on the Events tab. */
export const MissionType = {
  KillMonsters: 0,
  BloodCastle: 1,
  DevilSquare: 2,
  ChaosCastle: 3,
  IllusionTemple: 4,
  KillPlayers: 5,
  DailyBonus: 6,
  TeamBattle: 7,
  GreatBattle: 8,
  KillGoldenMonsters: 9,
  KillBosses: 10,
  Doppelganger: 11,
  ImperialGuardian: 12,
  KanturuTower: 13,
  TimeZone: 14,
  Crywolf: 15,
  DeepDungeon: 16,
  KillAnyPlayers: 17,
} as const;

/** S MissionState. */
export const MissionState = { Active: 0, Claimable: 1, Claimed: 2 } as const;

/** S MissionClaimResult. */
export const MissionClaimResult = { Success: 0, NotClaimable: 1, InventoryFull: 2, TooMuchZen: 3, NotAllowedNow: 4 } as const;

export type MissionTab = 'hunting' | 'events' | 'pvp';
export const MISSION_TABS: readonly MissionTab[] = ['hunting', 'events', 'pvp'];

export type JewelReward = { group: number; num: number; count: number };

export type Mission = {
  number: number;
  type: number;
  weekly: boolean;
  state: number;
  progress: number;
  goal: number;
  zen: number;
  wCoinP: number;
  tickets: number;
  /** The sanctuary the tickets open: +1 Icarus, +2 Karutan. */
  ticketLevel: number;
  jewels: JewelReward[];
};

export type MissionBoard = {
  secondsToNextDay: number;
  secondsToNextWeek: number;
  /** The lowest level of a monster which counts for the hero. */
  requiredMonsterLevel: number;
  missions: Mission[];
};

const HEADER_SIZE = 16;
const MISSION_SIZE = 21;
const JEWEL_SIZE = 5;
const CLAIM_RESULT_SIZE = 6;

/**
 * `[C2][len u16 BE][FB][01][to next day u32][to next week u32][monster level u16][count]`, then per mission
 * `[number][type][weekly][state][progress u32][goal u32][zen u32][W Coin (P) u16][tickets][ticket level]
 * [jewel count]` + per jewel `[group][number u16][count u16]`, little endian
 * (S RemoteView/Missions/MissionViewPlugIn.cs). A mission cut off by the end of the frame is dropped,
 * with everything after it.
 */
export function parseMissionList(view: DataView): MissionBoard | null {
  if (view.byteLength < HEADER_SIZE || view.getUint8(0) !== 0xc2) return null;
  const end = Math.min(view.getUint16(1, false), view.byteLength);
  if (end < HEADER_SIZE) return null;
  const missions: Mission[] = [];
  let at = HEADER_SIZE;
  for (let i = view.getUint8(15); i > 0 && at + MISSION_SIZE <= end; i--) {
    const jewelCount = view.getUint8(at + 20);
    const next = at + MISSION_SIZE + jewelCount * JEWEL_SIZE;
    if (next > end) break;
    const jewels: JewelReward[] = [];
    for (let o = at + MISSION_SIZE; o < next; o += JEWEL_SIZE) {
      jewels.push({ group: view.getUint8(o), num: view.getUint16(o + 1, true), count: view.getUint16(o + 3, true) });
    }
    missions.push({
      number: view.getUint8(at),
      type: view.getUint8(at + 1),
      weekly: view.getUint8(at + 2) !== 0,
      state: view.getUint8(at + 3),
      progress: view.getUint32(at + 4, true),
      goal: view.getUint32(at + 8, true),
      zen: view.getUint32(at + 12, true),
      wCoinP: view.getUint16(at + 16, true),
      tickets: view.getUint8(at + 18),
      ticketLevel: view.getUint8(at + 19),
      jewels,
    });
    at = next;
  }
  return {
    secondsToNextDay: view.getUint32(5, true),
    secondsToNextWeek: view.getUint32(9, true),
    requiredMonsterLevel: view.getUint16(13, true),
    missions,
  };
}

/** `[C1][06][FB][02][mission number][result]`: the result, null for a short frame. */
export const parseClaimResult = (view: DataView): number | null => (view.byteLength < CLAIM_RESULT_SIZE ? null : view.getUint8(5));

/** `[C1][04][FB][01]` (S MessageHandler/Missions/MissionListRequestHandlerPlugIn.cs; at most two a second). */
export function buildMissionListRequest(): DataView {
  return new DataView(Uint8Array.from([0xc1, 0x04, 0xfb, 0x01]).buffer);
}

/** `[C1][05][FB][02][mission number]` (S MissionClaimHandlerPlugIn.cs). */
export function buildMissionClaim(number: number): DataView {
  return new DataView(Uint8Array.from([0xc1, 0x05, 0xfb, 0x02, number & 0xff]).buffer);
}

/** `IsOnTab`: the daily bonus is on every tab, as the missions of all of them add up to it. */
export function isOnTab(mission: Mission, tab: MissionTab): boolean {
  switch (mission.type) {
    case MissionType.DailyBonus:
      return true;
    case MissionType.KillMonsters:
    case MissionType.KillGoldenMonsters:
    case MissionType.KillBosses:
      return tab === 'hunting';
    case MissionType.ChaosCastle:
    case MissionType.IllusionTemple:
    case MissionType.KillPlayers:
    case MissionType.KillAnyPlayers:
    case MissionType.TeamBattle:
    case MissionType.GreatBattle:
      return tab === 'pvp';
    default:
      return tab === 'events';
  }
}

/** How far the mission is, 0..1. */
export const missionProgress = (m: Mission): number => (m.goal === 0 ? 0 : Math.min(1, m.progress / m.goal));

/** A reward of the tab waits; the bonus counts too, as it can be claimed there. */
export const hasClaimable = (missions: readonly Mission[], tab: MissionTab): boolean =>
  missions.some(m => m.state === MissionState.Claimable && isOnTab(m, tab));

/** The mission shown on `tab`: the selected one while it is there, else the tab's first. */
export function selectedOn(missions: readonly Mission[], tab: MissionTab, number: number): Mission | null {
  const onTab = missions.filter(m => isOnTab(m, tab));
  return onTab.find(m => m.number === number) ?? onTab[0] ?? null;
}

/** `CountMissions` (UI/QuickPanel/QuickPanelRules.h): the daily missions without the bonus, and any waiting reward. */
export function countMissions(missions: readonly Mission[]): { completed: number; total: number; claimable: boolean } {
  const daily = missions.filter(m => !m.weekly && m.type !== MissionType.DailyBonus);
  return {
    completed: daily.filter(m => m.state !== MissionState.Active).length,
    total: daily.length,
    claimable: missions.some(m => m.state === MissionState.Claimable),
  };
}

export const Missions = observable(
  {
    /** Null until the server answered. */
    board: null as MissionBoard | null,
    receivedAtMs: 0,
  },
  {},
  { deep: false }
);

export function setMissionBoard(board: MissionBoard | null, nowMs: number): void {
  runInAction(() => {
    Missions.board = board;
    Missions.receivedAtMs = nowMs;
  });
}

/** Seconds until the mission's day or week ends, counted on from the list's arrival. */
export function missionSecondsLeft(mission: Mission, nowMs: number): number {
  const board = Missions.board;
  if (!board) return 0;
  const age = Math.floor(Math.max(0, nowMs - Missions.receivedAtMs) / 1000);
  return Math.max(0, (mission.weekly ? board.secondsToNextWeek : board.secondsToNextDay) - age);
}
