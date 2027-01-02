/**
 * The debuff icons over the heads: which effects have one, in which order, and how much of its time each has left.
 * Pure; `net.ts` feeds it and `versions/shared/ui/hud/debuff_rows` draws it. Port of our C++ client's
 * UI/Reforge/ReforgeDebuffRow.cpp. Everything is kept by entity in weak tables, so it goes with the entity.
 */

/** More would be wider than the character; the first ones of the table matter most. */
export const MAX_ICONS = 4;

/** Effect number to the tile of `debuff_rows/debuffs.webp`, in the order they are shown: what takes the control away, then the slows, the damage over time and the weakenings. */
const TABLE: readonly (readonly [effect: number, tile: number])[] = [
  [61, 0], // Stun
  [72, 1], // Sleep
  [147, 2], // Earth Prison
  [57, 3], // Freeze
  [65, 4], // Restraint of the Illusion Temple
  [73, 5], // Blind
  [144, 5], // its improved variant
  [56, 6], // Iced
  [86, 7], // Blow of Destruction
  [55, 8], // Poison
  [74, 9], // Neil's damage over time
  [75, 10], // Sahamutt's
  [58, 11], // Defense Reduction
  [77, 12], // Innovation: defense
  [76, 13], // Weakness: attack
  [132, 14], // Decrease Block
];

/** An effect still there this long after its end is a new one whose time is on its way. */
const STALE_AFTER_MS = 1000;

/** The gold ring loses its share in this many steps, so an icon is written only when it changes. */
export const RING_STEPS = 32;

export interface DebuffIcon {
  effect: number;
  tile: number;
}

interface EffectTime {
  endsAt: number;
  total: number;
}

const times = new WeakMap<object, Map<number, EffectTime>>();
const marked = new WeakSet<object>();

/** Writes the icons of the effects into `out` and returns how many they are. */
export function selectIcons(effects: ReadonlySet<number>, out: DebuffIcon[]): number {
  let count = 0;
  for (const [effect, tile] of TABLE) {
    if (count === MAX_ICONS) break;
    // Two effects with one icon show once; they are neighbours in the table.
    if (!effects.has(effect) || (count > 0 && out[count - 1].tile === tile)) continue;
    const icon = (out[count] ??= { effect, tile });
    icon.effect = effect;
    icon.tile = tile;
    count++;
  }
  return count;
}

/** The server marks the monsters with icons (bosses, the invasions, the Deep Dungeon); the ones of the spots have none. */
export function markMonster(monster: object): void {
  marked.add(monster);
}

export function isMarked(entity: object): boolean {
  return marked.has(entity);
}

/** `now` and the results are `performance.now()` milliseconds. */
export function setDebuffTime(entity: object, effect: number, remaining: number, total: number, now: number): void {
  let own = times.get(entity);
  if (!own) times.set(entity, (own = new Map()));
  own.set(effect, { endsAt: now + remaining, total });
}

/** How many of the ring's steps are left; the whole ring while the time is not known. */
export function ringSteps(entity: object, effect: number, now: number): number {
  const time = times.get(entity)?.get(effect);
  if (!time || time.total <= 0 || now > time.endsAt + STALE_AFTER_MS) return RING_STEPS;
  return Math.min(RING_STEPS, Math.ceil((Math.max(0, time.endsAt - now) / time.total) * RING_STEPS));
}

const ID_MASK = 0x7fff;
const HEADER = 7;
const TIME_SIZE = 5;
const MS_PER_TENTH = 100;

/** C1 ED 0D. Null for a frame that is too short. */
export function parseMonsterDebuffs(view: DataView): { netId: number; effects: number[] } | null {
  if (view.byteLength < HEADER) return null;
  const count = Math.min(view.getUint8(6), view.byteLength - HEADER);
  const effects: number[] = [];
  for (let i = 0; i < count; i++) effects.push(view.getUint8(HEADER + i));
  return { netId: view.getUint16(4) & ID_MASK, effects };
}

/** C1 ED 0E. Null for a frame that is too short; an effect that does not fit is left out. */
export function parseDebuffTimes(
  view: DataView
): { netId: number; times: { effect: number; remaining: number; total: number }[] } | null {
  if (view.byteLength < HEADER) return null;
  const count = Math.min(view.getUint8(6), Math.floor((view.byteLength - HEADER) / TIME_SIZE));
  const read = [];
  for (let i = 0; i < count; i++) {
    const at = HEADER + i * TIME_SIZE;
    read.push({
      effect: view.getUint8(at),
      remaining: view.getUint16(at + 1, true) * MS_PER_TENTH,
      total: view.getUint16(at + 3, true) * MS_PER_TENTH,
    });
  }
  return { netId: view.getUint16(4) & ID_MASK, times: read };
}
