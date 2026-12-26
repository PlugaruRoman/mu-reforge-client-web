import { observable, runInAction } from 'mobx';
import { RED_TEAM } from './state';

/** The result of a match (C2 E2 03), sent to every fighter as it ends (S TvtResultViewPlugIn). */

export type TvtOutcome = 'defeat' | 'victory' | 'draw';
const OUTCOMES: readonly TvtOutcome[] = ['defeat', 'victory', 'draw'];

export type TvtFighter = {
  name: string;
  serverClass: number;
  team: number;
  mostValuable: boolean;
  own: boolean;
  kills: number;
  assists: number;
  deaths: number;
  objective: number;
  points: number;
};

export type TvtRewardItem = { group: number; num: number; lvl: number; inTown: boolean; inJewelBank: boolean };

export type TvtResult = {
  outcome: TvtOutcome;
  ownTeam: number;
  blueScore: number;
  redScore: number;
  matchSeconds: number;
  /** Until the server takes the fighter to town, at receipt. */
  secondsToReturn: number;
  zen: number;
  /** Best first. */
  fighters: TvtFighter[];
  items: TvtRewardItem[];
};

const HEADER = 24;
const NAME = 10;
const FIGHTER_MIN = 22;
const ITEM = 5;

const readName = (view: DataView, offset: number): string => {
  const bytes = new Uint8Array(view.buffer, view.byteOffset + offset, NAME);
  const end = bytes.indexOf(0);
  return new TextDecoder().decode(end < 0 ? bytes : bytes.subarray(0, end));
};

/** Null for a packet this client cannot read. */
export function parseTvtResult(view: DataView): TvtResult | null {
  if (view.byteLength < HEADER || view.getUint8(5) === 0) return null;
  const outcome = OUTCOMES[view.getUint8(6)];
  const fighterSize = view.getUint8(21);
  const fighterCount = view.getUint8(22);
  const itemCount = view.getUint8(23);
  if (!outcome || fighterSize < FIGHTER_MIN) return null;
  if (view.byteLength < HEADER + fighterCount * fighterSize + itemCount * ITEM) return null;

  const fighters: TvtFighter[] = [];
  for (let i = 0; i < fighterCount; i++) {
    const o = HEADER + i * fighterSize;
    const flags = view.getUint8(o + 11);
    fighters.push({
      name: readName(view, o),
      serverClass: view.getUint8(o + 10),
      team: flags & 1,
      mostValuable: (flags & 2) !== 0,
      own: (flags & 4) !== 0,
      kills: view.getUint16(o + 12, true),
      assists: view.getUint16(o + 14, true),
      deaths: view.getUint16(o + 16, true),
      objective: view.getUint16(o + 18, true),
      points: view.getUint16(o + 20, true),
    });
  }

  const items: TvtRewardItem[] = [];
  for (let i = 0; i < itemCount; i++) {
    const o = HEADER + fighterCount * fighterSize + i * ITEM;
    const flags = view.getUint8(o + 4);
    items.push({ group: view.getUint8(o), num: view.getUint16(o + 1, true), lvl: view.getUint8(o + 3), inTown: (flags & 1) !== 0, inJewelBank: (flags & 2) !== 0 });
  }

  return {
    outcome,
    ownTeam: view.getUint8(8),
    blueScore: view.getUint16(9, true),
    redScore: view.getUint16(11, true),
    matchSeconds: view.getUint16(13, true),
    secondsToReturn: view.getUint16(15, true),
    zen: view.getUint32(17, true),
    fighters,
    items,
  };
}

export const TvtResults = observable({ last: null as TvtResult | null, receivedAtMs: 0 }, {}, { deep: false });

export function setTvtResult(result: TvtResult | null, nowMs = 0): void {
  runInAction(() => {
    TvtResults.last = result;
    TvtResults.receivedAtMs = nowMs;
  });
}

export function secondsToReturn(nowMs: number): number {
  const result = TvtResults.last;
  return result ? Math.max(0, result.secondsToReturn - Math.floor((nowMs - TvtResults.receivedAtMs) / 1000)) : 0;
}

export const fightersOf = (result: TvtResult, team: number): TvtFighter[] => result.fighters.filter(f => (f.team === RED_TEAM) === (team === RED_TEAM));
/** The objective column shows only when somebody has such points. */
export const hasObjectivePoints = (result: TvtResult): boolean => result.fighters.some(f => f.objective > 0);

export type TvtRewardStack = TvtRewardItem & { count: number };

/** Several pieces of one item, which the server lists one by one. */
export function rewardStacks(items: readonly TvtRewardItem[]): TvtRewardStack[] {
  const stacks: TvtRewardStack[] = [];
  for (const item of items) {
    const same = stacks.find(s => s.group === item.group && s.num === item.num && s.lvl === item.lvl && s.inTown === item.inTown && s.inJewelBank === item.inJewelBank);
    if (same) same.count++;
    else stacks.push({ ...item, count: 1 });
  }
  return stacks;
}
