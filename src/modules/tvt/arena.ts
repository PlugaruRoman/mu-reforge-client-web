import { observable, runInAction } from 'mobx';
import { serverNow } from '@/controllers/net/serverTime';
import { BLUE_TEAM, RED_TEAM, Tvt, tvtTeamOf } from './state';

/**
 * The living arena (C1 E2 06): three towers and a nexus per team, stock statues of the map which the
 * server gives a body as monsters 790-793. Port of our client's GameLogic/Reforge/ReforgeTvtMatch
 * (`LiveStructures`, `MayAttack`) and World/Reforge/TvtArenaObjects.
 */

/** S TvtStructureState. */
export const STRUCTURE_FALLEN = 0;
export const STRUCTURE_PROTECTED = 1;
export const STRUCTURE_ATTACKABLE = 2;

/** `index` of the nexus; 0-2 are the towers. */
export const NEXUS = 3;
const PER_TEAM = 4;

/** 790 / 791 blue and red tower, 792 / 793 blue and red nexus, 794 / 795 blue and red minion. */
const FIRST_MONSTER = 790;
const LAST_STRUCTURE = 793;
const LAST_MONSTER = 795;

export const isTvtMonster = (type: number | undefined): boolean => type !== undefined && type >= FIRST_MONSTER && type <= LAST_MONSTER;
export const isTvtStructure = (type: number | undefined): boolean => type !== undefined && type >= FIRST_MONSTER && type <= LAST_STRUCTURE;
const teamOfMonster = (type: number): number => (type % 2 === 0 ? BLUE_TEAM : RED_TEAM);

export type TvtStructure = {
  /** Its monster's key; 0 once fallen. */
  key: number;
  team: number;
  index: number;
  x: number;
  y: number;
  /** Percent. */
  health: number;
  state: number;
};

const HEADER = 6;
const ENTRY = 9;

/** `[C1][len][E2][06][version][count]`, then 9 bytes each: key u16LE, team, kind, index, x, y, health, state. */
export function parseTvtStructures(view: DataView): TvtStructure[] | null {
  if (view.byteLength < HEADER || view.getUint8(4) === 0) return null;
  const count = Math.min(view.getUint8(5), Math.floor((view.byteLength - HEADER) / ENTRY));
  const structures: TvtStructure[] = [];
  for (let i = 0; i < count; i++) {
    const o = HEADER + i * ENTRY;
    const team = view.getUint8(o + 2);
    const index = view.getUint8(o + 4);
    const state = view.getUint8(o + 8);
    if (team > RED_TEAM || index >= PER_TEAM || state > STRUCTURE_ATTACKABLE) continue;
    structures.push({
      key: view.getUint16(o, true),
      team,
      index,
      x: view.getUint8(o + 5),
      y: view.getUint8(o + 6),
      health: Math.min(100, view.getUint8(o + 7)),
      state,
    });
  }
  return structures;
}

/** The server repeats the list; one it stopped sending says nothing any more. */
const STALE_MS = 16_000;

const NONE: readonly TvtStructure[] = [];

export const TvtArena = observable({ structures: NONE, receivedAtMs: 0 }, {}, { deep: false });

export function setTvtStructures(structures: readonly TvtStructure[], nowMs: number): void {
  runInAction(() => {
    TvtArena.structures = structures;
    TvtArena.receivedAtMs = nowMs;
  });
}

export const forgetTvtStructures = (): void => setTvtStructures(NONE, 0);

/** The structures while a match runs and their list is fresh. */
export function liveStructures(nowMs: number): readonly TvtStructure[] {
  return Tvt.match.active && nowMs - TvtArena.receivedAtMs <= STALE_MS ? TvtArena.structures : NONE;
}

/**
 * `MayAttack`: a structure or minion of the other team while the match runs, a structure only once the
 * server opens it. Every other monster is none of its business.
 */
export function mayAttackInTvt(type: number, key: number, nowMs = serverNow()): boolean {
  if (!isTvtMonster(type)) return true;
  const own = Tvt.match.ownTeam;
  if (!Tvt.match.active || (own !== BLUE_TEAM && own !== RED_TEAM) || teamOfMonster(type) === own) return false;
  if (!isTvtStructure(type)) return true;
  return liveStructures(nowMs).some(s => s.key === key && s.state === STRUCTURE_ATTACKABLE);
}

/** `IsEnemy`: a fighter of the other team needs no attack modifier. */
export function isTvtEnemy(key: number): boolean {
  const own = Tvt.match.ownTeam;
  const team = tvtTeamOf(key, false);
  return team !== null && (own === BLUE_TEAM || own === RED_TEAM) && team !== own;
}

// ---- the statues --------------------------------------------------------------------------------

type Statue = { team: number; index: number; /** Object type on map 87. */ type: number; x: number; z: number; halfX: number; halfZ: number; height: number };

const tower = (team: number, index: number, type: number, x: number, z: number): Statue => ({ team, index, type, x, z, halfX: 0.73, halfZ: 0.73, height: 3.27 });

/** The eight statues of the map, in tiles. */
export const TVT_STATUES: readonly Statue[] = [
  tower(BLUE_TEAM, 0, 138, 52.782, 80.446),
  tower(BLUE_TEAM, 1, 138, 43.833, 77.409),
  tower(BLUE_TEAM, 2, 138, 35.042, 80.84),
  { team: BLUE_TEAM, index: NEXUS, type: 23, x: 43.968, z: 85.041, halfX: 0.74, halfZ: 0.74, height: 2.36 },
  tower(RED_TEAM, 0, 9, 52.578, 22.36),
  tower(RED_TEAM, 1, 9, 43.68, 26.015),
  tower(RED_TEAM, 2, 9, 35.025, 22.587),
  { team: RED_TEAM, index: NEXUS, type: 7, x: 43.71, z: 18.19, halfX: 0.81, halfZ: 0.72, height: 2.14 },
];

const near = (x: number, z: number, within: number, type?: number): Statue | null => {
  let best: Statue | null = null;
  let bestDistance = within;
  for (const s of TVT_STATUES) {
    if (type !== undefined && s.type !== type) continue;
    const distance = Math.hypot(s.x - x, s.z - z);
    if (distance <= bestDistance) {
      best = s;
      bestDistance = distance;
    }
  }
  return best;
};

/** The statue a map object of `type` at (x, z) is; the same types stand elsewhere as decoration. */
export const statueAt = (type: number, x: number, z: number): Statue | null => near(x, z, 0.3, type);

/** The statue a structure's monster at (x, z) belongs to. */
export const statueOfMonster = (x: number, z: number): Statue | null => near(x, z, 3);

export const isStatueFallen = (statue: Statue, nowMs = serverNow()): boolean =>
  liveStructures(nowMs).some(s => s.team === statue.team && s.index === statue.index && s.state === STRUCTURE_FALLEN);

/** Cells around a structure's own that it may cover. */
const REACH_CELLS: Readonly<Record<number, number>> = { 790: 1, 791: 1, 792: 2, 793: 2 };

/**
 * The cell of a structure nearest to the hero (its blocked cells, not only its middle one): what a
 * walk up to it and a weapon's reach are measured to. Null for every other target.
 */
export function structureReach(
  type: number | undefined,
  at: { x: number; z: number },
  from: { x: number; z: number },
  isWalkable: (x: number, y: number) => boolean
): { x: number; z: number } | null {
  const radius = type === undefined ? undefined : REACH_CELLS[type];
  if (radius === undefined) return null;
  const cx = ~~at.x;
  const cz = ~~at.z;
  const fx = ~~from.x;
  const fz = ~~from.z;
  let best = { x: cx, z: cz };
  let bestDistance = (cx - fx) ** 2 + (cz - fz) ** 2;
  for (let x = cx - radius; x <= cx + radius; x++) {
    for (let z = cz - radius; z <= cz + radius; z++) {
      const distance = (x - fx) ** 2 + (z - fz) ** 2;
      if (distance < bestDistance && !isWalkable(x, z)) {
        best = { x, z };
        bestDistance = distance;
      }
    }
  }
  return best;
}
