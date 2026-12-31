import { observable, runInAction } from 'mobx';

/**
 * The monsters and the rewards of one scheduled event as our server last sent them (C2 CC 03), for the World
 * Events window (H), and the rules it shows them by. Our client's GameLogic/Reforge/ReforgeEventDetails.cpp and
 * Network/Reforge/EventDetailsPackets.cpp, rule for rule. Times are milliseconds of any steady clock.
 */

/** The wire's kinds of an id: InvasionStatusIds, the server's MiniGameType, a monster number, ScheduledEventId. */
export const DetailsKind = { Invasion: 0, MiniGame: 1, WeeklyBoss: 2, Scheduled: 3 } as const;
export type DetailsKey = { kind: number; id: number };

export const LootKind = {
  Item: 1,
  Zen: 2,
  Experience: 3,
  /** Per second left when the event was won. */
  ExperiencePerSecond: 4,
  // From here on the amount is percent.
  ExperienceBonus: 5,
  MasterExperienceBonus: 6,
  DropBonus: 7,
  ZenShare: 8,
} as const;

export const LootCondition = {
  Everybody: 0,
  Winner: 1,
  Loser: 2,
  MonstersInside: 3,
  Goal: 4,
  Hero: 5,
  Owner: 6,
  /** Sold for the event's tokens: the amount is the price. */
  TokenShop: 7,
  /** For the personal rank, which is the loot's rank: 1 (C) to 4 (S). */
  Grade: 8,
} as const;

/** S SpecialItemType. */
export const LootCategory = { None: 0, Ancient: 1, Excellent: 2, Random: 3, Socket: 4, Money: 5, Jewel: 6, ExcellentSocket: 7 } as const;

/** The invasion takes one of several maps at random. */
export const RANDOM_MAP = 0xffff;
const LEVEL_NOT_FIXED = 0xff;
const NO_TICKET = 0xff;

export type LootItem = { group: number; num: number };

export type Loot = {
  kind: number;
  condition: number;
  /** 0 = every place. */
  rank: number;
  sure: boolean;
  amount: number;
  category: number;
  /** 0 when not fixed. */
  itemLevel: number;
  /** How many items it is chosen from; `items` holds the first of them. */
  poolSize: number;
  /** 1 to 4: a long list of gear told by its tier; `items` then holds one item for each of its sets. */
  gearTier: number;
  items: LootItem[];
};

export type EventMonster = {
  number: number;
  level: number;
  map: number;
  alive: number;
  total: number;
  boss: boolean;
  /** The run is on: `alive` counts it. */
  running: boolean;
  loots: Loot[];
};

/** One level of a mini-game, or a floor. A highest level of 0: everybody may enter. */
export type EventTier = {
  level: number;
  minLevel: number;
  maxLevel: number;
  /** Of the Magic Gladiator, the Dark Lord and the Rage Fighter. */
  minSpecialLevel: number;
  maxSpecialLevel: number;
  masterOnly: boolean;
  ticket: (LootItem & { lvl: number }) | null;
  entranceFee: number;
  /** 0 = unlimited. */
  dailyLimit: number;
  loots: Loot[];
};

export type EventDetails = { monsters: EventMonster[]; tiers: EventTier[] };

// ---- the wire -----------------------------------------------------------------------------------

const HEADER_SIZE = 10;
const MONSTER_SIZE = 12;
const TIER_SIZE = 21;
const LOOT_SIZE = 15;
const ITEM_SIZE = 3;

/** C1 08 CC 03 | kind | id u16 LE | 0. */
export function buildEventDetailsRequest({ kind, id }: DetailsKey): DataView {
  return new DataView(Uint8Array.from([0xc1, 0x08, 0xcc, 0x03, kind, id & 0xff, (id >> 8) & 0xff, 0]).buffer);
}

/** Thrown by `Reader.take` for a frame that ends before its counts. */
class CutFrame extends Error {}

class Reader {
  private at = HEADER_SIZE;
  constructor(
    private readonly view: DataView,
    private readonly end: number
  ) {}

  /** The offset of the next `size` bytes, which then count as read. */
  private take(size: number): number {
    const at = this.at;
    if (at + size > this.end) throw new CutFrame();
    this.at += size;
    return at;
  }

  private list<T>(count: number, read: () => T): T[] {
    const out: T[] = [];
    for (let i = 0; i < count; i++) out.push(read());
    return out;
  }

  monsters(count: number): EventMonster[] {
    return this.list(count, () => {
      const o = this.take(MONSTER_SIZE);
      const v = this.view;
      const flags = v.getUint8(o + 10);
      return {
        number: v.getUint16(o, true),
        level: v.getUint16(o + 2, true),
        map: v.getUint16(o + 4, true),
        alive: v.getUint16(o + 6, true),
        total: v.getUint16(o + 8, true),
        boss: (flags & 1) !== 0,
        running: (flags & 2) !== 0,
        loots: this.loots(v.getUint8(o + 11)),
      };
    });
  }

  tiers(count: number): EventTier[] {
    return this.list(count, () => {
      const o = this.take(TIER_SIZE);
      const v = this.view;
      const group = v.getUint8(o + 10);
      return {
        level: v.getUint8(o),
        minLevel: v.getUint16(o + 1, true),
        maxLevel: v.getUint16(o + 3, true),
        minSpecialLevel: v.getUint16(o + 5, true),
        maxSpecialLevel: v.getUint16(o + 7, true),
        masterOnly: (v.getUint8(o + 9) & 1) !== 0,
        ticket: group === NO_TICKET ? null : { group, num: v.getUint16(o + 11, true), lvl: v.getUint8(o + 13) },
        entranceFee: v.getUint32(o + 14, true),
        dailyLimit: v.getUint8(o + 18),
        loots: this.loots(v.getUint8(o + 20)),
      };
    });
  }

  private loots(count: number): Loot[] {
    return this.list(count, () => {
      const o = this.take(LOOT_SIZE);
      const v = this.view;
      const itemLevel = v.getUint8(o + 9);
      return {
        kind: v.getUint8(o),
        condition: v.getUint8(o + 1),
        rank: v.getUint8(o + 2),
        sure: v.getUint8(o + 3) !== 0,
        amount: v.getUint32(o + 4, true),
        category: v.getUint8(o + 8),
        itemLevel: itemLevel === LEVEL_NOT_FIXED ? 0 : itemLevel,
        poolSize: v.getUint16(o + 10, true),
        gearTier: v.getUint8(o + 12),
        items: this.list(v.getUint8(o + 14), () => {
          const i = this.take(ITEM_SIZE);
          return { group: v.getUint8(i), num: v.getUint16(i + 1, true) };
        }),
      };
    });
  }
}

/** Null for a frame that ends before its counts, or names an unknown kind: a cut list would show wrong rewards. */
export function parseEventDetails(view: DataView): { key: DetailsKey; details: EventDetails } | null {
  if (view.byteLength < HEADER_SIZE || view.getUint8(0) !== 0xc2 || view.getUint8(5) > DetailsKind.Scheduled) return null;
  const declared = view.getUint16(1);
  if (declared < HEADER_SIZE || declared > view.byteLength) return null;
  const reader = new Reader(view, declared);
  try {
    const monsters = reader.monsters(view.getUint8(8));
    const tiers = reader.tiers(view.getUint8(9));
    return { key: { kind: view.getUint8(5), id: view.getUint16(6, true) }, details: { monsters, tiers } };
  } catch (error) {
    if (error instanceof CutFrame) return null;
    throw error;
  }
}

// ---- the answers, one per event the window asked for ----------------------------------------------

// The server answers three requests of a player at once, then one in 300 ms, and drops the others. Asked for a
// little slower than that, two at once: what is clicked never waits for the event asked for before it.
const REQUEST_SPACING_MS = 450;
const RETRY_MS = 1500;
const MISSING_AFTER_MS = 5000;
/** While the list is missing: asked again now and then, the server may only have been slow. */
const MISSING_RETRY_MS = 10_000;
const RUNNING_REFRESH_MS = 5000;
const IDLE_REFRESH_MS = 60_000;

type Slot = { firstRequestMs: number; lastRequestMs: number; receivedMs: number; details: EventDetails | null; expired: boolean };

/** One slot per event of the timetable at most: only asked events get one, and only the window asks. */
const slots = new Map<string, Slot>();
/** When all the requests sent so far are paid for, one per REQUEST_SPACING_MS. */
let paidMs = 0;

/** Bumped with every change of the answers, so the window re-reads. */
export const EventDetailsVersion = observable.box(0);
const changed = () => runInAction(() => EventDetailsVersion.set(EventDetailsVersion.get() + 1));

const slotKey = (key: DetailsKey) => `${key.kind}:${key.id}`;

/** Of another session: nothing is kept. */
export function forgetEventDetails(): void {
  slots.clear();
  paidMs = 0;
  changed();
}

/** The window opens again: the answers stay, without the living monsters, and are asked for anew. */
export function expireEventDetails(): void {
  for (const [key, slot] of slots) {
    if (!slot.details) {
      slots.delete(key);
      continue;
    }
    slot.expired = true;
    slot.details = { ...slot.details, monsters: slot.details.monsters.map(m => ({ ...m, running: false })) };
  }
  changed();
}

/** `Retry`: the player selects the event. A request ahead that was never answered is forgotten, so it waits and is asked for at once. */
export function retryEventDetails(key: DetailsKey): void {
  const slot = slots.get(slotKey(key));
  if (!slot || slot.details) return;
  slots.delete(slotKey(key));
  changed();
}

export function markDetailsRequested(key: DetailsKey, nowMs: number): void {
  const slot = slots.get(slotKey(key));
  if (slot) {
    slot.lastRequestMs = nowMs;
    slot.expired = false;
  } else {
    slots.set(slotKey(key), { firstRequestMs: nowMs, lastRequestMs: nowMs, receivedMs: -1, details: null, expired: false });
  }
  paidMs = Math.max(paidMs, nowMs) + REQUEST_SPACING_MS;
}

/** False when nobody asked for the event: the answer is dropped. */
export function setEventDetails(key: DetailsKey, details: EventDetails, nowMs: number): boolean {
  const slot = slots.get(slotKey(key));
  if (!slot) return false;
  slot.details = details;
  slot.receivedMs = nowMs;
  changed();
  return true;
}

/** The last answer, or null. */
export const findEventDetails = (key: DetailsKey): EventDetails | null => slots.get(slotKey(key))?.details ?? null;

/** `missing`: not answered for long, by a server which does not know the request. */
export function eventDetailsState(key: DetailsKey, nowMs: number): 'waiting' | 'missing' | 'received' {
  const slot = slots.get(slotKey(key));
  if (!slot) return 'waiting';
  if (slot.details) return 'received';
  return nowMs - slot.firstRequestMs >= MISSING_AFTER_MS ? 'missing' : 'waiting';
}

/** Whether to ask for the shown event now; never faster than the server answers one player. */
export function shouldRequestDetails(key: DetailsKey, running: boolean, nowMs: number): boolean {
  if (paidMs > nowMs + REQUEST_SPACING_MS) return false;
  const slot = slots.get(slotKey(key));
  if (!slot || slot.expired) return true;
  const since = nowMs - slot.lastRequestMs;
  if (!slot.details) return since >= (eventDetailsState(key, nowMs) === 'missing' ? MISSING_RETRY_MS : RETRY_MS);
  // Sent after the last answer and not answered: the server dropped it.
  if (slot.receivedMs < slot.lastRequestMs) return since >= RETRY_MS;
  return since >= (running || slot.details.monsters.some(m => m.running) ? RUNNING_REFRESH_MS : IDLE_REFRESH_MS);
}

/** Whether to ask for an event nobody has selected yet: once, while a request for the selected one could still follow. */
export const shouldPrefetchDetails = (key: DetailsKey, nowMs: number): boolean => paidMs <= nowMs && !slots.has(slotKey(key));

/** The one event to ask for now: the shown one first, the others one by one after it (`PollDetails`). */
export function nextDetailsRequest(shown: DetailsKey | null, running: boolean, all: readonly DetailsKey[], nowMs: number): DetailsKey | null {
  if (shown && shouldRequestDetails(shown, running, nowMs)) return shown;
  return all.find(key => shouldPrefetchDetails(key, nowMs)) ?? null;
}

// ---- the rules the window shows them by -----------------------------------------------------------

export type EventHero = { level: number; special: boolean; master: boolean };

export const entranceLevels = (tier: EventTier, special: boolean) =>
  special ? { min: tier.minSpecialLevel, max: tier.maxSpecialLevel } : { min: tier.minLevel, max: tier.maxLevel };

/** S MiniGameDefinitionExtensions.IsInLevelRange. */
export function tierFits(tier: EventTier, hero: EventHero): boolean {
  const { min, max } = entranceLevels(tier, hero.special);
  return hero.level >= min && (max === 0 || hero.level <= max) && (!tier.masterOnly || hero.master);
}

/**
 * The tier the window opens on: the master tier for a master class, as the NPC of the event offers it, or else the
 * highest that fits. Without one the last tier the hero has outgrown, or the first. -1 without tiers.
 */
export function preferredTier(tiers: readonly EventTier[], hero: EventHero): number {
  let best = -1;
  let bestMaster = -1;
  let outgrown = -1;
  tiers.forEach((tier, i) => {
    const higher = (than: number) => than < 0 || tier.level > tiers[than].level;
    if (tierFits(tier, hero)) {
      if (tier.masterOnly) bestMaster = higher(bestMaster) ? i : bestMaster;
      else best = higher(best) ? i : best;
    } else if (!tier.masterOnly && hero.level > entranceLevels(tier, hero.special).max && higher(outgrown)) {
      outgrown = i;
    }
  });
  return [bestMaster, best, outgrown].find(i => i >= 0) ?? (tiers.length ? 0 : -1);
}

const CONDITION_ORDER: readonly number[] = [
  LootCondition.Winner, LootCondition.Hero, LootCondition.Owner, LootCondition.Goal, LootCondition.Grade,
  LootCondition.Everybody, LootCondition.Loser, LootCondition.TokenShop, LootCondition.MonstersInside,
];

/** The picked kind of monster while the event still lists it, on whatever map; null once a new answer has none. */
export const followMonster = (monsters: readonly EventMonster[], picked: number | null): number | null =>
  monsters.some(m => m.number === picked) ? picked : null;

export type LootGroup = { condition: number; rank: number; loots: Loot[] };

/** By place first, then in the order of CONDITION_ORDER. All the personal ranks are one group. */
export function groupLoots(loots: readonly Loot[]): LootGroup[] {
  const groups: LootGroup[] = [];
  for (const loot of loots) {
    const rank = loot.condition === LootCondition.Grade ? 0 : loot.rank;
    const group = groups.find(g => g.condition === loot.condition && g.rank === rank);
    if (group) group.loots.push(loot);
    else groups.push({ condition: loot.condition, rank, loots: [loot] });
  }
  // A place is a byte on the wire; an unknown condition comes last.
  const order = ({ condition, rank }: LootGroup) => {
    if (rank > 0) return rank;
    const at = CONDITION_ORDER.indexOf(condition);
    return 256 + (at < 0 ? CONDITION_ORDER.length : at);
  };
  return groups.sort((a, b) => order(a) - order(b));
}

/** "950", "15k", "1.5kk": cut and never rounded up. */
export function shortAmount(amount: number): string {
  if (amount < 1000) return String(amount);
  const unit = amount >= 1_000_000 ? 1_000_000 : 1000;
  const tenth = Math.floor((amount % unit) / (unit / 10));
  return `${Math.floor(amount / unit)}${tenth ? `.${tenth}` : ''}${unit === 1000 ? 'k' : 'kk'}`;
}
