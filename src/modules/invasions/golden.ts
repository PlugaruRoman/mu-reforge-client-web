import { observable, runInAction } from 'mobx';

/**
 * The maps of the running Golden Invasion with their living golden monsters, as our server last pushed them
 * (C2 CC 02). Our client's GameLogic/Reforge/ReforgeGoldenInvasion.h. The time counts from the moment the
 * push arrived, so the client's own clock does not matter.
 */

/** S InvasionStatusIds. */
const GOLDEN_INVASION_ID = 20;
const HEADER_SIZE = 11;
const ENTRY_SIZE = 6;

export type GoldenMap = { map: number; alive: number; total: number };
/** `maps` empty: the invasion is not running. */
export type GoldenRun = { maps: GoldenMap[]; secondsToEnd: number };

/**
 * `[C2][len u16 BE][CC][02][id][secondsToEnd u32][count]`, then per map `[map u16][alive u16][total u16]`,
 * little endian (S RemoteView/Invasions/InvasionMapStatusViewPlugIn.cs). Null for another invasion.
 */
export function parseGoldenRun(view: DataView): GoldenRun | null {
  if (view.byteLength < HEADER_SIZE || view.getUint8(5) !== GOLDEN_INVASION_ID) return null;
  const count = Math.min(view.getUint8(10), Math.floor((view.byteLength - HEADER_SIZE) / ENTRY_SIZE));
  const maps: GoldenMap[] = [];
  for (let i = 0; i < count; i++) {
    const o = HEADER_SIZE + i * ENTRY_SIZE;
    maps.push({ map: view.getUint16(o, true), alive: view.getUint16(o + 2, true), total: view.getUint16(o + 4, true) });
  }
  return { maps, secondsToEnd: view.getUint32(6, true) };
}

export const GoldenInvasion = observable(
  {
    run: null as (GoldenRun & { receivedAtMs: number }) | null,
    /** Its X: closed until the next invasion. */
    closed: false,
  },
  {},
  { deep: false }
);

export const goldenSum = (maps: readonly GoldenMap[]) =>
  maps.reduce((sum, m) => ({ alive: sum.alive + m.alive, total: sum.total + m.total }), { alive: 0, total: 0 });

/** Seconds until the run's window closes. */
export function goldenSecondsLeft(nowMs: number): number {
  const run = GoldenInvasion.run;
  return run ? Math.max(0, run.secondsToEnd - Math.max(0, Math.floor((nowMs - run.receivedAtMs) / 1000))) : 0;
}

/** The invasion is on: its window is open and a golden monster lives. */
export function goldenInvasionRuns(nowMs: number): boolean {
  const run = GoldenInvasion.run;
  return run !== null && goldenSum(run.maps).alive > 0 && goldenSecondsLeft(nowMs) > 0;
}

/** A new run brings a closed panel back. */
export function setGoldenRun(run: GoldenRun | null, nowMs: number): void {
  runInAction(() => {
    if (!goldenInvasionRuns(nowMs)) GoldenInvasion.closed = false;
    GoldenInvasion.run = run && run.maps.length > 0 ? { ...run, receivedAtMs: nowMs } : null;
  });
}

export function setGoldenPanelClosed(closed: boolean): void {
  runInAction(() => (GoldenInvasion.closed = closed));
}
